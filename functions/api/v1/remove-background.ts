/**
 * Cloudflare Pages Function: POST /api/v1/remove-background
 * Official Photoroom Sandbox API integration for NM BG Remover ("AI Background Remover by NM").
 *
 * Endpoint: https://sdk.photoroom.com/v1/segment (configured via REMOVE_BG_UPSTREAM_URL)
 * Auth header: x-api-key (configured via server-side REMOVE_BG_API_KEY)
 * Upload field: image_file
 */

interface Env {
  REMOVE_BG_API_KEY?: string;
  REMOVE_BG_UPSTREAM_URL?: string;
}

const DEFAULT_PHOTOROOM_URL = 'https://sdk.photoroom.com/v1/segment';
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB ceiling

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function extractUpstreamErrorMessage(rawText: string, status: number): string {
  if (!rawText) return `Photoroom API returned HTTP ${status}.`;
  try {
    const parsed = JSON.parse(rawText) as {
      detail?: string;
      message?: string;
      error?: string | { message?: string; detail?: string };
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
      return (
        parsed.error.message ||
        parsed.error.detail ||
        `Photoroom API returned HTTP ${status}.`
      );
    }
  } catch {
    // Plain text response
  }
  return rawText.slice(0, 300) || `Photoroom API returned HTTP ${status}.`;
}

function base64ToBlob(dataUrlOrBase64: string): {
  blob: Blob;
  mimeType: string;
  filename: string;
} {
  const match = dataUrlOrBase64.match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
  );
  const mimeType = match ? match[1].toLowerCase() : 'image/png';
  const rawBase64 = match
    ? match[2]
    : dataUrlOrBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

  const binaryStr = atob(rawBase64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  const ext =
    mimeType === 'image/jpeg' || mimeType === 'image/jpg'
      ? 'jpg'
      : mimeType === 'image/webp'
      ? 'webp'
      : 'png';

  return {
    blob: new Blob([bytes], { type: mimeType }),
    mimeType,
    filename: `upload.${ext}`,
  };
}

export const onRequestOptions = async (context: { request: Request }) => {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(context.request),
  });
};

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}) => {
  const { request, env } = context;
  const corsHeaders = getCorsHeaders(request);

  const apiKey = env?.REMOVE_BG_API_KEY?.trim();
  const upstreamUrl =
    env?.REMOVE_BG_UPSTREAM_URL?.trim() || DEFAULT_PHOTOROOM_URL;

  if (!apiKey || apiKey === 'YOUR_REMOVE_BG_API_KEY') {
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'BACKEND_API_KEY_NOT_CONFIGURED',
        error:
          'Server-side AI background removal secret (REMOVE_BG_API_KEY) is not configured. Add REMOVE_BG_API_KEY in your Cloudflare Pages environment variables.',
      }),
      {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    const upstreamForm = new FormData();

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const imageFile = formData.get('image_file') || formData.get('file');

      if (!imageFile || !(imageFile instanceof File)) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'MISSING_IMAGE_FILE',
            error:
              'Missing image file. Upload a valid JPG, JPEG, PNG, or WebP file in the "image_file" field.',
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const fileMime = (imageFile.type || '').toLowerCase();
      const lowerName = (imageFile.name || '').toLowerCase();
      const validExt = ['.jpg', '.jpeg', '.png', '.webp'].some((ext) =>
        lowerName.endsWith(ext)
      );

      if (!ALLOWED_MIME_TYPES.includes(fileMime) && !validExt) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'UNSUPPORTED_IMAGE_TYPE',
            error: `Unsupported file type "${imageFile.type || imageFile.name}". Supported formats: JPG, JPEG, PNG, WebP.`,
          }),
          {
            status: 415,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (imageFile.size === 0) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'EMPTY_IMAGE_FILE',
            error: 'Uploaded image file is empty (0 bytes).',
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      if (imageFile.size > MAX_FILE_SIZE_BYTES) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'FILE_TOO_LARGE',
            error: 'Uploaded image exceeds the maximum allowed size of 25 MB.',
          }),
          {
            status: 413,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      upstreamForm.append(
        'image_file',
        imageFile,
        imageFile.name || 'upload.png'
      );
    } else if (contentType.includes('application/json')) {
      const body = (await request.json()) as {
        imageBase64?: string;
        imageUrl?: string;
        filename?: string;
      };

      if (body.imageBase64) {
        const { blob, mimeType, filename } = base64ToBlob(body.imageBase64);
        if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
          return new Response(
            JSON.stringify({
              ok: false,
              code: 'UNSUPPORTED_IMAGE_TYPE',
              error: `Unsupported image format "${mimeType}". Supported formats: JPG, JPEG, PNG, WebP.`,
            }),
            {
              status: 415,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        if (blob.size > MAX_FILE_SIZE_BYTES) {
          return new Response(
            JSON.stringify({
              ok: false,
              code: 'FILE_TOO_LARGE',
              error: 'Image exceeds the 25 MB server limit.',
            }),
            {
              status: 413,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        upstreamForm.append('image_file', blob, body.filename || filename);
      } else if (body.imageUrl) {
        const resolvedUrl = new URL(body.imageUrl, request.url).toString();
        const imgRes = await fetch(resolvedUrl);
        if (!imgRes.ok) {
          return new Response(
            JSON.stringify({
              ok: false,
              code: 'SOURCE_IMAGE_FETCH_FAILED',
              error: `Could not fetch source image URL (HTTP ${imgRes.status}).`,
            }),
            {
              status: 400,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
        const imgBlob = await imgRes.blob();
        upstreamForm.append(
          'image_file',
          imgBlob,
          body.filename || 'source-image.jpg'
        );
      } else {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'MISSING_IMAGE_DATA',
            error:
              'Provide an image file via multipart/form-data ("image_file") or JSON.',
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    } else {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'INVALID_CONTENT_TYPE',
          error:
            'Expected multipart/form-data with field "image_file" or application/json.',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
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
      const errText = await upstreamRes.text();
      const cleanErr = extractUpstreamErrorMessage(errText, upstreamRes.status);
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'UPSTREAM_API_ERROR',
          upstreamStatus: upstreamRes.status,
          error: `Photoroom API Error (HTTP ${upstreamRes.status}): ${cleanErr}`,
        }),
        {
          status: upstreamRes.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const arrayBuffer = await upstreamRes.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (bytes.byteLength === 0) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'EMPTY_UPSTREAM_RESPONSE',
          error: 'Photoroom API returned an empty image response.',
        }),
        {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // If caller explicitly requests raw binary image/png
    const clientAccept = request.headers.get('Accept') || '';
    if (
      clientAccept.includes('image/png') &&
      !clientAccept.includes('application/json')
    ) {
      return new Response(arrayBuffer, {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'image/png',
          'Cache-Control': 'no-store',
        },
      });
    }

    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    const base64Result = btoa(binary);
    const resultMime =
      upstreamRes.headers.get('content-type')?.split(';')[0]?.trim() ||
      'image/png';

    return new Response(
      JSON.stringify({
        ok: true,
        provider: 'photoroom',
        mimeType: resultMime,
        sizeBytes: bytes.byteLength,
        resultDataUrl: `data:${resultMime};base64,${base64Result}`,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected error while processing background removal request.',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
};
