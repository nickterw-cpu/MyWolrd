// Régua de comunicação de eventos: catálogos (objetivos, públicos, tons, canais, métricas),
// recomendação de canais por público, sugestão de régua por porte e progresso de cada régua.

export const OBJECTIVES = [
  { id: "inscricoes", label: "Gerar inscrições", hint: "Foco em alcance e em um CTA claro para a página de inscrição." },
  { id: "presenca", label: "Garantir presença", hint: "Quem se inscreveu precisa aparecer: lembretes perto da data e instruções de chegada." },
  { id: "leads", label: "Gerar leads e oportunidades", hint: "Captar contatos qualificados e passar rápido para o comercial." },
  { id: "vendas", label: "Vender ingressos ou produtos", hint: "Benefícios, prova social, lotes e escassez com prazo real." },
  { id: "marca", label: "Fortalecer a marca", hint: "Alcance, conteúdo e cobertura antes, durante e depois." },
  { id: "relacionamento", label: "Relacionamento", hint: "Clientes e parceiros se sentindo prestigiados: convite pessoal e experiência." },
  { id: "lancamento", label: "Lançar produto ou novidade", hint: "Spoilers antes, revelação no evento e desdobramento depois." },
];

export const AUDIENCES = [
  { id: "clientes", label: "Clientes" },
  { id: "leads", label: "Leads e prospects" },
  { id: "vips", label: "VIPs e convidados especiais" },
  { id: "parceiros", label: "Parceiros e contadores" },
  { id: "imprensa", label: "Imprensa" },
  { id: "influenciadores", label: "Influenciadores" },
  { id: "internos", label: "Time interno" },
  { id: "comunidade", label: "Comunidade e seguidores" },
  { id: "participantes", label: "Inscritos / quem está no evento" },
];

export const TONES = [
  { id: "proximo", label: "Próximo e descontraído", hint: "Comunidade, redes sociais e WhatsApp. Fala como gente." },
  { id: "institucional", label: "Institucional", hint: "Imprensa, parceiros grandes e comunicados oficiais." },
  { id: "inspirador", label: "Inspirador", hint: "Abertura de campanha, palestras e propósito do evento." },
  { id: "educativo", label: "Técnico e educativo", hint: "Conteúdo, contadores e B2B: mostrar o que a pessoa vai aprender." },
  { id: "exclusivo", label: "Exclusivo / premium", hint: "VIPs e convites especiais: personalização e poucos lugares." },
  { id: "urgente", label: "Urgente (escassez)", hint: "Últimas vagas e fim de lote. Só com prazo real, e sem exagerar." },
];

