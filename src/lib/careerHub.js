// Carreira: planos (principal, segundo plano, planos B), oportunidades para acompanhar,
// checklists de eventos (geral + específicos) e o link da pasta de currículo/certificados.

export const PLAN_LEVELS = [
  ["principal", "Plano principal"],
  ["segundo", "Segundo plano"],
  ["b", "Plano B"],
];
export const OPPORTUNITY_TYPES = ["Vaga", "Concurso", "Curso", "Freela", "Outro"];
export const OPPORTUNITY_STATUSES = ["De olho", "Inscrita", "Prova / entrevista marcada", "Aprovada", "Encerrada"];

const sec = (title, items) => ({ title, items });

// Checklist geral: o que se repete em qualquer evento, em qualquer lugar (montado a partir de todos os checklists recebidos).
const GERAL = [
  sec("1. Briefing e definição", [
    "Reunião de briefing com a área solicitante / cliente",
    "Definir objetivo, público-alvo e formato (presencial, híbrido ou online)",
    "Definir nome, tema e conceito do evento",
    "Definir data, horário e lotação estimada",
    "Definir atrações, palestrantes ou conteúdo",
    "Reunião de kickoff com o time (levar números e referências do último evento)",
    "Travar a agenda do time e montar o cronograma colaboradores x dias de evento",
  ]),
  sec("2. Orçamento e compras", [
    "Montar planilha de orçamento (custos fixos, variáveis e reserva de 10% a 15%)",
    "Pedir orçamentos e guardar todos no Drive (histórico: geral e por fornecedor)",
    "Abrir pedidos de compra / pagamento (internet, brindes, seguro, taxas, serviços, staff)",
    "Definir fontes de receita, se houver (ingressos, lotes, patrocínio)",
    "Atualizar a planilha de orçado x realizado ao longo do projeto",
  ]),
  sec("3. Local e documentação", [
    "Escolher o local e fazer visita técnica (capacidade, acessibilidade, energia, internet, estacionamento, docas)",
    "Receber a planta e o mapeamento das tomadas / pontos de energia",
    "Fechar contrato do local",
    "Ler e validar o manual do local ou do expositor (regras, horários de montagem, limites)",
    "Alvarás e licenças: AVCB/CLCB (Bombeiros), alvará da prefeitura, ECAD (se tiver música) e seguro do evento",
  ]),
  sec("4. Fornecedores", [
    "Cotar, negociar e contratar fornecedores (A&B, som, luz, LED, cenografia/stand, mobiliário, limpeza, segurança, brigada, internet, staff)",
    "Validar o cadastro dos fornecedores",
    "Reunião de alinhamento com os fornecedores",
    "Combinar com cada fornecedor data e horário de entrega e montagem",
  ]),
  sec("5. Atrações e roteiro", [
    "Fechar contratos de atrações / palestrantes",
    "Receber riders técnico e de camarim (se houver atração)",
    "Organizar viagem, hospedagem e transfer das atrações",
    "Fazer o roteiro minuto a minuto (run of show) com responsáveis",
  ]),
  sec("6. Comunicação e materiais", [
    "Criar identidade visual e artes (peças, stand, telas)",
    "Plano de divulgação (redes, e-mail/CRM, imprensa, mídia paga, influenciadores)",
    "Landing page / plataforma de inscrição ou ingressos",
    "Brindes: orçamento, definição, recebimento e local para guardar",
    "Materiais impressos: folders, flyers, crachás e sinalização",
  ]),
  sec("7. Semana do evento", [
    "Confirmações finais (fornecedores, horários, lista de convidados e VIPs)",
    "Reunião de alinhamento com equipe e líderes de fornecedores (cronograma, planta e emergência)",
    "Definir credenciais por tipo de acesso (staff, produção, imprensa, VIP)",
    "Separar equipamentos emprestados (tablets, carregadores, rádios)",
    "Kit de produção: prancheta, rádios e baterias, fita crepe, silver tape, tesoura, abraçadeiras, extensões, carregadores, borrifador e primeiros socorros",
  ]),
  sec("8. Montagem", [
    "Acompanhar a montagem e a entrada de equipamentos",
    "Testar som, luz, telas/projeção, internet e sinalização",
    "Passagem de som / ensaio",
    "Conferir limpeza e decoração",
    "Treinar o staff e posicionar cada pessoa no seu posto",
  ]),
  sec("9. Dia do evento", [
    "Chegar antes do primeiro fornecedor",
    "Vistoria de bombeiros / segurança antes de abrir",
    "Credenciamento funcionando (QR code, crachás, filas)",
    "Controlar o cronograma e avisar palestrantes/equipe do tempo",
    "Receber e acompanhar atrações e VIPs",
    "Monitorar A&B, limpeza, banheiros e segurança",
    "Fotos, vídeos e cobertura nas redes",
    "Caixa e vendas (se houver)",
    "Plano de contingência para imprevistos (atrasos, falhas, clima)",
  ]),
  sec("10. Desmontagem e pós-evento", [
    "Supervisionar a desmontagem e entregar o local (vistoria e termo de entrega)",
    "Devolver equipamentos emprestados (TI, Facilities, locadoras)",
    "Fechamento financeiro: notas, pagamentos e orçado x realizado",
    "Pesquisa de satisfação em até 48 horas",
    "Relatório pós-evento (público, leads, resultados, fotos)",
    "Reunião de feedback com a equipe (acertos e melhorias)",
  ]),
];

