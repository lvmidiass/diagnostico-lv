import {
  allowOnlyPost,
  callAppsScript,
  parseBody,
  requestContext,
  sendMetaEvent
} from './_shared.js';

function clean(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

export default async function handler(req, res) {
  if (!allowOnlyPost(req, res)) return;

  try {
    const body = parseBody(req);
    const protocol = clean(body.protocol, 40);
    const eventId = clean(body.eventId, 160);
    const score = Number(body.score) || 0;
    const maturityLevel = clean(body.maturityLevel, 80);
    const tracking = body.tracking && typeof body.tracking === 'object' ? body.tracking : {};

    if (!/^LV-[A-Z0-9]{6,20}$/.test(protocol)) throw new Error('Protocolo inválido.');
    if (!eventId) throw new Error('Event ID ausente.');

    await callAppsScript({
      action: 'whatsapp_click',
      protocol,
      whatsappData: new Date().toISOString(),
      leadEventId: eventId
    });

    try {
      await sendMetaEvent({
        eventName: 'Lead',
        eventId,
        sourceUrl: clean(tracking.landing_url, 1000),
        tracking,
        context: requestContext(req),
        customData: {
          content_name: 'Diagnóstico Digital LV',
          lead_source: 'quiz_whatsapp',
          score,
          maturity_level: maturityLevel
        }
      });
    } catch (metaError) {
      console.error('Lead CAPI:', metaError);
    }

    res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Lead:', error);
    res.status(400).json({ ok: false, error: error?.message || 'Não foi possível registrar o clique.' });
  }
}
