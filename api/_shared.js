const SEGMENTS = {
  retail: 'comércio e lojas',
  services: 'prestação de serviços',
  food: 'alimentação',
  health: 'saúde e estética',
  construction: 'construção e indústria',
  education: 'educação e cursos',
  ecommerce: 'e-commerce'
};

const PRESENCE_LABELS = {
  instagram: 'Instagram profissional',
  website: 'site ou landing page',
  google: 'Perfil da Empresa no Google',
  whatsapp_business: 'WhatsApp Business',
  none: 'nenhuma estrutura informada'
};

const CONTENT_LABELS = {
  none: 'não produz conteúdo',
  occasional: 'publica apenas de vez em quando',
  frequent_no_strategy: 'publica com frequência, mas sem estratégia definida',
  strategic: 'produz conteúdo estratégico com frequência',
  managed: 'possui uma equipe ou profissional responsável pelo conteúdo'
};

const ADS_LABELS = {
  never: 'nunca investiu em anúncios',
  tried_no_return: 'já investiu, mas não teve o retorno esperado',
  stopped: 'já anunciou e interrompeu',
  occasional: 'anuncia ocasionalmente',
  active_unstable: 'anuncia continuamente, mas com resultados instáveis',
  active_tracked: 'anuncia continuamente e acompanha os resultados'
};

const SALES_LABELS = {
  no_process: 'não possui processo de atendimento definido',
  whatsapp_no_followup: 'atende pelo WhatsApp sem acompanhamento estruturado',
  script_some_followup: 'utiliza roteiro e faz alguns retornos',
  structured: 'possui processo comercial organizado',
  crm_metrics: 'utiliza CRM, acompanhamento e indicadores'
};

const PAIN_LABELS = {
  attract: 'atrair mais clientes',
  qualified: 'receber contatos mais qualificados',
  convert: 'transformar contatos em vendas',
  online_sales: 'vender mais pela internet',
  improve_ads: 'melhorar os anúncios atuais',
  positioning: 'fortalecer o posicionamento',
  build_marketing: 'estruturar o marketing do início',
  unknown: 'identificar onde está o principal gargalo'
};

const URGENCY_LABELS = {
  asap: 'o quanto antes',
  days_15: 'nos próximos 15 dias',
  days_30: 'nos próximos 30 dias',
  days_60: 'nos próximos 60 dias',
  researching: 'ainda está pesquisando'
};

const SCORE = {
  presence: { instagram: 7, website: 12, google: 6, whatsapp_business: 5, none: 0 },
  content: { none: 0, occasional: 5, frequent_no_strategy: 11, strategic: 16, managed: 20 },
  ads: { never: 0, tried_no_return: 6, stopped: 7, occasional: 12, active_unstable: 18, active_tracked: 25 },
  sales: { no_process: 0, whatsapp_no_followup: 6, script_some_followup: 14, structured: 20, crm_metrics: 25 }
};

function cleanString(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

function normalizeUrl(value) {
  const clean = cleanString(value, 180);
  if (!clean) return '';
  return /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
}

function isLikelyWebsite(value) {
  const clean = cleanString(value, 180);
  if (!clean || clean.includes(' ')) return false;
  return /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/.*)?$/i.test(clean);
}

export function parseBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

