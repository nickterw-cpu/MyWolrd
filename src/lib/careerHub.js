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
// Itens marcados com n(...) e seções nsec(...) entraram na versão 2 (ampliação). Os demais são os originais:
// nunca mudar texto, ordem entre eles nem remover, porque os ids dependem disso e há marcações salvas.
const n = (text) => ({ isNew: true, text });
const nsec = (title, items) => ({ isNew: true, title, items: items.map((t) => (typeof t === "string" ? n(t) : t)) });

const GERAL = [
  sec("1. Briefing e definição", [
    "Reunião de briefing com a área solicitante / cliente",
    "Definir objetivo, público-alvo e formato (presencial, híbrido ou online)",
    n("Definir metas e indicadores de sucesso (público, leads, vendas, satisfação, mídia gerada)"),
    "Definir nome, tema e conceito do evento",
    "Definir data, horário e lotação estimada",
    n("Checar conflitos de data (feriados, eventos concorrentes, outros eventos da empresa)"),
    "Definir atrações, palestrantes ou conteúdo",
    n("Mapear quem aprova o quê (área solicitante, liderança, jurídico, marca)"),
    n("Definir os responsáveis por cada frente (produção, comunicação, financeiro, convidados)"),
    "Reunião de kickoff com o time (levar números e referências do último evento)",
    n("Montar o cronograma macro do projeto (marcos e prazos até o evento)"),
    n("Criar a pasta do evento no Drive e o grupo de comunicação do time"),
    "Travar a agenda do time e montar o cronograma colaboradores x dias de evento",
    n("Levantar riscos do projeto e o plano B para cada um"),
  ]),
  sec("2. Orçamento e compras", [
    "Montar planilha de orçamento (custos fixos, variáveis e reserva de 10% a 15%)",
    n("Confirmar verba aprovada e centro de custo"),
    "Pedir orçamentos e guardar todos no Drive (histórico: geral e por fornecedor)",
    n("Comparar pelo menos 3 orçamentos por item relevante"),
    n("Aprovar o orçamento final com a liderança / cliente"),
    "Abrir pedidos de compra / pagamento (internet, brindes, seguro, taxas, serviços, staff)",
    n("Controlar prazos de pagamento, sinais e notas fiscais"),
    n("Conferir regras de cancelamento e multas antes de assinar"),
    "Definir fontes de receita, se houver (ingressos, lotes, patrocínio)",
    "Atualizar a planilha de orçado x realizado ao longo do projeto",
  ]),
  sec("3. Local e documentação", [
    "Escolher o local e fazer visita técnica (capacidade, acessibilidade, energia, internet, estacionamento, docas)",
    n("Fazer pré-reserva da data e ter um local plano B"),
    "Receber a planta e o mapeamento das tomadas / pontos de energia",
    "Fechar contrato do local",
    "Ler e validar o manual do local ou do expositor (regras, horários de montagem, limites)",
    "Alvarás e licenças: AVCB/CLCB (Bombeiros), alvará da prefeitura, ECAD (se tiver música) e seguro do evento",
    n("Plano de segurança: saídas de emergência, rota de evacuação, brigada e posto médico/ambulância conforme o público"),
    n("Acessibilidade: rampas, banheiro PCD, lugares reservados e intérprete de Libras se necessário"),
    n("Acesso e logística: estacionamento/valet, transporte, carga e descarga"),
    n("Hospedagem para equipe e convidados de fora (se aplicável)"),
    n("LGPD: autorização de uso de imagem e de dados dos participantes"),
  ]),
  sec("4. Fornecedores", [
    "Cotar, negociar e contratar fornecedores (A&B, som, luz, LED, cenografia/stand, mobiliário, limpeza, segurança, brigada, internet, staff)",
    n("Contratar fotógrafo e videomaker"),
    n("Contratos assinados com escopo, prazos, entregas e multas"),
    "Validar o cadastro dos fornecedores",
    n("Pedir ART / laudo das estruturas (palco, box truss, stand, arquibancada)"),
    n("Energia de backup (gerador ou nobreak) para o que não pode cair"),
    n("Alimentação e água da equipe e do staff nos dias de montagem e evento"),
    "Reunião de alinhamento com os fornecedores",
    "Combinar com cada fornecedor data e horário de entrega e montagem",
    n("Lista de contatos de emergência de todos os fornecedores"),
  ]),
  sec("5. Atrações e roteiro", [
    "Fechar contratos de atrações / palestrantes",
    n("Briefing para atrações / palestrantes (público, tempo, formato, o que pode e o que não pode)"),
    "Receber riders técnico e de camarim (se houver atração)",
    n("Receber as apresentações dos palestrantes com antecedência e testar"),
    "Organizar viagem, hospedagem e transfer das atrações",
    n("Contratar mestre de cerimônias / apresentador e enviar o script"),
    "Fazer o roteiro minuto a minuto (run of show) com responsáveis",
    n("Ensaio geral com atrações, apresentador e técnica"),
    n("Cachês, notas fiscais e pagamentos das atrações"),
  ]),
  sec("6. Comunicação e materiais", [
    n("Definir mensagem principal, tom de voz e hashtag do evento"),
    "Criar identidade visual e artes (peças, stand, telas)",
    n("Aprovar as artes com a área solicitante / marca"),
    "Plano de divulgação (redes, e-mail/CRM, imprensa, mídia paga, influenciadores)",
    n("Calendário de posts: antes, durante e depois do evento"),
    n("Save the date"),
    "Landing page / plataforma de inscrição ou ingressos",
    n("Página de informações / FAQ: endereço, horários, estacionamento, dress code, acessibilidade"),
    n("E-mails automáticos: confirmação, lembretes (7 dias e 1 dia antes) e instruções de chegada"),
    "Brindes: orçamento, definição, recebimento e local para guardar",
    "Materiais impressos: folders, flyers, crachás e sinalização",
    n("Sinalização do local: direcional, banners, backdrop, totens e saídas"),
    n("Conteúdo das telas: vinheta de abertura, intervalos, patrocinadores e encerramento"),
    n("Revisar textos, ortografia e logos de todos os materiais antes de imprimir"),
  ]),
  nsec("6.1 Convidados e inscrições", [
    "Montar a lista de convidados e VIPs (com segmentação)",
    "Enviar convites e controlar confirmações (RSVP) e lista de espera",
    "Levantar restrições alimentares e necessidades de acessibilidade",
    "Definir o kit do participante (crachá, credencial, brinde, programação)",
    "Plano de recepção dos VIPs (quem recebe, onde ficam, lugares reservados)",
  ]),
  nsec("6.2 Imprensa e influenciadores", [
    "Press release e lista de imprensa",
    "Convidar imprensa e influenciadores",
    "Definir porta-voz e alinhar as mensagens",
    "Espaço e credenciamento para imprensa",
    "Clipping e relatório de mídia depois do evento",
  ]),
  nsec("6.3 Comunicação interna", [
    "Comunicar o evento internamente (comunicado para a empresa e áreas envolvidas)",
    "Manual / briefing do staff: horários, postos, dress code, regras e respostas para dúvidas comuns",
    "Escala do staff com horários de pausa e alimentação",
    "One page de contatos: equipe, fornecedores, local e emergência",
    "Definir canais no dia (grupo de WhatsApp, rádios e quem fala com quem)",
    "Enviar o status do projeto para os envolvidos com frequência combinada",
  ]),
  sec("7. Semana do evento", [
    "Confirmações finais (fornecedores, horários, lista de convidados e VIPs)",
    n("Confirmar horário de chegada de atrações e palestrantes"),
    "Reunião de alinhamento com equipe e líderes de fornecedores (cronograma, planta e emergência)",
    "Definir credenciais por tipo de acesso (staff, produção, imprensa, VIP)",
    n("Testar a plataforma de credenciamento / ingressos"),
    n("Conferir a chegada e o armazenamento de brindes e materiais"),
    "Separar equipamentos emprestados (tablets, carregadores, rádios)",
    n("Imprimir roteiro, planta, lista de convidados e one page de contatos"),
    n("Ver a previsão do tempo e o plano B para áreas abertas"),
    n("Enviar o lembrete final aos participantes"),
    "Kit de produção: prancheta, rádios e baterias, fita crepe, silver tape, tesoura, abraçadeiras, extensões, carregadores, borrifador e primeiros socorros",
  ]),
  sec("8. Montagem", [
    "Acompanhar a montagem e a entrada de equipamentos",
    n("Conferir stand / cenografia com o projeto aprovado"),
    "Testar som, luz, telas/projeção, internet e sinalização",
    n("Testar internet e Wi-Fi com o número de pessoas esperado"),
    "Passagem de som / ensaio",
    n("Checar extintores, saídas de emergência e sinalização de segurança"),
    n("Checar a acessibilidade montada"),
    "Conferir limpeza e decoração",
    "Treinar o staff e posicionar cada pessoa no seu posto",
    n("Fotografar a montagem finalizada (registro)"),
  ]),
  sec("9. Dia do evento", [
    "Chegar antes do primeiro fornecedor",
    n("Briefing rápido com a equipe antes de abrir as portas"),
    "Vistoria de bombeiros / segurança antes de abrir",
    "Credenciamento funcionando (QR code, crachás, filas)",
    n("Controle de público e lotação"),
    "Controlar o cronograma e avisar palestrantes/equipe do tempo",
    "Receber e acompanhar atrações e VIPs",
    n("Ponto de atendimento ao participante (dúvidas, achados e perdidos)"),
    "Monitorar A&B, limpeza, banheiros e segurança",
    "Fotos, vídeos e cobertura nas redes",
    n("Stories e posts em tempo real (seguir o calendário de posts)"),
    n("Captar leads e contatos"),
    "Caixa e vendas (se houver)",
    "Plano de contingência para imprevistos (atrasos, falhas, clima)",
    n("Anotar ocorrências e pontos de melhoria durante o evento"),
  ]),
  sec("10. Desmontagem e pós-evento", [
    "Supervisionar a desmontagem e entregar o local (vistoria e termo de entrega)",
    "Devolver equipamentos emprestados (TI, Facilities, locadoras)",
    "Fechamento financeiro: notas, pagamentos e orçado x realizado",
    n("Agradecimento a participantes, palestrantes, patrocinadores, fornecedores e equipe"),
    n("Enviar fotos, vídeos e materiais aos participantes"),
    n("Post de encerramento nas redes"),
    n("Enviar os leads para o comercial / CRM"),
    "Pesquisa de satisfação em até 48 horas",
    "Relatório pós-evento (público, leads, resultados, fotos)",
    n("Comparar resultados com as metas definidas no briefing"),
    "Reunião de feedback com a equipe (acertos e melhorias)",
    n("Avaliar os fornecedores para os próximos eventos"),
    n("Arquivar tudo no Drive (contratos, notas, fotos, relatório)"),
    n("Atualizar este checklist com as lições aprendidas"),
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

// Ids estáveis: originais por posição entre os originais; novos (v2) por ordem de declaração.
function buildSections(tid, sections) {
  let si = 0, ns = 0, ni = 0;
  return sections.map((sct) => {
    const id = sct.isNew ? `${tid}-v2s-${ns++}` : `${tid}-s${si}`;
    const sIdx = sct.isNew ? null : si++;
    let ii = 0;
    const items = sct.items.map((it) => {
      if (typeof it === "string") return { id: `${tid}-${sIdx}-${ii++}`, text: it, done: false };
      return { id: `${tid}-v2-${ni++}`, text: it.text, done: false };
    });
    return { id, title: sct.title, items };
  });
}

export function defaultChecklists() {
  return TEMPLATES.map((t) => ({
    id: t.id, name: t.name, group: t.group, description: t.description,
    sections: buildSections(t.id, t.sections),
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
  return { plans: DEFAULT_PLANS.map((p) => ({ ...p })), opportunities: DEFAULT_OPPORTUNITIES.map((o) => ({ ...o })), checklists: defaultChecklists(), driveLink: "", templatesVersion: TEMPLATES_VERSION };
}

const OLD_OMIE_NAMES = ["Almier – feira como expositora", "Omier – feira como expositora"];
const arr = (v) => (Array.isArray(v) ? v : []);
// Encaixa seções e itens novos (v2) do modelo num checklist salvo antes da ampliação,
// cada um logo depois do vizinho anterior que já existe. Nada salvo é alterado ou removido.
function mergeNewTemplateItems(saved, template) {
  const isNewId = (id) => /-v2s?-/.test(id);
  const sections = saved.sections.map((sct) => ({ ...sct, items: [...sct.items] }));
  template.sections.forEach((tSec, tsi) => {
    let target = sections.find((x) => x.id === tSec.id);
    if (!target) {
      if (!isNewId(tSec.id)) return;
      const prev = template.sections.slice(0, tsi).reverse().map((x) => sections.findIndex((y) => y.id === x.id)).find((i) => i >= 0);
      target = { ...tSec, items: [] };
      sections.splice(prev === undefined ? 0 : prev + 1, 0, target);
    }
    tSec.items.forEach((tItem, tii) => {
      if (!isNewId(tItem.id) || target.items.some((x) => x.id === tItem.id)) return;
      const prev = tSec.items.slice(0, tii).reverse().map((x) => target.items.findIndex((y) => y.id === x.id)).find((i) => i >= 0);
      target.items.splice(prev === undefined ? 0 : prev + 1, 0, { ...tItem });
    });
  });
  return { ...saved, sections };
}

export const TEMPLATES_VERSION = 2;

export function normalizeCareerHub(raw) {
  if (!raw || typeof raw !== "object") return defaultCareerHub();
  let checklists = arr(raw.checklists).map((c) => ({ ...c, name: OLD_OMIE_NAMES.includes(c.name) ? "Omie" : c.name, sections: arr(c.sections).map((s) => ({ ...s, items: arr(s.items) })) }));
  if (!(raw.templatesVersion >= TEMPLATES_VERSION)) {
    const templates = defaultChecklists();
    checklists = checklists.map((c) => { const t = templates.find((x) => x.id === c.id); return t ? mergeNewTemplateItems(c, t) : c; });
  }
  return {
    plans: arr(raw.plans), opportunities: arr(raw.opportunities), checklists,
    driveLink: typeof raw.driveLink === "string" ? raw.driveLink : "",
    templatesVersion: TEMPLATES_VERSION,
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
