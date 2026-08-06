import {
  allowOnlyPost,
  buildDiagnostic,
  callAppsScript,
  decorateInput,
  makeProtocol,
  makeSheetRecord,
  parseBody,
  requestContext,
  sendMetaEvent,
  validateDiagnostic
} from './_shared.js';

export default async function handler(req, res) {
  if (!allowOnlyPost(req, res)) return;

  try {
    const raw = parseBody(req);
    const cleanInput = validateDiagnostic(raw);
    const input = decorateInput(cleanInput);
    const result = buildDiagnostic(input);
    const protocol = makeProtocol();
    const record = makeSheetRecord(input, result, protocol);

    // A resposta só é devolvida ao quiz depois que a planilha confirma a gravação.
    await callAppsScript({ action: 'diagnostic_complete', record });

    // A falha da CAPI não pode apagar um diagnóstico já salvo.
    try {
      await sendMetaEvent({
        eventName: 'DiagnosticComplete',
        eventId: cleanInput.eventId || `diag_${protocol}`,
        sourceUrl: input.tracking.landing_url,
        tracking: input.tracking,
        context: requestContext(req),
        customData: {
          score: result.total,
          maturity_level: result.level.key,
          lowest_pillar: Object.entries(result.pillars)
            .sort((a, b) => (a[1].score / a[1].max) - (b[1].score / b[1].max))[0][0]
        }
      });
    } catch (metaError) {
      console.error('DiagnosticComplete CAPI:', metaError);
    }

    res.status(200).json({ ok: true, stored: true, protocol, input, result });
  } catch (error) {
    console.error('Diagnóstico:', error);
    res.status(400).json({ ok: false, error: error?.message || 'Não foi possível gerar o diagnóstico.' });
  }
}
