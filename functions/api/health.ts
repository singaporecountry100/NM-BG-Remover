/**
 * Cloudflare Pages Function: GET /api/health
 * Verifies backend API route availability and indicates whether the background removal secret is configured.
 */

interface Env {
  REMOVE_BG_API_KEY?: string;
  REMOVE_BG_UPSTREAM_URL?: string;
  APP_NAME?: string;
}

export const onRequestGet = async (context: { env: Env }) => {
  const isConfigured = Boolean(
    context.env?.REMOVE_BG_API_KEY &&
      context.env.REMOVE_BG_API_KEY.trim().length > 0
  );

  return new Response(
    JSON.stringify({
      service: 'NM BG Remover API',
      tagline: 'AI Background Remover by NM',
      status: 'ok',
      runtime: 'cloudflare-pages-functions',
      aiProviderConfigured: isConfigured,
      endpoint: '/api/v1/remove-background',
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
};