export const CHANNELS = [
  { id: "email", name: "E-mail / CRM", icon: "mail", what: "Convites, lembretes, confirmações e pós-evento para a base cadastrada.", bestFor: ["clientes", "leads", "parceiros", "participantes"], when: "Do save the date ao pós-evento", pros: "Barato, segmentável, mede aberturas e cliques.", cautions: "Assunto forte, frequência controlada e só para quem autorizou (LGPD)." },
  { id: "whatsapp", name: "WhatsApp", icon: "message", what: "Mensagens diretas: convite pessoal, lembretes e avisos no dia.", bestFor: ["clientes", "vips", "parceiros", "participantes"], when: "Perto da data (é amanhã, é hoje) e durante o evento", pros: "Abertura altíssima e resposta rápida.", cautions: "Pouco volume, mensagem curta e lista com autorização; evitar parecer spam." },
  { id: "sms_push", name: "SMS / Push do app", icon: "bell", what: "Avisos curtos e urgentes.", bestFor: ["participantes", "clientes"], when: "No dia e em mudanças de última hora", pros: "Chega na hora.", cautions: "Texto curtíssimo; push só para quem tem o app." },
  { id: "instagram", name: "Instagram", icon: "camera", what: "Feed, stories e reels: divulgação, contagem regressiva e cobertura.", bestFor: ["comunidade", "leads", "influenciadores"], when: "Antes (aquecimento), durante (cobertura) e depois (recortes)", pros: "Alcance, visual e prova social.", cautions: "Precisa de constância e de linguagem nativa da rede." },
  { id: "tiktok", name: "TikTok", icon: "video", what: "Vídeos curtos: bastidores, trends, contagem regressiva e recortes do evento.", bestFor: ["comunidade", "leads", "influenciadores"], when: "Aquecimento, cobertura e recortes depois", pros: "Alcance orgânico alto, inclusive para quem ainda não segue a marca.", cautions: "Linguagem nativa da plataforma (nada de peça institucional); constância e agilidade." },
  { id: "youtube", name: "YouTube", icon: "youtube", what: "Vídeo do convite, transmissão ao vivo e gravações das palestras.", bestFor: ["comunidade", "leads", "clientes"], when: "Convite, transmissão no dia e conteúdo depois", pros: "O conteúdo continua sendo encontrado por meses.", cautions: "Produção de vídeo e direitos de imagem dos palestrantes." },
  { id: "facebook", name: "Facebook (página, evento e grupos)", icon: "facebook", what: "Página do evento no Facebook, grupos do nicho e anúncios.", bestFor: ["comunidade", "leads"], when: "Divulgação e lembretes (quem confirma no evento recebe avisos)", pros: "Ainda forte com públicos mais maduros e em grupos locais.", cautions: "Ver se o seu público ainda está lá antes de investir." },
  { id: "x_threads", name: "X (Twitter) e Threads", icon: "at", what: "Posts rápidos, conversa ao vivo e hashtag do evento.", bestFor: ["comunidade", "imprensa", "influenciadores"], when: "Durante o evento (tempo real) e anúncios", pros: "Bom para tempo real e para jornalistas.", cautions: "Precisa de alguém acompanhando e respondendo na hora." },
  { id: "linkedin", name: "LinkedIn", icon: "briefcase", what: "Autoridade: palestrantes, temas e bastidores para o público profissional.", bestFor: ["leads", "parceiros", "imprensa", "clientes"], when: "Anúncio do evento, palestrantes e pós com números", pros: "Público B2B qualificado.", cautions: "Tom mais profissional; post de pessoas engaja mais que o da empresa." },
  { id: "midia_paga", name: "Mídia paga (Ads)", icon: "megaphone", what: "Anúncios em Meta, Google ou LinkedIn para alcançar gente nova.", bestFor: ["leads", "comunidade"], when: "Quando a base própria não basta para a meta de inscritos", pros: "Escala e segmentação.", cautions: "Verba, público bem definido e links com UTM para medir." },
  { id: "site_lp", name: "Site / landing page", icon: "globe", what: "Página com inscrição, programação, FAQ e informações de chegada.", bestFor: ["leads", "clientes", "participantes", "imprensa"], when: "Desde o primeiro anúncio até o dia", pros: "Destino de todos os outros canais.", cautions: "Tem que estar atualizada e carregar rápido no celular." },
  { id: "plataforma_inscricao", name: "Plataforma de inscrição (Sympla, Eventbrite, Even3)", icon: "ticket", what: "A própria plataforma divulga o evento na vitrine e nas buscas, e manda e-mails e lembretes para os inscritos.", bestFor: ["leads", "comunidade", "participantes"], when: "Desde a abertura das inscrições até o dia", pros: "Alcança quem procura eventos na plataforma; lembretes automáticos para inscritos.", cautions: "Página bem preenchida (capa, descrição, categoria, palavras-chave); ver regras e taxas de divulgação." },
  { id: "agendas", name: "Agendas e guias de eventos", icon: "calendar", what: "Sites e perfis que listam eventos (agendas da cidade, do setor, de associações e de entidades de classe).", bestFor: ["comunidade", "leads"], when: "Assim que as inscrições abrirem", pros: "Divulgação gratuita ou barata para quem já está procurando eventos.", cautions: "Prazos de envio de cada agenda; mandar informações completas e imagem no tamanho certo." },
  { id: "blog_news", name: "Blog e newsletter", icon: "file", what: "Conteúdo sobre o tema do evento e destaque na newsletter.", bestFor: ["clientes", "comunidade", "leads"], when: "Aquecimento e desdobramento do conteúdo depois", pros: "Gera interesse e busca orgânica.", cautions: "Precisa de antecedência para produzir." },
  { id: "comercial", name: "Time comercial", icon: "users", what: "Card e texto prontos para o comercial convidar a carteira.", bestFor: ["clientes", "leads", "vips"], when: "Convite e reforço nas semanas antes", pros: "Convite pessoal converte muito.", cautions: "Entregar o material pronto e o prazo para convidar." },
  { id: "parceiros_collabs", name: "Parceiros e collabs", icon: "handshake", what: "Parceiros, patrocinadores e comunidades divulgando para as bases deles.", bestFor: ["parceiros", "comunidade", "leads"], when: "Convite e contagem regressiva", pros: "Chega em públicos novos com credibilidade.", cautions: "Kit de divulgação pronto, regras de marca e LGPD na troca de bases." },
  { id: "comunidades", name: "Comunidades e grupos (WhatsApp, Telegram, Discord, Slack)", icon: "messages", what: "Divulgação em grupos e comunidades do nicho, e um grupo próprio para os inscritos.", bestFor: ["comunidade", "participantes", "parceiros"], when: "Divulgação antes e avisos durante o evento", pros: "Público engajado e conversa direta.", cautions: "Pedir licença ao moderador; não virar spam." },
  { id: "embaixadores", name: "Embaixadores e indicação (member get member)", icon: "userplus", what: "Clientes, palestrantes e participantes convidando outras pessoas, com link próprio ou benefício por indicação.", bestFor: ["clientes", "parceiros", "comunidade"], when: "Do convite até as últimas vagas", pros: "Indicação de quem já confia na marca converte muito.", cautions: "Kit pronto para compartilhar e regra clara do benefício." },
  { id: "outros_eventos", name: "Outros eventos e palestras", icon: "presentation", what: "Falar do evento em feiras, meetups, webinars e palestras de outras pessoas ou da própria empresa.", bestFor: ["leads", "parceiros", "comunidade"], when: "Semanas e meses antes", pros: "Público já interessado no tema.", cautions: "Combinar com o organizador; levar QR code para a inscrição." },
  { id: "influenciadores", name: "Influenciadores", icon: "star", what: "Criadores que divulgam e cobrem o evento.", bestFor: ["influenciadores", "comunidade"], when: "Aquecimento e cobertura ao vivo", pros: "Alcance e prova social.", cautions: "Briefing, contrato e entregas combinadas." },
  { id: "imprensa", name: "Assessoria de imprensa", icon: "news", what: "Release, convite à imprensa e porta-voz.", bestFor: ["imprensa"], when: "Eventos grandes e lançamentos", pros: "Credibilidade e alcance espontâneo.", cautions: "Notícia de verdade, antecedência e porta-voz preparado." },
  { id: "podcast", name: "Podcasts", icon: "podcast", what: "Participação em podcasts do nicho ou episódio próprio sobre o tema do evento.", bestFor: ["comunidade", "leads"], when: "Aquecimento", pros: "Conteúdo aprofundado e audiência fiel.", cautions: "Agenda de gravação com antecedência." },
  { id: "radio_tv", name: "Rádio e TV", icon: "radio", what: "Entrevistas, anúncios e permutas em rádio e TV.", bestFor: ["comunidade", "imprensa"], when: "Eventos grandes e abertos ao público", pros: "Grande alcance local.", cautions: "Custo alto; faz sentido para eventos de massa." },
  { id: "ooh", name: "Mídia exterior (OOH)", icon: "signpost", what: "Outdoor, painéis digitais, metrô, pontos de ônibus e elevadores.", bestFor: ["comunidade", "leads"], when: "Semanas antes de eventos grandes", pros: "Visibilidade e lembrança de marca.", cautions: "Custo e prazo de produção; mensagem curtíssima com QR code ou endereço." },
  { id: "panfletagem", name: "Panfletagem e pontos parceiros", icon: "store", what: "Flyers, cartazes e displays em lojas, faculdades, coworkings e pontos do público.", bestFor: ["comunidade", "leads"], when: "Semanas antes", pros: "Barato e local.", cautions: "Pedir autorização; QR code para inscrição." },
  { id: "interno", name: "Comunicação interna", icon: "building", what: "E-mail interno, Slack e murais para o time saber e divulgar.", bestFor: ["internos"], when: "Antes (informar e engajar) e depois (resultados)", pros: "Time engajado vira divulgador.", cautions: "Dizer o que se espera de cada pessoa." },
  { id: "assinatura_email", name: "Assinatura de e-mail do time", icon: "mail", what: "Banner do evento na assinatura de e-mail de todo o time.", bestFor: ["clientes", "parceiros", "leads"], when: "Do convite até a semana do evento", pros: "Aparece em cada e-mail enviado, sem custo.", cautions: "Pedir para o time trocar a assinatura e tirar depois do evento." },
  { id: "produto", name: "Comunicação no produto", icon: "monitor", what: "Pop-up ou banner dentro do sistema / app para quem já usa.", bestFor: ["clientes"], when: "Convite e lembretes", pros: "Fala com o cliente ativo na hora em que ele está usando.", cautions: "Não atrapalhar o uso; combinar com a área de produto." },
  { id: "convite_fisico", name: "Convite personalizado / kit", icon: "gift", what: "Convite físico ou kit enviado para a casa ou empresa.", bestFor: ["vips", "imprensa", "influenciadores"], when: "Semanas antes, para poucos convidados", pros: "Encanta e gera conteúdo espontâneo.", cautions: "Custo, prazo de produção e endereço confirmado." },
  { id: "no_local", name: "No local do evento", icon: "map", what: "Telas, sinalização, apresentador e peças que o participante vê.", bestFor: ["participantes"], when: "Durante o evento", pros: "Atenção total de quem já está lá.", cautions: "Tudo revisado e instalado antes de abrir as portas." },
  { id: "qr_materiais", name: "Materiais da empresa (QR code)", icon: "qr", what: "QR code ou aviso do evento em embalagens, notas, boletos, cardápios, recepção e telas da empresa.", bestFor: ["clientes", "comunidade"], when: "Semanas antes", pros: "Aproveita contatos que já acontecem todos os dias.", cautions: "Combinar com as áreas donas de cada material." },
];