export function validateDiagnostic(raw) {
  const input = {
    name: cleanString(raw.name, 60),
    segment: cleanString(raw.segment, 40),
    segmentOther: cleanString(raw.segmentOther, 80),
    instagram: cleanString(raw.instagram, 100),
    websiteUrl: normalizeUrl(raw.websiteUrl),
    presence: Array.isArray(raw.presence) ? [...new Set(raw.presence.map(item => cleanString(item, 40)))] : [],
    content: cleanString(raw.content, 50),
    ads: cleanString(raw.ads, 50),
    sales: cleanString(raw.sales, 50),
    pain: cleanString(raw.pain, 50),
    urgency: cleanString(raw.urgency, 50),
    companyWebsite: cleanString(raw.companyWebsite, 200),
    eventId: cleanString(raw.eventId, 160),
    tracking: raw.tracking && typeof raw.tracking === 'object' ? raw.tracking : {}
  };

  // Honeypot: bots costumam preencher esse campo invisível.
  if (input.companyWebsite) throw new Error('Envio rejeitado.');
  if (input.name.length < 2) throw new Error('Nome inválido.');
  if (!SEGMENTS[input.segment] && input.segment !== 'other') throw new Error('Segmento inválido.');
  if (input.segment === 'other' && input.segmentOther.length < 2) throw new Error('Informe o segmento.');
  if (!input.presence.length) throw new Error('Estruturas digitais não informadas.');
  if (input.presence.includes('none') && input.presence.length > 1) throw new Error('Seleção de presença inválida.');
  if (input.presence.includes('instagram') && input.instagram.length < 2) throw new Error('Instagram obrigatório.');
  if (input.presence.includes('website') && !isLikelyWebsite(input.websiteUrl)) throw new Error('Site obrigatório ou inválido.');
  if (!(input.content in CONTENT_LABELS)) throw new Error('Conteúdo inválido.');
  if (!(input.ads in ADS_LABELS)) throw new Error('Anúncios inválidos.');
  if (!(input.sales in SALES_LABELS)) throw new Error('Atendimento inválido.');
  if (!(input.pain in PAIN_LABELS)) throw new Error('Desafio inválido.');
  if (!(input.urgency in URGENCY_LABELS)) throw new Error('Urgência inválida.');

  const tracking = {};
  for (const key of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','fbclid','fbp','fbc','landing_url','referrer']) {
    tracking[key] = cleanString(input.tracking[key], key === 'landing_url' || key === 'referrer' ? 1000 : 500);
  }
  input.tracking = tracking;
  return input;
}