// Específicos: o que só aparece num tipo de evento.
// (id interno "almier" mantido para não perder marcações já salvas; o nome certo é Omie.)
const ALMIER = [
  sec("Planejamento", [
    "Reunião de briefing com a área solicitante",
    "1ª reunião de kickoff – definições (apresentar números e imagens de referência do último evento)",
    "2ª reunião de kickoff – alinhamento e status",
    "Criar apresentação pré-evento",
    "Reunião de briefing com o time antes do evento",
  ]),
  sec("Stand", [
    "Definição do stand",
    "Definir fornecedor do stand (se aplicável)",
    "Definição do maquinário do stand",
    "Solicitar a criação da arte do stand",
    "Enviar arte do stand (portal, fornecedor ou afins)",
    "Recebimento do manual do expositor",
    "Validação do manual do expositor",
    "Receber mapeamento das tomadas",
  ]),
  sec("Orçamentos e compras", [
    "Anexar todos os orçamentos no Drive (orçamento geral e de cada fornecedor)",
    "Atualizar planilha de orçamentos",
    "Enviar histórico de propostas",
    "Abertura de pipes: internet, brinde, seguro, taxas, serviços, staff e outros",
    "Validar / solicitar cadastro de fornecedores (se aplicável)",
    "Acordar com os fornecedores as entregas (dia e horário)",
  ]),
  sec("Brindes e materiais", [
    "Solicitar orçamento de brindes",
    "Definição de brindes",
    "Alinhar local para armazenamento dos brindes",
    "Recebimento de brindes",
    "Verificar folders / flyers disponíveis",
    "Coletor de contatos (se aplicável)",
    "Solicitar tablet (se aplicável)",
    "Ajustar a LP do evento",
    "Atualizar PPT \"vídeo de transição das telas\"",
  ]),
  sec("Equipe e SDRs", [
    "Receber lista de SDRs participantes",
    "Incluir SDRs na plataforma",
    "Montar cronograma colaboradores x dias de evento",
    "Travar a agenda do time",
  ]),
  sec("Evento", [
    "Levar borrifador",
    "Acompanhar montagem e acesso aos estandes",
    "1º dia de evento",
    "2º dia de evento",
    "Desmontagem",
  ]),
  sec("Pós-evento", [
    "Relatório pós-evento",
    "Atualização de orçado x realizado",
    "Devolução dos tablets (TI)",
    "Devolução dos carregadores (Facilities)",
  ]),
];

const SHOW = [
  sec("Contratação e técnica", [
    "Negociar cachê, data, horário de palco, tempo de show e exclusividade territorial",
    "Validar rider técnico (som, luz, instrumentos) e mapa de palco",
    "Validar rider de camarim (alimentos, bebidas, toalhas, móveis)",
    "Verificar acústica, carga elétrica (gerador principal e backup), docas e cobertura se for área externa",
  ]),
  sec("Licenças e segurança", [
    "Recolher ECAD antes do evento",
    "AVCB/CLCB, alvará de evento temporário e plano de evacuação",
    "Comunicar a Polícia Militar, contratar brigadistas e ambulância UTI (conforme o público)",
  ]),
  sec("Fornecedores e logística", [
    "Contratar som (P.A. e monitor), luz, LED, palco/treliças e grades de contenção",
    "Reservar voos, transfers, hospedagem e alimentação de artistas e roadies",
    "Configurar bilheteria (lotes, meia-entrada, cortesias)",
    "Contratar operação de bares (caixas, garçons, estoque de bebidas e gelo)",
  ]),
  sec("Semana do show", [
    "Colocar o técnico da casa em contato com o técnico da banda",
    "Definir pulseiras/credenciais (AAA, produção, artista, imprensa, VIP, bar)",
    "Acompanhar montagem de palco, fly de som, testes de gerador e grades",
    "Montar camarins conforme o rider",
    "Garantir palco pronto para a passagem de som no horário",
  ]),
  sec("Dia do show", [
    "Abrir portões só após liberação dos bombeiros e fim da passagem de som",
    "Receber o artista no backstage e alinhar horário de subida ao palco",
    "Stage manager: troca de bandas, tempo de show e encerramento",
    "Monitorar filas, bares, gelo, banheiros e segurança na grade",
  ]),
  sec("Pós-show", [
    "Saída segura do artista antes da desmontagem pesada",
    "Fechar borderô, sangrias de caixa e estoque do bar; pagar comissões",
    "Vistoria final e termo de entrega do local",
  ]),
];

