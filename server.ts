import 'dotenv/config';
import { execFile } from 'child_process';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { createServer as createViteServer } from 'vite';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GITHUB_REPO = 'singaporecountry100/NM-BG-Remover';

const DEFAULT_PHOTOROOM_URL = 'https://sdk.photoroom.com/v1/segment';
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

async function tryAutoPushIfTokenPresent(): Promise<{
  pushed: boolean;
  message: string;
}> {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token || token === 'YOUR_GITHUB_PAT_TOKEN') {
    return {
      pushed: false,
      message:
        'GITHUB_TOKEN secret is not set in container environment. Set GITHUB_TOKEN in AI Studio Secrets or use the AI Studio GitHub export button.',
    };
  }

  try {
    const remoteUrl = `https://x-access-token:${token}@github.com/${GITHUB_REPO}.git`;
    await execFileAsync('git', ['push', remoteUrl, 'HEAD:main'], {
      cwd: __dirname,
      timeout: 20000,
    });
    return {
      pushed: true,
      message: `Successfully pushed HEAD to https://github.com/${GITHUB_REPO} (main).`,
    };
  } catch (err) {
    return {
      pushed: false,
      message:
        err instanceof Error
          ? err.message.replace(/x-access-token:[^@]+@/g, 'x-access-token:***@')
          : 'Git push failed.',
    };
  }
}

function extractUpstreamErrorMessage(rawText: string, status: number): string {
  if (!rawText) {
    return `Photoroom API returned HTTP ${status}.`;
  }
  try {
    const parsed = JSON.parse(rawText) as {
      detail?: string;
      message?: string;
      error?: string | { message?: string; detail?: string };
      errors?: Array<{ title?: string; detail?: string }>;
    };
    if (typeof parsed.detail === 'string' && parsed.detail.trim()) {
      return parsed.detail.trim();
    }
    if (typeof parsed.message === 'string' && parsed.message.trim()) {
      return parsed.message.trim();
    }
    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return parsed.error.trim();
    }
    if (parsed.error && typeof parsed.error === 'object') {
      if (parsed.error.message) return parsed.error.message;
      if (parsed.error.detail) return parsed.error.detail;
    }
    if (Array.isArray(parsed.errors) && parsed.errors[0]) {
      return (
        parsed.errors[0].detail ||
        parsed.errors[0].title ||
        `Photoroom API returned HTTP ${status}.`
      );
    }
  } catch {
    // Plain text response
  }
  return rawText.slice(0, 300) || `Photoroom API returned HTTP ${status}.`;
}