export function buildDiagnostic(input) {
  const presenceScore = Math.min(30, input.presence.reduce((sum, key) => sum + (SCORE.presence[key] || 0), 0));
  const contentScore = SCORE.content[input.content] || 0;
  const adsScore = SCORE.ads[input.ads] || 0;
  const salesScore = SCORE.sales[input.sales] || 0;
  const total = Math.min(100, presenceScore + contentScore + adsScore + salesScore);

  const level = total <= 29
    ? { key: 'initial', label: 'Base digital inicial', description: 'Sua empresa ainda possui lacunas importantes na presença, aquisição ou conversão. O primeiro passo é construir uma base consistente antes de aumentar o investimento.' }
    : total <= 49
      ? { key: 'building', label: 'Estrutura em construção', description: 'Sua empresa já iniciou sua presença digital, mas ainda depende de ações isoladas e pode estar deixando oportunidades pelo caminho.' }
      : total <= 69
        ? { key: 'evolving', label: 'Empresa em evolução', description: 'Existem ativos e iniciativas importantes, mas alguns gargalos ainda impedem que marketing e vendas trabalhem de forma previsível.' }
        : total <= 84
          ? { key: 'consolidated', label: 'Estrutura consolidada', description: 'Sua empresa já possui uma boa base digital. O crescimento depende principalmente de integração, otimização e consistência.' }
          : { key: 'scale', label: 'Potencial de escala', description: 'Sua empresa possui uma estrutura digital avançada e pode estar pronta para buscar maior previsibilidade, otimização e escala.' };

  const strengths = [];
  if (input.presence.includes('website')) strengths.push('Já possui um ambiente próprio para apresentar a empresa e converter oportunidades.');
  if (input.presence.includes('instagram')) strengths.push('Já utiliza o Instagram como canal de presença e validação da marca.');
  if (input.presence.includes('google')) strengths.push('Já possui presença no Google e pode ser encontrada em pesquisas do segmento.');
  if (input.presence.includes('whatsapp_business')) strengths.push('Já utiliza uma estrutura comercial no WhatsApp para receber contatos.');
  if (['strategic', 'managed'].includes(input.content)) strengths.push('Mantém uma produção de conteúdo mais estruturada.');
  if (input.ads === 'active_tracked') strengths.push('Já acompanha campanhas e indicadores de mídia paga.');
  if (['structured', 'crm_metrics'].includes(input.sales)) strengths.push('Possui uma base comercial organizada para aproveitar oportunidades.');
  if (!strengths.length) strengths.push('Você já deu um passo importante ao identificar que sua estrutura digital precisa evoluir.');

  const issues = [];
  const add = (id, title, text, action, severity) => issues.push({ id, title, text, action, severity });

  if (!input.presence.includes('website')) {
    add('website', 'Ausência de um ambiente próprio de conversão', 'Sem um site ou landing page, sua empresa depende de canais de terceiros e possui menos controle sobre a apresentação da oferta, o rastreamento e a experiência do cliente. Quando alguém pesquisa no Google, concorrentes com uma estrutura própria podem ocupar esse espaço antes da sua empresa.', 'Construir uma página ou site preparado para apresentar a empresa, responder dúvidas e transformar visitantes em contatos.', 42);
  }
  if (!input.presence.includes('instagram')) {
    add('instagram', 'Baixa validação social nas redes', 'A ausência de um perfil profissional reduz oportunidades de demonstrar experiência, gerar confiança e validar a empresa antes da decisão de compra.', 'Criar ou organizar um Instagram profissional com informações claras, provas, ofertas e conteúdos relevantes.', 25);
  }
  if (!input.presence.includes('google')) {
    add('google', 'Presença limitada nas buscas locais', 'Sem um Perfil da Empresa no Google bem estruturado, a marca pode perder visibilidade quando pessoas próximas pesquisam por produtos ou serviços do segmento.', 'Criar ou otimizar o Perfil da Empresa no Google com informações, fotos, avaliações e formas de contato.', 20);
  }
  if (input.content === 'none' || input.content === 'occasional') {
    add('content', 'Conteúdo sem consistência', 'A baixa frequência reduz a construção de autoridade e faz com que possíveis clientes tenham menos contato com a marca antes da decisão.', 'Criar uma linha de conteúdo baseada nas dúvidas, desejos, objeções e resultados que importam para os clientes.', 33);
  } else if (input.content === 'frequent_no_strategy') {
    add('content_strategy', 'Produção sem direção comercial clara', 'Existe esforço de conteúdo, mas a falta de estratégia pode gerar alcance e interação sem contribuir diretamente para posicionamento, oportunidades ou vendas.', 'Organizar temas, formatos e chamadas para ação de acordo com cada etapa da jornada do cliente.', 24);
  }
  if (input.ads === 'never') {
    add('ads', 'Dependência de alcance orgânico e indicações', 'Sem anúncios, a entrada de oportunidades tende a depender de indicação e movimento espontâneo, reduzindo previsibilidade e velocidade de crescimento.', 'Validar uma estratégia inicial de mídia paga com oferta, criativos, página e rastreamento.', 32);
  } else if (['tried_no_return', 'stopped', 'occasional', 'active_unstable'].includes(input.ads)) {
    add('ads', 'Aquisição sem previsibilidade', 'A experiência atual com anúncios ainda não produz um fluxo consistente de oportunidades. O gargalo pode estar na oferta, nos criativos, na página, na mensuração ou no atendimento.', 'Auditar e organizar campanhas, criativos, oferta, página e critérios de otimização.', 31);
  }
  if (input.sales === 'no_process' || input.sales === 'whatsapp_no_followup') {
    add('sales', 'Oportunidades perdidas no atendimento', 'Gerar contatos sem acompanhar as conversas pode fazer parte do investimento se perder depois que o lead chega. Muitos clientes precisam de retornos antes de tomar uma decisão.', 'Criar um processo simples de atendimento, retorno e acompanhamento das oportunidades.', 40);
  } else if (input.sales === 'script_some_followup') {
    add('sales_process', 'Processo comercial ainda pouco mensurado', 'A empresa já possui uma organização inicial, mas pode não enxergar com clareza quantos contatos avançam, onde desistem e quais campanhas trazem as melhores oportunidades.', 'Definir etapas, responsáveis e indicadores básicos de conversão do atendimento.', 23);
  }

  // Regras combinadas aumentam a utilidade do diagnóstico.
  if (input.presence.includes('website') && ['never', 'stopped'].includes(input.ads)) {
    add('site_without_distribution', 'Site com pouca distribuição', 'Sua empresa já possui um ativo digital importante, mas ele pode receber menos visitantes qualificados do que poderia sem uma estratégia consistente de aquisição.', 'Conectar o site a campanhas de pesquisa e redes sociais, com rastreamento das ações importantes.', 27);
  }
  if (['strategic', 'managed'].includes(input.content) && input.ads === 'never') {
    add('content_without_media', 'Conteúdo dependente apenas do alcance orgânico', 'Sua empresa já produz boas mensagens, mas ainda depende do alcance natural das plataformas. Os melhores conteúdos podem se transformar em criativos de campanhas.', 'Selecionar conteúdos validados e distribuí-los para públicos estratégicos por meio de anúncios.', 26);
  }
  if (['active_unstable', 'active_tracked'].includes(input.ads) && ['no_process', 'whatsapp_no_followup'].includes(input.sales)) {
    add('media_without_sales', 'Investimento em mídia desconectado das vendas', 'A empresa gera atenção e contatos, mas a falta de acompanhamento comercial pode impedir que esse investimento se transforme em receita.', 'Integrar mídia, atendimento e acompanhamento para medir oportunidades qualificadas e vendas.', 45);
  }

  if (!issues.length) {
    add('optimization', 'Integração e otimização da estrutura existente', 'Sua empresa já possui uma base consistente e agora precisa conectar dados de marketing e vendas para encontrar os próximos ganhos.', 'Integrar campanhas, site, CRM e indicadores para orientar otimização e escala.', 12);
  }

  // Prioriza a dor declarada sem falsificar o diagnóstico.
  const priorityByPain = {
    attract: ['ads', 'site_without_distribution', 'google'],
    qualified: ['ads', 'website', 'content_strategy'],
    convert: ['sales', 'sales_process', 'media_without_sales'],
    online_sales: ['website', 'ads', 'site_without_distribution'],
    improve_ads: ['ads', 'media_without_sales'],
    positioning: ['content', 'content_strategy', 'instagram'],
    build_marketing: ['website', 'instagram', 'google', 'content', 'ads', 'sales'],
    unknown: []
  };
  const priority = priorityByPain[input.pain] || [];
  issues.forEach(item => {
    const index = priority.indexOf(item.id);
    if (index >= 0) item.severity += Math.max(3, 12 - index * 3);
  });
  issues.sort((a, b) => b.severity - a.severity);
  const top = issues.slice(0, 3);

  return {
    total,
    level,
    pillars: {
      presence: { score: presenceScore, max: 30, label: 'Presença e descoberta digital' },
      content: { score: contentScore, max: 20, label: 'Conteúdo e posicionamento' },
      ads: { score: adsScore, max: 25, label: 'Aquisição por anúncios' },
      sales: { score: salesScore, max: 25, label: 'Atendimento e conversão' }
    },
    strengths: strengths.slice(0, 4),
    issues: top.map(({ severity, action, ...item }) => item),
    recommendations: top.map(item => item.action),
    summary: `Sua empresa possui uma estrutura digital com nível ${level.label.toLowerCase()}. Os pontos que mais merecem atenção são ${top.map(item => item.title.toLowerCase()).join(', ')}. Organizar esses pilares ajuda a transformar ações isoladas em uma estrutura mais previsível de geração e conversão de oportunidades.`
  };
}