const FEIRA = [
  sec("Planejamento e expositores", [
    "Planta baixa e setorização (ruas, corredores conforme Bombeiros, alimentação, banheiros, credenciamento, palco)",
    "Numerar todos os estandes",
    "Criar o manual do expositor (regras, horários, alturas, NRs, limite de decibéis, contatos)",
    "Gerenciar mapa de vendas de espaços, patrocínios e cotas de ativação",
    "Contratar montadora oficial, elétrica, limpeza, segurança, internet dedicada e ambulância",
    "Aprovar projetos dos estandes construídos com ARTs/RRTs",
    "Configurar inscrição antecipada, totens e coletores de leads para expositores",
  ]),
  sec("Montagem do pavilhão", [
    "Marcar no piso os limites de cada estande",
    "Agendar carga e descarga nas docas e exigir EPIs",
    "Acompanhar elétrica, hidráulica, internet e carpete",
    "Vistoria técnica com engenheiro e bombeiros (extintores, saídas, estruturas)",
    "Limpeza pesada e retirada do plástico do carpete na madrugada anterior",
  ]),
  sec("Dias de feira", [
    "Monitorar filas, credenciais de expositores, imprensa e VIPs",
    "Fiscalizar volume de som dos estandes e cronograma de palestras",
    "Equipe de plantão: eletricista, encanador, TI e limpeza",
    "Controlar saída de equipamentos com autorização assinada",
  ]),
  sec("Desmontagem e resultados", [
    "Desligar energia e liberar montadoras com termo de liberação do expositor",
    "Recolher coletores de leads e entregar relatórios aos expositores",
    "Vistoria do pavilhão antes do check-out",
    "Relatório de métricas e abertura da pré-venda da próxima edição",
  ]),
];

const INGRESSO = [
  sec("Vendas e financeiro", [
    "Elaborar meta de vendas",
    "Planejar viradas de lote, descontos e promoções",
    "Monitorar vendas",
    "Abertura e fechamento de caixa no dia",
    "Pagamento das equipes e prestação de contas",
    "Distribuição de bônus e gorjetas",
  ]),
  sec("Patrocínios e parceiros", [
    "Definir objetivos do evento para pedir patrocínio",
    "Mapear patrocinadores de eventos parecidos",
    "Montar proposta e cotas de patrocínio",
    "Definir parcerias e ativações dos patrocinadores",
  ]),
  sec("Marketing estratégico", [
    "Analisar eventos anteriores e fazer benchmark com outros produtores",
    "Mapear concorrentes e montar matriz SWOT",
    "Definir personas e objetivos SMART",
    "Estratégia por canal (Instagram, TikTok, WhatsApp, influenciadores, imprensa, e-mail, OOH)",
    "Orçamento de marketing e calendário de posts",
    "Release para a imprensa e e-mail marketing (CRM)",
  ]),
  sec("Comunicação ao vivo", [
    "Contagem regressiva e aviso \"É hoje\" por e-mail/WhatsApp",
    "Mostrar preparativos, backstage e público chegando",
    "Cobertura / live nas redes e fotógrafo circulando",
  ]),
  sec("Pós-evento", [
    "Enviar certificados (se houver)",
    "Responder reclamações e interagir nas redes",
    "Publicar campanha pós-evento e abrir venda do próximo",
    "Fechamento contábil e notas fiscais",
    "Encaminhar doações de meia social (se houver)",
  ]),
];

