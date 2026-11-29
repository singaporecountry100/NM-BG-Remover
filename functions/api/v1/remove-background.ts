/**
 * Cloudflare Pages Function: POST /api/v1/remove-background
 * Handles server-side AI background removal for NM BG Remover ("AI Background Remover by NM").
 *
 * Security Rules:
 * - Never hardcodes or exposes API keys in source code or client responses.
 * - Reads REMOVE_BG_API_KEY strictly from Cloudflare environment secrets (`context.env.REMOVE_BG_API_KEY`).
 * - Never returns fake or mocked transparent cutouts when the upstream API key is unconfigured.
 */

interface Env {
  REMOVE_BG_API_KEY?: string;
  REMOVE_BG_UPSTREAM_URL?: string;
}

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];
const MAX_BYTES = 25 * 1024 * 1024; // 25 MB server ceiling

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}) => {
  const { request, env } = context;

  // 1. Verify server-side secret configuration without faking results
  const apiKey = env?.REMOVE_BG_API_KEY?.trim();
  const upstreamUrl =
    env?.REMOVE_BG_UPSTREAM_URL?.trim() ||
    'https://api.remove.bg/v1.0/removebg';

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'BACKEND_API_KEY_NOT_CONFIGURED',
        error:
          'Server-side AI background removal secret (REMOVE_BG_API_KEY) is not configured yet on this deployment. Add REMOVE_BG_API_KEY in your Cloudflare Pages environment secrets.',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  try {
    const contentType = request.headers.get('content-type') || '';

    // 2. Handle multipart/form-data or JSON base64 payload
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const imageFile = formData.get('image_file') || formData.get('file');

      if (!imageFile || !(imageFile instanceof File)) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'MISSING_IMAGE_FILE',
            error: 'Please provide an image file in the "image_file" field.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (!ALLOWED_MIME_TYPES.includes(imageFile.type.toLowerCase())) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'UNSUPPORTED_FORMAT',
            error: `Unsupported format "${imageFile.type}". Supported formats: JPG, JPEG, PNG, WebP.`,
          }),
          { status: 415, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (imageFile.size > MAX_BYTES) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'FILE_TOO_LARGE',
            error: 'Uploaded file exceeds the 25 MB server limit.',
          }),
          { status: 413, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const upstreamForm = new FormData();
      upstreamForm.append('image_file', imageFile);
      upstreamForm.append('size', 'auto');

      const upstreamRes = await fetch(upstreamUrl, {
        method: 'POST',
        headers: {
          'X-Api-Key': apiKey,
        },
        body: upstreamForm,
      });

      if (!upstreamRes.ok) {
        const errText = await upstreamRes.text();
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'UPSTREAM_API_ERROR',
            error: `Upstream segmentation service returned HTTP ${upstreamRes.status}.`,
            details: errText.slice(0, 300),
          }),
          {
            status: upstreamRes.status,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const resultBuffer = await upstreamRes.arrayBuffer();
      return new Response(resultBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Cache-Control': 'no-store',
        },
      });
    } else if (contentType.includes('application/json')) {
      const body = (await request.json()) as {
        imageBase64?: string;
        imageUrl?: string;
      };

      if (!body.imageBase64 && !body.imageUrl) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'MISSING_IMAGE_DATA',
            error: 'Provide either "imageBase64" or "imageUrl" in the JSON body.',
          }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const upstreamForm = new FormData();
      if (body.imageBase64) {
        const cleanedBase64 = body.imageBase64.replace(
          /^data:image\/[a-zA-Z+]+;base64,/,
          ''
        );
        upstreamForm.append('image_file_b64', cleanedBase64);
      } else if (body.imageUrl) {
        upstreamForm.append('image_url', body.imageUrl);
      }
      upstreamForm.append('size', 'auto');

      const upstreamRes = await fetch(upstreamUrl, {
        method: 'POST',
        headers: {
          'X-Api-Key': apiKey,
        },
        body: upstreamForm,
      });

      if (!upstreamRes.ok) {
        return new Response(
          JSON.stringify({
            ok: false,
            code: 'UPSTREAM_API_ERROR',
            error: `Upstream segmentation service returned HTTP ${upstreamRes.status}.`,
          }),
          {
            status: upstreamRes.status,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      const arrayBuffer = await upstreamRes.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Result = btoa(binary);

      return new Response(
        JSON.stringify({
          ok: true,
          mimeType: 'image/png',
          resultDataUrl: `data:image/png;base64,${base64Result}`,
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        ok: false,
        code: 'INVALID_CONTENT_TYPE',
        error: 'Expected multipart/form-data or application/json.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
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
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