export function decorateInput(input) {
  return {
    ...input,
    segmentLabel: input.segment === 'other' ? input.segmentOther : (SEGMENTS[input.segment] || 'outro segmento'),
    presenceLabels: input.presence.map(item => PRESENCE_LABELS[item]).filter(Boolean),
    contentLabel: CONTENT_LABELS[input.content] || '',
    adsLabel: ADS_LABELS[input.ads] || '',
    salesLabel: SALES_LABELS[input.sales] || '',
    painLabel: PAIN_LABELS[input.pain] || '',
    urgencyLabel: URGENCY_LABELS[input.urgency] || ''
  };
}

export function makeProtocol() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `LV-${suffix}`;
}

export function makeSheetRecord(input, result, protocol) {
  const now = new Date().toISOString();
  const issue = index => result.issues[index]?.title || '';
  const recommendation = index => result.recommendations[index] || '';
  return {
    protocolo: protocol,
    data_hora: now,
    nome: input.name,
    segmento: input.segmentLabel,
    segmento_codigo: input.segment,
    instagram: input.instagram,
    site: input.websiteUrl,
    estruturas: input.presenceLabels,
    conteudo: input.contentLabel,
    anuncios: input.adsLabel,
    atendimento: input.salesLabel,
    desafio: input.painLabel,
    urgencia: input.urgencyLabel,
    score_total: result.total,
    nivel: result.level.label,
    score_presenca: result.pillars.presence.score,
    score_conteudo: result.pillars.content.score,
    score_anuncios: result.pillars.ads.score,
    score_atendimento: result.pillars.sales.score,
    pontos_positivos: result.strengths,
    gargalo_1: issue(0),
    gargalo_2: issue(1),
    gargalo_3: issue(2),
    recomendacao_1: recommendation(0),
    recomendacao_2: recommendation(1),
    recomendacao_3: recommendation(2),
    utm_source: input.tracking.utm_source,
    utm_medium: input.tracking.utm_medium,
    utm_campaign: input.tracking.utm_campaign,
    utm_content: input.tracking.utm_content,
    utm_term: input.tracking.utm_term,
    fbclid: input.tracking.fbclid,
    fbp: input.tracking.fbp,
    fbc: input.tracking.fbc,
    landing_url: input.tracking.landing_url,
    referrer: input.tracking.referrer,
    diagnostic_event_id: input.eventId,
    whatsapp_clicado: 'Não',
    whatsapp_data: '',
    lead_event_id: ''
  };
}