const TEMPLATES = [
  { id: "geral", name: "Checklist geral de eventos", group: "geral", description: "Serve para qualquer evento, em qualquer lugar.", sections: GERAL },
  { id: "almier", name: "Omie", group: "especifico", description: "Participação da empresa em feiras: stand, brindes, SDRs e pipes.", sections: ALMIER },
  { id: "show", name: "Produção de show", group: "especifico", description: "Artistas, riders, palco, bilheteria e bar.", sections: SHOW },
  { id: "feira", name: "Organização de feira (pavilhão)", group: "especifico", description: "Quando a organização da feira é sua: planta, expositores e montadoras.", sections: FEIRA },
  { id: "ingresso", name: "Evento com ingresso e patrocínio", group: "especifico", description: "Vendas, patrocinadores, marketing e comunicação ao vivo.", sections: INGRESSO },
];

export function defaultChecklists() {
  return TEMPLATES.map((t) => ({
    id: t.id, name: t.name, group: t.group, description: t.description,
    sections: t.sections.map((s, si) => ({ id: `${t.id}-s${si}`, title: s.title, items: s.items.map((text, ii) => ({ id: `${t.id}-${si}-${ii}`, text, done: false })) })),
  }));
}

const DEFAULT_PLANS = [
  { id: "plano-shows", title: "Produção de shows e desfiles", level: "principal", notes: "", nextSteps: "" },
  { id: "plano-crm", title: "Campanhas e CRM", level: "segundo", notes: "", nextSteps: "" },
  { id: "plano-concurso", title: "Concurso público", level: "b", notes: "", nextSteps: "" },
  { id: "plano-estetica", title: "Curso de estética", level: "b", notes: "", nextSteps: "" },
];

// Pesquisa feita em 10/12/2026 em sites de notícias de concursos e de vagas: confirmar sempre no edital / site oficial.
const RESEARCH_NOTE = "Encontrado na pesquisa de 10/12/2026. Confirme datas e requisitos no edital oficial.";
const opp = (id, planId, type, title, org, deadline, link, notes) => ({ id, planId, type, title, org, deadline, link, status: "De olho", notes: notes ? `${notes} ${RESEARCH_NOTE}` : RESEARCH_NOTE });
const DEFAULT_OPPORTUNITIES = [
  opp("op-cetesb", "plano-concurso", "Concurso", "Cetesb – 107 vagas (84 de nível superior)", "Governo de SP", "2026-12-14", "https://blog.grancursosonline.com.br/concursos-sao-paulo-sp/", "Até R$ 12.023,52. Prova prevista para 21/02/2027."),
  opp("op-spaguas", "plano-concurso", "Concurso", "SP Águas – 190 vagas + cadastro reserva", "Governo de SP", "2026-12-17", "https://www.gazetasp.com.br/brasil/concursos-em-sao-paulo-reunem-milhares-de-vagas-e-salarios-de-ate-r-12-mil-com-inscricoes-abertas-em-dezembro-e-oportunidades-para-2027/", "Inicial de até R$ 12.070."),
  opp("op-jandira", "plano-concurso", "Concurso", "Prefeitura de Jandira – 1.370 vagas", "Prefeitura de Jandira", "2027-01-04", "https://www.questapp.app.br/concursos/estado/sp", "Vários níveis de escolaridade."),
  opp("op-usp", "plano-concurso", "Concurso", "USP (Fuvest) – nível médio", "USP", "2027-01-07", "https://www.gazetasp.com.br/brasil/concursos-em-sao-paulo-reunem-milhares-de-vagas-e-salarios-de-ate-r-12-mil-com-inscricoes-abertas-em-dezembro-e-oportunidades-para-2027/", ""),
  opp("op-gcm-campinas", "plano-concurso", "Concurso", "GCM Campinas – 100 vagas (nível médio)", "Prefeitura de Campinas", "2027-01-08", "https://www.questapp.app.br/concursos/estado/sp", "Prova em 21/03/2027."),
  opp("op-osasco", "plano-concurso", "Concurso", "Prefeitura de Osasco – 107 vagas + cadastro reserva", "Prefeitura de Osasco", "2027-01-18", "https://www.questapp.app.br/concursos/estado/sp", "Prova em 07/03/2027."),
  opp("op-campinas", "plano-concurso", "Concurso", "Prefeitura de Campinas – 485 vagas previstas (FCC)", "Prefeitura de Campinas", "", "https://blog.grancursosonline.com.br/concursos-2027/", "Previsto: 15 editais entre 2027 e 2029, 109 cargos."),
  opp("op-ses", "plano-concurso", "Concurso", "Secretaria da Saúde SP – 532 vagas (autorizado)", "Governo de SP", "", "https://www.estrategiaconcursos.com.br/blog/concursos-sp/", "Aguardando edital; vários níveis, inclusive superior."),
  opp("op-paula-souza", "plano-concurso", "Concurso", "Centro Paula Souza (Etecs/Fatecs) – 2.374 vagas autorizadas", "Governo de SP", "", "https://blog.grancursosonline.com.br/concursos-sao-paulo-sp-previstos-2027/", "Previsto para 2027."),
  opp("op-vagas-eventos", "plano-shows", "Vaga", "Buscar: produtor(a) de eventos em São Paulo", "Indeed", "", "https://br.indeed.com/produtor-de-eventos-vagas-jobs?l=S%C3%A3o+Paulo%2C+SP", "Busca salva: abra para ver as vagas mais recentes (corporativo, shows, ativações)."),
  opp("op-vagas-eventos-2", "plano-shows", "Vaga", "Buscar: vagas de eventos em São Paulo", "Vagas.com", "", "https://www.vagas.com.br/vagas-de-eventos-em-sao-paulo", "Busca salva."),
  opp("op-vagas-moda", "plano-shows", "Vaga", "Buscar: produtor(a) de moda / desfiles em São Paulo", "Vagas.com", "", "https://www.vagas.com.br/vagas-de-produtor-de-moda-em-sao-paulo", "Busca salva. Dica: olhar também o site da SPFW e agências de produção de desfiles."),
  opp("op-vagas-crm", "plano-crm", "Vaga", "Buscar: analista de CRM em São Paulo", "Vagas.com", "", "https://www.vagas.com.br/vagas-de-analista-de-crm-em-sao-paulo", "Busca salva. Os requisitos que mais aparecem: Salesforce Marketing Cloud e SQL."),
];

