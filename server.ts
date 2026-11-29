import 'dotenv/config';
import { execFile } from 'child_process';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { createServer as createViteServer } from 'vite';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const GITHUB_REPO = 'singaporecountry100/NM-BG-Remover';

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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Support JSON payloads up to 25MB for base64 image uploads
  app.use(express.json({ limit: '25mb' }));

  // Attempt auto-push on server startup if GITHUB_TOKEN is configured in Secrets
  tryAutoPushIfTokenPresent().then((res) => {
    if (res.pushed) {
      console.log(`[GitHub Sync] ${res.message}`);
    }
  });

  /**
   * GET /api/github/verify
   * Pushes if GITHUB_TOKEN is available and verifies live files on GitHub singaporecountry100/NM-BG-Remover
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
   * Reports API readiness and whether REMOVE_BG_API_KEY is configured in server environment variables.
   * Never exposes the key value itself.
   */
  app.get('/api/health', (_req: Request, res: Response) => {
    const isConfigured = Boolean(
      process.env.REMOVE_BG_API_KEY &&
        process.env.REMOVE_BG_API_KEY.trim().length > 0 &&
        process.env.REMOVE_BG_API_KEY !== 'YOUR_REMOVE_BG_API_KEY'
    );

    res.json({
      service: 'NM BG Remover API',
      tagline: 'AI Background Remover by NM',
      status: 'ok',
      runtime: 'node-express',
      aiProviderConfigured: isConfigured,
      endpoint: '/api/v1/remove-background',
    });
  });

  /**
   * POST /api/v1/remove-background
   * Server-side proxy for AI background removal.
   * Reads REMOVE_BG_API_KEY strictly from server-side process.env.
   * Never returns fake or mock transparent cutouts if the API key is not configured.
   */
  app.post('/api/v1/remove-background', async (req: Request, res: Response) => {
    const apiKey = process.env.REMOVE_BG_API_KEY?.trim();
    const upstreamUrl =
      process.env.REMOVE_BG_UPSTREAM_URL?.trim() ||
      'https://api.remove.bg/v1.0/removebg';

    if (!apiKey || apiKey === 'YOUR_REMOVE_BG_API_KEY') {
      res.status(503).json({
        ok: false,
        code: 'BACKEND_API_KEY_NOT_CONFIGURED',
        error:
          'Server-side AI background removal secret (REMOVE_BG_API_KEY) is not configured yet. Set REMOVE_BG_API_KEY in your server or Cloudflare environment secrets to enable live neural segmentation.',
      });
      return;
    }

    try {
      const { imageBase64, imageUrl } = req.body as {
        imageBase64?: string;
        imageUrl?: string;
      };

      if (!imageBase64 && !imageUrl) {
        res.status(400).json({
          ok: false,
          code: 'MISSING_IMAGE_DATA',
          error: 'Provide either "imageBase64" or "imageUrl" in request body.',
        });
        return;
      }

      const formData = new FormData();
      if (imageBase64) {
        const cleanedBase64 = imageBase64.replace(
          /^data:image\/[a-zA-Z+]+;base64,/,
          ''
        );
        formData.append('image_file_b64', cleanedBase64);
      } else if (imageUrl) {
        formData.append('image_url', imageUrl);
      }
      formData.append('size', 'auto');

      const upstreamRes = await fetch(upstreamUrl, {
        method: 'POST',
        headers: {
          'X-Api-Key': apiKey,
        },
        body: formData,
      });

      if (!upstreamRes.ok) {
        res.status(upstreamRes.status).json({
          ok: false,
          code: 'UPSTREAM_API_ERROR',
          error: `Upstream segmentation provider returned HTTP ${upstreamRes.status}.`,
        });
        return;
      }

      const arrayBuffer = await upstreamRes.arrayBuffer();
      const base64Result = Buffer.from(arrayBuffer).toString('base64');

      res.json({
        ok: true,
        mimeType: 'image/png',
        resultDataUrl: `data:image/png;base64,${base64Result}`,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected server error during background removal.',
      });
    }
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