export async function callAppsScript(payload) {
  const url = process.env.APPS_SCRIPT_WEB_APP_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) throw new Error('Apps Script ainda não configurado na Vercel.');
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(url)) {
    throw new Error('APPS_SCRIPT_WEB_APP_URL inválida. Use a URL terminada em /exec.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, ...payload }),
      signal: controller.signal
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { throw new Error(`Resposta inválida do Apps Script: ${text.slice(0, 160)}`); }
    if (!response.ok || !data.ok) throw new Error(data.error || `Apps Script respondeu ${response.status}.`);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function requestContext(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return {
    ip: forwarded || String(req.socket?.remoteAddress || ''),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 1000)
  };
}

export async function sendMetaEvent({ eventName, eventId, sourceUrl, customData = {}, tracking = {}, context = {} }) {
  const pixelId = process.env.META_PIXEL_ID;
  const accessToken = process.env.META_ACCESS_TOKEN;
  if (!pixelId || !accessToken) return { skipped: true };

  const version = process.env.META_GRAPH_VERSION || 'v26.0';
  const userData = {};
  if (context.ip) userData.client_ip_address = context.ip;
  if (context.userAgent) userData.client_user_agent = context.userAgent;
  if (tracking.fbp) userData.fbp = tracking.fbp;
  if (tracking.fbc) userData.fbc = tracking.fbc;

  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId,
    action_source: 'website',
    event_source_url: sourceUrl || tracking.landing_url || '',
    user_data: userData,
    custom_data: customData
  };
  const body = { data: [event] };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  const response = await fetch(`https://graph.facebook.com/${version}/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || `Meta CAPI respondeu ${response.status}.`);
  return data;
}

export function allowOnlyPost(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Método não permitido.' });
    return false;
  }
  return true;
}
