export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Método não permitido.' });
  }

  const url = process.env.APPS_SCRIPT_WEB_APP_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) {
    return res.status(503).json({
      ok: false,
      appsScriptConfigured: false,
      error: 'Configure APPS_SCRIPT_WEB_APP_URL e APPS_SCRIPT_SECRET na Vercel.'
    });
  }

  try {
    const response = await fetch(url, { redirect: 'follow' });
    const data = await response.json();
    return res.status(response.ok && data.ok ? 200 : 502).json({
      ok: Boolean(response.ok && data.ok),
      appsScriptConfigured: true,
      appsScript: data,
      metaCapiConfigured: Boolean(process.env.META_PIXEL_ID && process.env.META_ACCESS_TOKEN)
    });
  } catch (error) {
    return res.status(502).json({
      ok: false,
      appsScriptConfigured: true,
      error: error?.message || 'Não foi possível acessar o Apps Script.'
    });
  }
}