export function defaultCareerHub() {
  return { plans: DEFAULT_PLANS.map((p) => ({ ...p })), opportunities: DEFAULT_OPPORTUNITIES.map((o) => ({ ...o })), checklists: defaultChecklists(), driveLink: "" };
}

const OLD_OMIE_NAMES = ["Almier – feira como expositora", "Omier – feira como expositora"];
const arr = (v) => (Array.isArray(v) ? v : []);
export function normalizeCareerHub(raw) {
  if (!raw || typeof raw !== "object") return defaultCareerHub();
  return {
    plans: arr(raw.plans), opportunities: arr(raw.opportunities),
    checklists: arr(raw.checklists).map((c) => ({ ...c, name: OLD_OMIE_NAMES.includes(c.name) ? "Omie" : c.name, sections: arr(c.sections).map((s) => ({ ...s, items: arr(s.items) })) })),
    driveLink: typeof raw.driveLink === "string" ? raw.driveLink : "",
  };
}

export function checklistProgress(checklist) {
  const items = checklist.sections.flatMap((s) => s.items);
  return { done: items.filter((i) => i.done).length, total: items.length };
}

const mapChecklist = (hub, id, fn) => ({ ...hub, checklists: hub.checklists.map((c) => (c.id === id ? fn(c) : c)) });
const mapItems = (c, fn) => ({ ...c, sections: c.sections.map((s) => fn(s)) });

export const toggleChecklistItem = (hub, id, itemId) =>
  mapChecklist(hub, id, (c) => mapItems(c, (s) => ({ ...s, items: s.items.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)) })));
export const resetChecklist = (hub, id) =>
  mapChecklist(hub, id, (c) => mapItems(c, (s) => ({ ...s, items: s.items.map((i) => ({ ...i, done: false })) })));
export const addChecklistItem = (hub, id, sectionId, text, newId) => {
  const clean = String(text || "").trim();
  if (!clean) return hub;
  return mapChecklist(hub, id, (c) => mapItems(c, (s) => (s.id === sectionId ? { ...s, items: [...s.items, { id: newId, text: clean, done: false }] } : s)));
};
export const removeChecklistItem = (hub, id, itemId) =>
  mapChecklist(hub, id, (c) => mapItems(c, (s) => ({ ...s, items: s.items.filter((i) => i.id !== itemId) })));

// Dias até o prazo (null sem prazo). today e deadline em "AAAA-MM-DD".
export function daysUntil(deadline, today) {
  if (!deadline) return null;
  const [a, b] = [deadline, today].map((d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)));
  return Math.round((a - b) / 86400000);
}

// Abertas primeiro, por prazo mais próximo (sem prazo depois); encerradas e com prazo vencido no fim.
export function sortOpportunities(list, today) {
  const rank = (o) => {
    const d = daysUntil(o.deadline, today);
    if (o.status === "Encerrada" || (d !== null && d < 0 && o.status === "De olho")) return [2, 0];
    return d === null ? [1, 0] : [0, d];
  };
  return [...list].sort((x, y) => { const [a, b] = [rank(x), rank(y)]; return a[0] - b[0] || a[1] - b[1]; });
}