export const KPIS = [
  { id: "inscritos", label: "Inscritos", hint: "Total e por origem (links com UTM)." },
  { id: "presenca", label: "Presença / no-show", hint: "Quantos inscritos foram de fato." },
  { id: "abertura", label: "Abertura e cliques", hint: "E-mails e WhatsApp: entregas, aberturas e cliques." },
  { id: "alcance", label: "Alcance nas redes", hint: "Alcance, engajamento e menções." },
  { id: "leads", label: "Leads gerados", hint: "Contatos qualificados enviados ao comercial." },
  { id: "vendas", label: "Vendas", hint: "Ingressos, produtos ou oportunidades fechadas." },
  { id: "nps", label: "NPS / satisfação", hint: "Pesquisa em até 48 horas." },
  { id: "imprensa", label: "Mídia espontânea", hint: "Matérias e menções na imprensa." },
];

export const PORTES = [["P", "Pequeno"], ["M", "Médio"], ["G", "Grande"]];
export const TOUCHPOINT_STATUSES = ["a fazer", "pronta", "enviada"];

// "D-30" → -30; "Dia 1" → 0.01; "D+1" → 1001 (depois do último dia)
export function momentOrder(when) {
  const w = String(when || "").trim();
  let m = w.match(/^D\s*-\s*(\d+)$/i);
  if (m) return -Number(m[1]);
  m = w.match(/^Dia\s*(\d+)$/i);
  if (m) return Number(m[1]) / 100;
  m = w.match(/^D\s*\+\s*(\d+)$/i);
  if (m) return 1000 + Number(m[1]);
  return 500;
}
export function phaseOf(when) {
  const o = momentOrder(when);
  return o < 0 ? "antes" : o >= 1000 ? "depois" : "durante";
}
export function sortTouchpoints(list) {
  return [...(list || [])].sort((a, b) => momentOrder(a.when) - momentOrder(b.when));
}