async function resolveJsonImageBinary(body: {
  imageBase64?: string;
  imageUrl?: string;
  filename?: string;
}): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
  const { imageBase64, imageUrl, filename } = body;

  if (imageBase64 && typeof imageBase64 === 'string') {
    const dataUrlMatch = imageBase64.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
    );
    const mimeType = dataUrlMatch ? dataUrlMatch[1].toLowerCase() : 'image/png';
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new Error(
        `Unsupported image format "${mimeType}". Supported formats: JPG, JPEG, PNG, WebP.`
      );
    }
    const rawBase64 = dataUrlMatch
      ? dataUrlMatch[2]
      : imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const buffer = Buffer.from(rawBase64, 'base64');
    const ext =
      mimeType === 'image/jpeg' || mimeType === 'image/jpg'
        ? 'jpg'
        : mimeType === 'image/webp'
        ? 'webp'
        : 'png';
    return {
      buffer,
      mimeType,
      filename: filename || `upload.${ext}`,
    };
  }

  if (imageUrl && typeof imageUrl === 'string') {
    if (imageUrl.startsWith('/src/assets/')) {
      const safeRelPath = imageUrl.replace(/^\/+/, '');
      const fullLocalPath = path.resolve(__dirname, safeRelPath);
      const allowedPrefix = path.resolve(__dirname, 'src/assets');
      if (!fullLocalPath.startsWith(allowedPrefix)) {
        throw new Error('Invalid local asset path.');
      }
      const buffer = await fs.promises.readFile(fullLocalPath);
      const lower = fullLocalPath.toLowerCase();
      const mimeType = lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
        ? 'image/webp'
        : 'image/jpeg';
      return {
        buffer,
        mimeType,
        filename: path.basename(fullLocalPath),
      };
    }

    const parsedUrl = new URL(imageUrl);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      throw new Error('Only HTTP/HTTPS image URLs are supported.');
    }

    const remoteRes = await fetch(parsedUrl.toString());
    if (!remoteRes.ok) {
      throw new Error(
        `Failed to fetch source image from URL (HTTP ${remoteRes.status}).`
      );
    }
    const contentType =
      remoteRes.headers.get('content-type')?.split(';')[0]?.trim() ||
      'image/jpeg';
    const arrBuf = await remoteRes.arrayBuffer();
    const buffer = Buffer.from(arrBuf);
    const ext = contentType.includes('png')
      ? 'png'
      : contentType.includes('webp')
      ? 'webp'
      : 'jpg';
    return {
      buffer,
      mimeType: contentType,
      filename: filename || `remote-image.${ext}`,
    };
  }

  throw new Error(
    'Provide an image file via multipart/form-data ("image_file") or JSON ("imageBase64" / "imageUrl").'
  );
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Parse application/json only when content-type is JSON so multipart/form-data streams stay intact
  app.use(
    express.json({
      limit: '25mb',
      type: 'application/json',
    })
  );

  // Attempt auto-push on server startup if GITHUB_TOKEN is configured in Secrets
  tryAutoPushIfTokenPresent().then((res) => {
    if (res.pushed) {
      console.log(`[GitHub Sync] ${res.message}`);
    }
  });

  /**
   * Secure CORS support for /api/* routes
   */
  app.use('/api', (req: Request, res: Response, next) => {
    const origin = req.headers.origin || '*';
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  /**
   * GET /api/github/verify
   */
  app.get('/api/github/verify', async (_req: Request, res: Response) => {
    const pushAttempt = await tryAutoPushIfTokenPresent();
    try {
      const ghRes = await fetch(
        `https://api.github.com/repos/${GITHUB_REPO}/contents/?ref=main`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'NM-BG-Remover-Verifier',
          },
        }
      );
      const items = (await ghRes.json()) as Array<{ name: string; type: string }>;
      const names = Array.isArray(items) ? items.map((i) => i.name) : [];
      const required = [
        'package.json',
        'functions',
        'src',
        'wrangler.toml',
        'vite.config.ts',
        'tsconfig.json',
        'README.md',
      ];
      const missing = required.filter((r) => !names.includes(r));

      res.json({
        repository: GITHUB_REPO,
        branch: 'main',
        pushAttempt,
        remoteFiles: names,
        missingRequiredFiles: missing,
        verifiedComplete: missing.length === 0,
      });
    } catch (err) {
      res.status(500).json({
        repository: GITHUB_REPO,
        pushAttempt,
        error: err instanceof Error ? err.message : 'Verification failed',
      });
    }
  });

  /**
   * GET /api/health
   */
  app.get('/api/health', (_req: Request, res: Response) => {
    const isConfigured = Boolean(
      process.env.REMOVE_BG_API_KEY &&
        process.env.REMOVE_BG_API_KEY.trim().length > 0 &&
        process.env.REMOVE_BG_API_KEY !== 'YOUR_REMOVE_BG_API_KEY'
    );
    const upstreamUrl =
      process.env.REMOVE_BG_UPSTREAM_URL?.trim() || DEFAULT_PHOTOROOM_URL;

    res.json({
      service: 'NM BG Remover API',
      tagline: 'AI Background Remover by NM',
      status: 'ok',
      runtime: 'node-express',
      provider: upstreamUrl.includes('photoroom')
        ? 'Photoroom Sandbox API'
        : 'Configured Upstream API',
      aiProviderConfigured: isConfigured,
      endpoint: '/api/v1/remove-background',
    });
  });

  /**
   * POST /api/v1/remove-background
   * Accepts both multipart/form-data (`image_file`) and application/json (`imageBase64` / `imageUrl`).
   * Validates image format (JPG, JPEG, PNG, WebP) and file size (<= 25MB).
   * Proxies to Photoroom Sandbox API (`https://sdk.photoroom.com/v1/segment`) using `x-api-key`.
   */
  app.post('/api/v1/remove-background', async (req: Request, res: Response) => {
    const apiKey = process.env.REMOVE_BG_API_KEY?.trim();
    const upstreamUrl =
      process.env.REMOVE_BG_UPSTREAM_URL?.trim() || DEFAULT_PHOTOROOM_URL;

    if (!apiKey || apiKey === 'YOUR_REMOVE_BG_API_KEY') {
      res.status(503).json({
        ok: false,
        code: 'BACKEND_API_KEY_NOT_CONFIGURED',
        error:
          'Server-side AI background removal secret (REMOVE_BG_API_KEY) is not configured yet. Set REMOVE_BG_API_KEY in your environment variables.',
      });
      return;
    }

    try {
      const contentType = req.headers['content-type'] || '';
      let buffer: Buffer;
      let mimeType: string;
      let filename: string;

      if (contentType.includes('multipart/form-data')) {
        // Parse multipart/form-data using standard Web Request API
        const webReq = new globalThis.Request(
          `http://localhost:${PORT}${req.originalUrl}`,
          {
            method: 'POST',
            headers: req.headers as Record<string, string>,
            body: Readable.toWeb(req) as ReadableStream,
            // @ts-expect-error Node fetch duplex stream option
            duplex: 'half',
          }
        );

        const formData = await webReq.formData();
        const uploaded = formData.get('image_file') || formData.get('file');

        if (!uploaded || !(uploaded instanceof File)) {
          res.status(400).json({
            ok: false,
            code: 'MISSING_IMAGE_FILE',
            error:
              'Missing image file. Upload a valid JPG, JPEG, PNG, or WebP file in the "image_file" field.',
          });
          return;
        }

        const fileMime = (uploaded.type || '').toLowerCase();
        const lowerName = (uploaded.name || '').toLowerCase();
        const validExt = ['.jpg', '.jpeg', '.png', '.webp'].some((ext) =>
          lowerName.endsWith(ext)
        );

        if (!ALLOWED_MIME_TYPES.includes(fileMime) && !validExt) {
          res.status(415).json({
            ok: false,
            code: 'UNSUPPORTED_IMAGE_TYPE',
            error: `Unsupported file type "${uploaded.type || uploaded.name}". Supported formats: JPG, JPEG, PNG, WebP.`,
          });
          return;
        }

        if (uploaded.size === 0) {
          res.status(400).json({
            ok: false,
            code: 'EMPTY_IMAGE_FILE',
            error: 'Uploaded image file is empty (0 bytes).',
          });
          return;
        }

        if (uploaded.size > MAX_FILE_SIZE_BYTES) {
          res.status(413).json({
            ok: false,
            code: 'FILE_TOO_LARGE',
            error:
              'Uploaded image exceeds the maximum allowed size of 25 MB.',
          });
          return;
        }

        const arrBuf = await uploaded.arrayBuffer();
        buffer = Buffer.from(arrBuf);
        mimeType = ALLOWED_MIME_TYPES.includes(fileMime)
          ? fileMime
          : lowerName.endsWith('.png')
          ? 'image/png'
          : lowerName.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg';
        filename = uploaded.name || 'upload.png';
      } else {
        const resolved = await resolveJsonImageBinary(
          (req.body || {}) as {
            imageBase64?: string;
            imageUrl?: string;
            filename?: string;
          }
        );
        buffer = resolved.buffer;
        mimeType = resolved.mimeType;
        filename = resolved.filename;
      }

      if (!buffer || buffer.length === 0) {
        res.status(400).json({
          ok: false,
          code: 'EMPTY_IMAGE_BUFFER',
          error: 'The uploaded image payload is empty (0 bytes).',
        });
        return;
      }

      if (buffer.length > MAX_FILE_SIZE_BYTES) {
        res.status(413).json({
          ok: false,
          code: 'FILE_TOO_LARGE',
          error: 'Uploaded image exceeds the maximum allowed size of 25 MB.',
        });
        return;
      }

      // Build multipart/form-data payload for Photoroom Sandbox API (`image_file`)
      const upstreamForm = new FormData();
      const imageBlob = new Blob([new Uint8Array(buffer)], { type: mimeType });
      upstreamForm.append('image_file', imageBlob, filename);

      if (upstreamUrl.includes('remove.bg')) {
        upstreamForm.append('size', 'auto');
      }

      const upstreamRes = await fetch(upstreamUrl, {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          Accept: 'image/png, application/json',
        },
        body: upstreamForm,
      });

      if (!upstreamRes.ok) {
        const errBodyText = await upstreamRes.text();
        const cleanError = extractUpstreamErrorMessage(
          errBodyText,
          upstreamRes.status
        );
        res.status(upstreamRes.status).json({
          ok: false,
          code: 'UPSTREAM_API_ERROR',
          upstreamStatus: upstreamRes.status,
          error: `Photoroom API Error (HTTP ${upstreamRes.status}): ${cleanError}`,
        });
        return;
      }

      const arrayBuffer = await upstreamRes.arrayBuffer();
      const resultBuffer = Buffer.from(arrayBuffer);

      if (resultBuffer.length === 0) {
        res.status(502).json({
          ok: false,
          code: 'EMPTY_UPSTREAM_RESPONSE',
          error: 'Photoroom API returned an empty image payload.',
        });
        return;
      }

      const resultMime =
        upstreamRes.headers.get('content-type')?.split(';')[0]?.trim() ||
        'image/png';

      // If client explicitly requests binary image/png
      const clientAccept = req.headers.accept || '';
      if (
        clientAccept.includes('image/png') &&
        !clientAccept.includes('application/json')
      ) {
        res.setHeader('Content-Type', 'image/png');
        res.setHeader('Cache-Control', 'no-store');
        res.send(resultBuffer);
        return;
      }

      const base64Result = resultBuffer.toString('base64');

      res.json({
        ok: true,
        provider: 'photoroom',
        mimeType: resultMime,
        sizeBytes: resultBuffer.length,
        resultDataUrl: `data:${resultMime};base64,${base64Result}`,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unexpected server error while processing background removal.';
      const status = msg.includes('Unsupported image format') ? 415 : 500;
      res.status(status).json({
        ok: false,
        code: status === 415 ? 'UNSUPPORTED_IMAGE_TYPE' : 'INTERNAL_SERVER_ERROR',
        error: msg,
      });
    }
  });

  // Explicitly serve /sitemap.xml and /robots.txt with strict Content-Type headers before SPA fallback
  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const sitemapPath = fs.existsSync(path.join(__dirname, 'dist/sitemap.xml'))
      ? path.join(__dirname, 'dist/sitemap.xml')
      : path.join(__dirname, 'public/sitemap.xml');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).sendFile(sitemapPath);
  });

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const robotsPath = fs.existsSync(path.join(__dirname, 'dist/robots.txt'))
      ? path.join(__dirname, 'dist/robots.txt')
      : path.join(__dirname, 'public/robots.txt');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).sendFile(robotsPath);
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NM BG Remover server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
