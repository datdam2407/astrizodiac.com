export const config = {
  schedule: '5 0 * * *',
};

export default async function handler() {
  const token = process.env.GITHUB_TRIGGER_TOKEN?.trim();
  const repo = process.env.GITHUB_REPO?.trim() || 'datdam2407/astrizodiac.com';

  if (!token) {
    console.error('[daily-rebuild] Missing GITHUB_TRIGGER_TOKEN env var; skipping dispatch.');
    return new Response(JSON.stringify({ ok: false, error: 'Missing GITHUB_TRIGGER_TOKEN' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const endpoint = `https://api.github.com/repos/${repo}/actions/workflows/seo-ci-and-refresh.yml/dispatches`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'AstriZodiac-Netlify-Scheduler/1.0',
      },
      body: JSON.stringify({
        ref: 'main',
        inputs: {
          generate_daily: 'true',
          force_generate: 'false',
        },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      console.error(`[daily-rebuild] GitHub dispatch failed: HTTP ${response.status} ${body.slice(0, 200)}`);
      return new Response(
        JSON.stringify({ ok: false, status: response.status, error: 'GitHub dispatch rejected' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[daily-rebuild] Dispatched seo-ci-and-refresh.yml on ${repo} (HTTP ${response.status}).`);
    return new Response(JSON.stringify({ ok: true, status: response.status }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[daily-rebuild] Dispatch exception: ${msg}`);
    return new Response(JSON.stringify({ ok: false, error: msg }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