export function recommendChannels(audiences) {
  const chosen = new Set(audiences || []);
  if (!chosen.size) return [];
  return CHANNELS
    .map((channel, index) => ({ channel, index, matches: AUDIENCES.filter((a) => chosen.has(a.id) && channel.bestFor.includes(a.id)) }))
    .filter((r) => r.matches.length)
    .sort((a, b) => b.matches.length - a.matches.length || a.channel.bestFor.length - b.channel.bestFor.length || a.index - b.index)
    .map(({ channel, matches }) => ({ channel, matches }));
}

// Modelos de peça: [momento, título, canais preferidos, portes em que entra]
const TEMPLATES = [
  ["D-45", "Save the date", ["email", "instagram", "linkedin"], "G"],
  ["D-30", "Convite oficial (com link de inscrição)", ["email", "whatsapp", "comercial"], "GM"],
  ["D-21", "Convite oficial (com link de inscrição)", ["email", "whatsapp"], "P"],
  ["D-21", "Card e texto para o comercial convidar a carteira", ["comercial", "whatsapp"], "GM"],
  ["D-15", "Faltam 2 semanas", ["email", "instagram", "whatsapp"], "G"],
  ["D-10", "Spoiler das novidades / cupom", ["instagram", "email"], "G"],
  ["D-7", "Falta 1 semana (programação e palestrantes)", ["email", "linkedin", "instagram"], "GM"],
  ["D-3", "Faltam 3 dias", ["whatsapp", "instagram", "email"], "G"],
  ["D-1", "É amanhã! (horário, endereço e como chegar)", ["whatsapp", "email", "sms_push"], "GMP"],
  ["D+1", "Agradecimento + pesquisa NPS", ["email", "whatsapp"], "GMP"],
  ["D+7", "Desdobramento do conteúdo (recortes, fotos, gravação)", ["instagram", "blog_news", "linkedin"], "GM"],
];

export function suggestRegua({ porte = "M", days = 1, channels = [] } = {}, { newId } = {}) {
  const id = newId || (() => Math.random().toString(36).slice(2, 10));
  const pick = (prefs) => prefs.find((c) => channels.includes(c)) || (channels.length ? channels[0] : prefs[0]);
  const make = (when, title, prefs) => ({ id: id(), when, title, channel: pick(prefs), audience: "", status: "a fazer", notes: "" });
  const out = TEMPLATES.filter((t) => t[3].includes(porte)).map(([when, title, prefs]) => make(when, title, prefs));
  const n = Math.max(1, Math.min(10, Number(days) || 1));
  for (let d = 1; d <= n; d++) {
    out.push(make(`Dia ${d}`, d === 1 ? "É hoje! Boas-vindas e programação do dia 1" : `Programação do dia ${d} (palestras, lounge, ativações)`, ["whatsapp", "email", "sms_push"]));
  }
  out.push(make(`Dia ${n}`, "Sorteio: como participar, horário e depois os ganhadores", ["whatsapp", "no_local", "instagram"]));
  return sortTouchpoints(out);
}

const STEP_LABELS = [
  ["mensagem", "Objetivo e mensagem"], ["publico", "Público"], ["tom", "Tom de voz"],
  ["canais", "Canais"], ["regua", "Régua (cronograma)"], ["metricas", "Métricas"],
];
export const PLAN_STEPS = STEP_LABELS.map(([id, label]) => ({ id, label }));

export function planProgress(plan) {
  const p = plan || {};
  const done = {
    mensagem: !!p.objective && !!String(p.message || "").trim(),
    publico: (p.audiences || []).length > 0,
    tom: (p.tones || []).length > 0,
    canais: (p.channels || []).length > 0,
    regua: (p.touchpoints || []).length > 0,
    metricas: (p.kpis || []).length > 0,
  };
  const steps = PLAN_STEPS.map((s) => ({ ...s, done: done[s.id] }));
  return { steps, done: steps.filter((s) => s.done).length, total: steps.length };
}

const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === "string" ? v : "");

export function newCommsPlan(partial = {}) {
  return {
    id: "", name: "", date: "", porte: "M", days: 1,
    objective: "", message: "", promise: "", cta: "",
    audiences: [], audienceNotes: "", tones: [], wordsUse: "", wordsAvoid: "",
    channels: [], touchpoints: [], kpis: [], goals: "",
    ...partial,
  };
}

export function normalizeCommsPlans(raw) {
  return arr(raw).filter((p) => p && typeof p === "object").map((p) => {
    const base = newCommsPlan(p);
    return {
      ...base,
      id: str(base.id), name: str(base.name), porte: ["P", "M", "G"].includes(base.porte) ? base.porte : "M",
      days: Math.max(1, Math.min(10, Number(base.days) || 1)),
      audiences: arr(base.audiences), tones: arr(base.tones), channels: arr(base.channels), kpis: arr(base.kpis),
      touchpoints: arr(base.touchpoints).filter((t) => t && typeof t === "object").map((t) => ({ id: str(t.id), when: str(t.when), title: str(t.title), channel: str(t.channel), audience: str(t.audience), status: TOUCHPOINT_STATUSES.includes(t.status) ? t.status : "a fazer", notes: str(t.notes) })),
    };
  });
}

// ---------- Régua em calendário: "D-7", "Dia 2", "D+1" ↔ data de verdade, a partir da data do evento ----------
function shiftDate(date, days) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function diffDays(a, b) {
  return Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 86400000);
}
const ISO = /^\d{4}-\d{2}-\d{2}$/;

// Data da peça (ou "" quando o evento não tem data ou o "quando" não é D-n / Dia n / D+n).
export function touchpointDate(when, eventDate, days = 1) {
  if (!ISO.test(eventDate || "")) return "";
  const w = String(when || "").trim();
  let m = w.match(/^D\s*-\s*(\d+)$/i);
  if (m) return shiftDate(eventDate, -Number(m[1]));
  m = w.match(/^Dia\s*(\d+)$/i);
  if (m) return shiftDate(eventDate, Math.max(1, Number(m[1])) - 1);
  m = w.match(/^D\s*\+\s*(\d+)$/i);
  if (m) return shiftDate(eventDate, Math.max(1, Number(days) || 1) - 1 + Number(m[1]));
  return "";
}

// O contrário: a peça arrastada para um dia vira D-n, Dia n ou D+n.
export function whenForDate(date, eventDate, days = 1) {
  if (!ISO.test(eventDate || "") || !ISO.test(date || "")) return "";
  const offset = diffDays(eventDate, date);
  const total = Math.max(1, Number(days) || 1);
  if (offset < 0) return `D-${-offset}`;
  if (offset < total) return `Dia ${offset + 1}`;
  return `D+${offset - total + 1}`;
}
