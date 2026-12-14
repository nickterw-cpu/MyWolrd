import { normalizeCommsPlans } from "./commsPlan.js";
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
const n = (text, v = 2) => ({ isNew: true, v, text });
const nsec = (title, items, v = 2) => ({ isNew: true, v, title, items: items.map((t) => (typeof t === "string" ? n(t, v) : t.orig ? { ...n(t.text, v), only: t.only } : t)) });
// Versão 4 (itens genéricos vindos da Omie / WebCafé).
const n4 = (text) => n(text, 4);
// Formato: P(...) = só presencial (aparece em Presencial e Híbrido); O(...) = só online (Online e Híbrido);
// A(...) = qualquer formato, mesmo dentro de seção presencial. Sem marcação = segue a seção (ou serve para todos).
const tagFormat = (x, only) => (typeof x === "string" ? { orig: true, text: x, only } : { ...x, only });
const P = (x) => tagFormat(x, "presencial");
const O = (x) => tagFormat(x, "online");
const A = (x) => tagFormat(x, "todos");
// Versão 3 (processos Omie, dez/2026).
const n3 = (text) => n(text, 3);
const nsec3 = (title, items) => nsec(title, items, 3);
// Versão 5 (comunicação durante o evento, dez/2026).
const n5 = (text) => n(text, 5);
// Versão 6 (comunicação visual: tudo o que o participante vê).
const n6 = (text) => n(text, 6);
// Versão 7 (peças e estruturas do local).
const n7 = (text) => n(text, 7);
// Versão 8 (verba total, passagens e hospedagem, pedido das peças e brindes).
const n8 = (text) => n(text, 8);

const GERAL = [
  sec("1. Briefing e definição", [
    n4("Reunião de pré-briefing com a liderança para alinhar o macro antes do briefing"),
    "Reunião de briefing com a área solicitante / cliente",
    "Definir objetivo, público-alvo e formato (presencial, híbrido ou online)",
    n("Definir metas e indicadores de sucesso (público, leads, vendas, satisfação, mídia gerada)"),
    "Definir nome, tema e conceito do evento",
    n4("Escolher o tema a partir das dores e interesses do público"),
    "Definir data, horário e lotação estimada",
    n3("Classificar o porte do evento (pequeno, médio ou grande) para dimensionar divulgação, verba e equipe"),
    n("Checar conflitos de data (feriados, eventos concorrentes, outros eventos da empresa)"),
    "Definir atrações, palestrantes ou conteúdo",
    n("Mapear quem aprova o quê (área solicitante, liderança, jurídico, marca)"),
    n3("Listar todas as áreas impactadas e chamar todas para o kickoff (comercial, compras, jurídico, financeiro, marketing, TI, operações)"),
    n("Definir os responsáveis por cada frente (produção, comunicação, financeiro, convidados)"),
    "Reunião de kickoff com o time (levar números e referências do último evento)",
    n4("Criar a apresentação pré-evento (objetivo, números e referências do último evento, cronograma e responsáveis)"),
    n4("Alinhar com o comercial as ações paralelas no evento (agenda de reuniões com clientes e prospects)"),
    n("Montar o cronograma macro do projeto (marcos e prazos até o evento)"),
    n("Criar a pasta do evento no Drive e o grupo de comunicação do time"),
    "Travar a agenda do time e montar o cronograma colaboradores x dias de evento",
    n("Levantar riscos do projeto e o plano B para cada um"),
  ]),
  sec("2. Orçamento e compras", [
    n8("Consultar e entender a verba total do projeto: quanto é, de onde vem (centro de custo), o que já está comprometido e o que precisa caber nela"),
    "Montar planilha de orçamento (custos fixos, variáveis e reserva de 10% a 15%)",
    n("Confirmar verba aprovada e centro de custo"),
    "Pedir orçamentos e guardar todos no Drive (histórico: geral e por fornecedor)",
    n("Comparar pelo menos 3 orçamentos por item relevante"),
    n("Aprovar o orçamento final com a liderança / cliente"),
    "Abrir pedidos de compra / pagamento (internet, brindes, seguro, taxas, serviços, staff)",
    P(n8("Compra / reserva de passagens e hospedagem da equipe (quando aplicável): quem viaja, datas, documentos, aprovação e política de viagem da empresa")),
    n("Controlar prazos de pagamento, sinais e notas fiscais"),
    n("Conferir regras de cancelamento e multas antes de assinar"),
    "Definir fontes de receita, se houver (ingressos, lotes, patrocínio)",
    n3("Lançar cada custo na planilha no momento da contratação, com o número do pedido / chamado de pagamento"),
    n3("Antes de fechar cada contratação, conferir se ainda tem saldo; se não tiver, pedir aprovação antes"),
    n4("Acompanhar o status de cada contratação (em negociação, aguardando aprovação, contratado, pago)"),
    n4("Conferir o total da planilha a cada nova contratação para não passar do orçamento"),
    "Atualizar a planilha de orçado x realizado ao longo do projeto",
  ]),
  P(sec("3. Local e documentação", [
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
    A(n("LGPD: autorização de uso de imagem e de dados dos participantes")),
  ])),
  sec("4. Fornecedores", [
    P("Cotar, negociar e contratar fornecedores (A&B, som, luz, LED, cenografia/stand, mobiliário, limpeza, segurança, brigada, internet, staff)"),
    P(n("Contratar fotógrafo e videomaker")),
    n("Contratos assinados com escopo, prazos, entregas e multas"),
    "Validar o cadastro dos fornecedores",
    n4("Enviar as artes finais para a gráfica, o fornecedor ou o portal do evento dentro do prazo"),
    P(n("Pedir ART / laudo das estruturas (palco, box truss, stand, arquibancada)")),
    P(n("Energia de backup (gerador ou nobreak) para o que não pode cair")),
    P(n("Alimentação e água da equipe e do staff nos dias de montagem e evento")),
    "Reunião de alinhamento com os fornecedores",
    P("Combinar com cada fornecedor data e horário de entrega e montagem"),
    n("Lista de contatos de emergência de todos os fornecedores"),
    P(n3("Transporte de materiais: pedir com antecedência (15 a 25 dias, mais se tiver montagem de kits)")),
    P(n3("Passar para a transportadora: lista de materiais, volumes, peso, dimensões, endereço com CEP, dados para nota fiscal de remessa, responsável pelo recebimento, janela de entrega e regras de acesso (docas, elevador)")),
    P(n3("Confirmar a entrega dos materiais 48 a 24 horas antes")),
    P(n3("Planejar a logística reversa (o que volta, quando e com quem)")),
  ]),
  sec("5. Atrações e roteiro", [
    "Fechar contratos de atrações / palestrantes",
    n("Briefing para atrações / palestrantes (público, tempo, formato, o que pode e o que não pode)"),
    P("Receber riders técnico e de camarim (se houver atração)"),
    n("Receber as apresentações dos palestrantes com antecedência e testar"),
    P("Organizar viagem, hospedagem e transfer das atrações"),
    n("Contratar mestre de cerimônias / apresentador e enviar o script"),
    "Fazer o roteiro minuto a minuto (run of show) com responsáveis",
    n4("Revisar a apresentação do palestrante (marca, ortografia) e guardar uma cópia de backup no Drive"),
    n4("Vídeo do palestrante convidando para o evento (com roteiro)"),
    n("Ensaio geral com atrações, apresentador e técnica"),
    n("Cachês, notas fiscais e pagamentos das atrações"),
  ]),
  O(nsec3("5.1 Se for online ou híbrido", [
    "Definir a plataforma de transmissão e a conta (Zoom, YouTube, LinkedIn, Stream)",
    "Criar a sala / link e definir host, co-hosts e moderador do chat",
    "Roteiro do host com os CTAs e quem responde as perguntas técnicas no chat",
    "Peças da transmissão: background virtual, vinheta de abertura e encerramento, nome e cargo na tela e tela de espera",
    "Ensaio técnico (áudio, vídeo e tela compartilhada) na véspera ou 30 minutos antes",
    "Entrar na sala 15 a 20 minutos antes, com o PPT de backup pronto",
    "Iniciar a gravação antes de abrir para o público",
    "Enquete ou dinâmica de interação",
    "Plano de contingência técnica (queda de internet, palestrante sem áudio)",
    "Editar e publicar a gravação e enviar para os inscritos",
    "Lista de presentes x ausentes para o comercial / CRM",
  ])),
  sec("6. Comunicação e materiais", [
    n("Definir mensagem principal, tom de voz e hashtag do evento"),
    n8("Solicitar a criação das peças de comunicação: briefing para a Criação com a lista de peças, formatos, textos e prazos"),
    "Criar identidade visual e artes (peças, stand, telas)",
    n("Aprovar as artes com a área solicitante / marca"),
    "Plano de divulgação (redes, e-mail/CRM, imprensa, mídia paga, influenciadores)",
    n("Calendário de posts: antes, durante e depois do evento"),
    n("Save the date"),
    "Landing page / plataforma de inscrição ou ingressos",
    n("Página de informações / FAQ: endereço, horários, estacionamento, dress code, acessibilidade"),
    n("E-mails automáticos: confirmação, lembretes (7 dias e 1 dia antes) e instruções de chegada"),
    n4("Consultar o estoque de brindes e materiais antes de comprar"),
    "Brindes: orçamento, definição, recebimento e local para guardar",
    n4("Definir os extras do evento (ativações, cenografia, lojinha, painel de fotos, DJ ou música, alimentação)"),
    P("Materiais impressos: folders, flyers, crachás e sinalização"),
    P(n("Sinalização do local: direcional, banners, backdrop, totens e saídas")),
    n("Conteúdo das telas: vinheta de abertura, intervalos, patrocinadores e encerramento"),
    n("Revisar textos, ortografia e logos de todos os materiais antes de imprimir"),
    n4("Incluir as marcas de parceiros e patrocinadores nas peças (conferir as regras de uso)"),
    n4("Material pronto para o time comercial divulgar (card e texto)"),
    n4("Acionar parceiros, grupos e collabs para divulgar"),
    n3("Régua de contagem regressiva (save the date, convite, faltam 2 semanas, 1 semana, 3 dias, é amanhã, é hoje)"),
    n3("Gerar links com UTM para saber de onde vêm os inscritos"),
    n3("Alinhar antes o que vai ser fotografado e gravado na cobertura"),
    n3("Sorteios e promoções: validar o regulamento com o jurídico"),
    n3("Se for parceria: contrato de uso de marca, compartilhamento de base (LGPD) e kit de divulgação para o parceiro"),
    n3("Prazo de produção dos brindes: papelaria 5–10 dias úteis; personalizados 10–15; vestuário 15–20; kits 15–25; sob medida 25–35"),
  ]),
  nsec("6.1 Convidados e inscrições", [
    "Montar a lista de convidados e VIPs (com segmentação)",
    "Enviar convites e controlar confirmações (RSVP) e lista de espera",
    n4("Enviar convite de calendário para os inscritos (com link ou endereço)"),
    n3("Acompanhar o número de inscritos e fazer reforço de divulgação se a adesão estiver baixa"),
    n3("Mandar o número de inscritos para o comercial / liderança com frequência combinada"),
    P(n3("Lista de convidados com documento para a portaria, se o local exigir")),
    "Levantar restrições alimentares e necessidades de acessibilidade",
    P("Definir o kit do participante (crachá, credencial, brinde, programação)"),
    P("Plano de recepção dos VIPs (quem recebe, onde ficam, lugares reservados)"),
  ]),
  nsec("6.2 Imprensa e influenciadores", [
    "Press release e lista de imprensa",
    "Convidar imprensa e influenciadores",
    "Definir porta-voz e alinhar as mensagens",
    P("Espaço e credenciamento para imprensa"),
    "Clipping e relatório de mídia depois do evento",
  ]),
  nsec("6.3 Comunicação interna", [
    "Comunicar o evento internamente (comunicado para a empresa e áreas envolvidas)",
    "Manual / briefing do staff: horários, postos, dress code, regras e respostas para dúvidas comuns",
    n4("Lista da equipe que vai trabalhar no evento e cadastro de cada pessoa na plataforma / credenciamento do organizador"),
    "Escala do staff com horários de pausa e alimentação",
    "One page de contatos: equipe, fornecedores, local e emergência",
    "Definir canais no dia (grupo de WhatsApp, rádios e quem fala com quem)",
    n3("Reuniões de acompanhamento recorrentes com pauta padrão"),
    n3("War room (sala de decisões rápidas) nos dias críticos, se necessário"),
    "Enviar o status do projeto para os envolvidos com frequência combinada",
  ]),
  nsec("6.4 Comunicação durante o evento", [
    "Listar tudo o que precisa ser comunicado durante o evento, além do convite: programação, sorteios, ativações, horários, brindes, novidades e mudanças",
    "Peças de CRM para disparar no dia: boas-vindas, programação do dia, lembretes das atividades e encerramento",
    "Evento de mais de um dia: uma peça de programação para cada dia (palestras, lounge, ativações) disparada na véspera ou na manhã do dia",
    "Programação do lounge / espaços paralelos: horários e destaques comunicados para quem está no evento",
    "Sorteio: comunicar que vai ter, como participar, horário e local do sorteio e onde está o regulamento",
    "Sorteio: anunciar os ganhadores e explicar como retirar o prêmio",
    "Definir o canal e o horário de cada peça (e-mail, WhatsApp, push/SMS, app do evento, telas, sinalização)",
    "Segmentar os disparos: quem está no evento, inscritos que ainda não chegaram e quem passou pelo stand",
    A("Avisos ao vivo: roteiro do apresentador ou mensagens fixadas no chat (próxima atividade, sorteio, links)"),
    P("Telas e totens no local com a programação e o próximo destaque"),
    "Textos prontos para mudanças e imprevistos (atraso, troca de sala, atividade cancelada)",
    "Deixar as peças do dia aprovadas e agendadas antes do evento; definir quem dispara e quem aprova no dia",
    "Alinhar com o social o que é cobertura (redes) e o que é aviso (CRM), para não repetir mensagens",
  ], 5),
  nsec("6.5 Comunicação visual: tudo o que o participante vê", [
    "Mapear a jornada do participante (da inscrição à saída) e listar a peça de cada ponto de contato",
    "Todas as peças com a mesma identidade do evento (KV, cores, fontes, logos e hashtag)",
    "Planilha de peças: formato, medida, sangria, prazo, fornecedor, quem aprova e status de cada uma",
    "Template de PPT do evento para os palestrantes (capa, divisórias e encerramento), com prazo para devolverem",
    "Revisar e padronizar os PPTs recebidos (marca, fontes, ortografia) e montar uma versão final única",
    "Slides de abertura, intervalo (\"voltamos em X minutos\"), patrocinadores, QR code da pesquisa e encerramento",
    "Tarjas (lower thirds) com nome e cargo dos palestrantes",
    P("Backdrop e painel de fotos (logo, hashtag, medida e lugar onde vai ficar)"),
    P("Telão / LED do palco: arquivos no formato e na resolução certos, testados no local"),
    P("Crachás e credenciais com layout por tipo de acesso (participante, staff, imprensa, VIP)"),
    P("Placas de cada espaço com a programação (auditório, salas, lounge, stand)"),
    P("Roll-ups, totens, adesivos de chão e envelopamento do stand"),
    P("Peças de mesa e balcão: cardápio, Wi-Fi, QR codes (pesquisa, cadastro, redes) e displays"),
    P("Programação impressa ou QR code com a agenda do evento"),
    P("Identificação do staff (camiseta, crachá ou botton)"),
    P("Brindes, sacolas e embalagens com a identidade do evento"),
    O("Fundo virtual, tela de espera e banner da plataforma (Zoom, YouTube, Sympla)"),
    "Certificado, e-mails e página do evento com a mesma identidade",
    P("Conferir no local, antes de abrir, cada peça instalada (posição, leitura de longe, luz, erros)"),
  ], 6),
  nsec("6.6 Peças e estruturas do local", [
    P("Ficha de palco de cada palestrante / atração: ordem e horário de entrada, microfone, PPT ou vídeo, posição no palco, entradas e saídas"),
    P("Pórtico de entrada / fachada com a marca do evento"),
    P("Totens e placas direcionais (entrada, credenciamento, salas, banheiros, alimentação e saídas), conferindo o caminho completo"),
    P("Balcão de credenciamento: arte, divisão das filas (por letra, VIP, imprensa) e materiais do balcão"),
    P("Cenografia de palco: projeto aprovado, medidas do LED / telão e aplicação da marca"),
    P("Banners: quantidade, medidas e lugar de cada um"),
    P("Adesivos de piso e parede (caminhos, marcação de fila, área de fotos)"),
    P("Testeira dos estandes: nome de cada expositor padronizado e com a grafia conferida"),
    P("Pulseira de acesso por tipo de público (participante, VIP, staff, imprensa): cor e quantidade"),
    A("Certificado de participação: arte, texto, carga horária, quem recebe e como vai ser enviado"),
  ], 7),
  nsec("6.7 Brindes (se tiver)", [
    "Verificar se o evento vai ter brindes (se não tiver, pular esta parte)",
    "Consultar o estoque de brindes e materiais que já existe antes de comprar",
    "Definir para quem é cada brinde (participantes, VIPs, palestrantes, equipe, sorteio) e a quantidade, com uma margem de sobra",
    "Definir a verba dos brindes dentro da verba total do projeto",
    "Escolher o tipo de brinde (P, M ou G) e como vai ser entregue (entrada, stand, sorteio, kit)",
    "Pedir pelo menos 3 orçamentos: preço por unidade, quantidade mínima, prazo de produção e frete",
    "Aprovar a arte da personalização (logo, cores, posição e tamanho) com a marca",
    "Fazer o pedido dentro do prazo de produção: papelaria 5–10 dias úteis; personalizados e eletrônicos 10–15; vestuário 15–20; kits 15–25 (+3 a 5 de montagem); sob medida 25–35",
    "Abrir o pedido de compra / pagamento e lançar na planilha de orçamento",
    "Kits: providenciar embalagens, sacolas, cartão / tag e combinar quem monta",
    "Definir onde os brindes vão ser entregues e guardados (endereço, responsável e horário)",
    "Conferir na entrega: quantidade, qualidade e personalização",
    P("Levar os brindes até o evento (transporte, quem leva e quando chega)"),
    O("Online: coletar os endereços e enviar pelos Correios ou transportadora"),
    "No dia: quem entrega, para quem e as regras (lista, cadastro, sorteio)",
    "Depois: contar o que sobrou e devolver ao estoque",
  ], 8),
  sec("7. Semana do evento", [
    "Confirmações finais (fornecedores, horários, lista de convidados e VIPs)",
    n("Confirmar horário de chegada de atrações e palestrantes"),
    n3("Treinamento do time que vai atender o público (conteúdo, produtos e abordagem)"),
    "Reunião de alinhamento com equipe e líderes de fornecedores (cronograma, planta e emergência)",
    P("Definir credenciais por tipo de acesso (staff, produção, imprensa, VIP)"),
    n("Testar a plataforma de credenciamento / ingressos"),
    P(n("Conferir a chegada e o armazenamento de brindes e materiais")),
    P("Separar equipamentos emprestados (tablets, carregadores, rádios)"),
    P(n("Imprimir roteiro, planta, lista de convidados e one page de contatos")),
    P(n("Ver a previsão do tempo e o plano B para áreas abertas")),
    n("Enviar o lembrete final aos participantes"),
    P("Kit de produção: prancheta, rádios e baterias, fita crepe, silver tape, tesoura, abraçadeiras, extensões, carregadores, borrifador e primeiros socorros"),
  ]),
  P(sec("8. Montagem", [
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
  ])),
  sec("9. Dia do evento", [
    P("Chegar antes do primeiro fornecedor"),
    n("Briefing rápido com a equipe antes de abrir as portas"),
    P("Vistoria de bombeiros / segurança antes de abrir"),
    P("Credenciamento funcionando (QR code, crachás, filas)"),
    P(n("Controle de público e lotação")),
    "Controlar o cronograma e avisar palestrantes/equipe do tempo",
    "Receber e acompanhar atrações e VIPs",
    P(n("Ponto de atendimento ao participante (dúvidas, achados e perdidos)")),
    P("Monitorar A&B, limpeza, banheiros e segurança"),
    "Fotos, vídeos e cobertura nas redes",
    n("Stories e posts em tempo real (seguir o calendário de posts)"),
    n5("Disparar as peças de CRM do dia na hora combinada (programação, lembretes, sorteio, ganhadores)"),
    n("Captar leads e contatos"),
    P("Caixa e vendas (se houver)"),
    "Plano de contingência para imprevistos (atrasos, falhas, clima)",
    n("Anotar ocorrências e pontos de melhoria durante o evento"),
  ]),
  sec("10. Desmontagem e pós-evento", [
    P("Supervisionar a desmontagem e entregar o local (vistoria e termo de entrega)"),
    P("Devolver equipamentos emprestados (TI, Facilities, locadoras)"),
    "Fechamento financeiro: notas, pagamentos e orçado x realizado",
    n("Agradecimento a participantes, palestrantes, patrocinadores, fornecedores e equipe"),
    n("Enviar fotos, vídeos e materiais aos participantes"),
    n("Post de encerramento nas redes"),
    n("Enviar os leads para o comercial / CRM"),
    "Pesquisa de satisfação em até 48 horas",
    n3("Certificado de participação (se tiver)"),
    n3("Enviar a lista de participantes para a área solicitante"),
    n3("Desdobrar o conteúdo do evento (recortes, TBT, blog, newsletter)"),
    n3("Pedir os números de CRM (entregas, aberturas, cliques), de redes sociais e dos links com UTM para o relatório"),
    "Relatório pós-evento (público, leads, resultados, fotos)",
    n("Comparar resultados com as metas definidas no briefing"),
    n4("Compartilhar os big numbers (principais números) com os envolvidos"),
    n4("Follow-up com os palestrantes e oportunidades para próximas edições"),
    n3("Acompanhar resultados em 30, 60 e 90 dias (vendas, oportunidades geradas)"),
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
    n3("Reunião de pré-briefing (alinhamento macro): Liderança, Eventos, Criação e Branding, Marketing de Produto"),
    "Reunião de briefing com a área solicitante",
    n3("Classificar o porte do evento (P, M ou G) e montar o retroplanning a partir da data do evento"),
    "1ª reunião de kickoff – definições (apresentar números e imagens de referência do último evento)",
    n3("Kickoff com o PPT padrão e todas as áreas impactadas: conteúdo/palestrante, Eventos, Branding, Criação, Educação, MKT de Produto, Serviços Financeiros, Compras/Jurídico/Financeiro, área solicitante, comercial (EC/EV/SDR), Social, PR, CRM, SEO/PLG/Blog, Tech e Ops"),
    n3("Definir no kickoff: objetivo principal, verba, resultado esperado e se tem lançamento de produto"),
    n3("Definir os KPIs do evento"),
    n3("Puxar a agenda comercial paralela com as áreas comerciais impactadas (EC/EV/SDR)"),
    n3("Criar o grupo privado do evento no Slack com as áreas envolvidas (compras e jurídico: centralizar no grupo eventos-compras)"),
    n3("Preencher a planilha de controle de eventos"),
    "2ª reunião de kickoff – alinhamento e status",
    n3("Reuniões de trabalho recorrentes com o PPT padrão"),
    n3("War room, se necessário"),
    "Criar apresentação pré-evento",
    "Reunião de briefing com o time antes do evento",
  ]),
  P(sec("Stand", [
    "Definição do stand",
    "Definir fornecedor do stand (se aplicável)",
    "Definição do maquinário do stand",
    "Solicitar a criação da arte do stand",
    "Enviar arte do stand (portal, fornecedor ou afins)",
    "Recebimento do manual do expositor",
    "Validação do manual do expositor",
    "Receber mapeamento das tomadas",
  ])),
  sec("Orçamentos e compras", [
    n3("Copiar o modelo \"Orçamento (Nome do projeto / Evento)\", renomear com o nome oficial e salvar na pasta do projeto em Eventos 2027"),
    n3("Preencher o cabeçalho da planilha do evento: projeto, modelo do evento, data, local e responsável"),
    "Anexar todos os orçamentos no Drive (orçamento geral e de cada fornecedor)",
    "Atualizar planilha de orçamentos",
    "Enviar histórico de propostas",
    n3("Antes de fechar com o fornecedor: conferir centro de custo, % de utilização, linha orçamentária e saldo do mês"),
    n3("Saldo zerado ou insuficiente: pedir aprovação de remanejamento à liderança (financeiro ou gestão de Eventos) antes de lançar"),
    "Abertura de pipes: internet, brinde, seguro, taxas, serviços, staff e outros",
    P(n8("Compra / reserva de passagens e hospedagem da equipe (quando aplicável)")),
    n3("Lançar cada contratação na aba Lançamentos no momento da aprovação (nunca no fim do mês): área, responsável, centro de custo, linha orçamentária, mês de pagamento, descrição, projeto, quantidade, valor unitário, razão social, nº Pipefy e observações"),
    n3("Na planilha do evento, item a item: descrição, responsável, fornecedor, observação, quantidade e diárias, Pipefy marcado, nº Pipefy, centro de custo, linha orçamentária e status"),
    n3("Não mexer nas fórmulas (Valor Total, linha TOTAL e abas de orçamento mensal) nem na linha 4 de exemplo"),
    n3("Acompanhar a linha TOTAL a cada inclusão para o projeto não passar do orçamento aprovado"),
    "Validar / solicitar cadastro de fornecedores (se aplicável)",
    "Acordar com os fornecedores as entregas (dia e horário)",
    n3("Compras com entrega na CLI: avisar Compras no Pipefy, informar se o material vai para estoque ou para um evento e garantir o agendamento do fornecedor com a CLI"),
  ]),
  sec("Brindes e materiais", [
    n3("Definir o que tem que ter no evento (ativação, promotora, cenografia, lojinha, brindes P/M/G, sacolas, folheteria, tela de demonstração, café/frigobar Omie, alimentação, credenciamento, DJ ou música, audiovisual, backdrop, painel de fotos, fotógrafo)"),
    "Solicitar orçamento de brindes",
    "Definição de brindes",
    n3("Pedir os brindes no prazo de produção: papelaria 5–10 dias úteis; personalizados e eletrônicos de linha 10–15; vestuário 15–20; kits 15–25 (+3 a 5 de montagem); sob medida 25–35"),
    n3("Brindes para eventos de Contabilidade + Omie: pedir com 30 dias de antecedência, com aprovação da gestão, à liderança de Eventos (com justificativa e dados do lead)"),
    n3("Consultar o saldo do estoque interno da Omie antes de confirmar qualquer material"),
    "Alinhar local para armazenamento dos brindes",
    "Recebimento de brindes",
    "Verificar folders / flyers disponíveis",
    "Coletor de contatos (se aplicável)",
    "Solicitar tablet (se aplicável)",
    "Ajustar a LP do evento",
    "Atualizar PPT \"vídeo de transição das telas\"",
    n3("Incluir a marca AWS (parceira Omie) onde for necessário"),
    n3("Certificado de participação (se tiver)"),
  ]),
  nsec3("Comunicação (régua Omie)", [
    n8("Criar o eKyte para a solicitação das peças (briefing, lista de peças, formatos e prazos)"),
    "Solicitar o KV e apresentar o KV final (Eventos e Branding)",
    "CRM conforme o porte: G – save the date, convite oficial, contagem regressiva, cupom e spoiler das novidades, vídeos; M e P – convite oficial e \"é amanhã!\"",
    "Peças de WhatsApp e CRM: save the date, convite oficial, faltam xx dias, faltam 2 semanas, 1 semana, 3 dias, é amanhã e é hoje",
    "Disparo de WhatsApp para contatos estratégicos e RSVP (quando necessário)",
    "Card de WhatsApp para o comercial com a copy da estratégia de CRM",
    "Social: seguir a estratégia de CRM com vídeos humanizados e prova social (P: divulgação mais espaçada)",
    "Newsletter, site de eventos e blog Omie conforme o porte (G: tema destaque do mês; M e P: calendário de eventos)",
    "Pop-up ou comunicação no produto (ERP, G-Click, OneFlow), se aplicável",
    "Arte com desconto ou ingresso cortesia, se houver",
    "Header do Sympla, RSVP e BG do evento",
    "Peças offline: banner e folheteria",
    "Alinhar antes o que será gravado na cobertura do evento",
    "Durante (G): cobertura e mensagens sincronizadas com a agenda do evento",
    n5("Peças de CRM / WhatsApp para os dias do evento: programação de cada dia (palestras, lounge, ativações) e lembretes das atividades"),
    n5("Comunicar o sorteio (como participar, horário, local e regulamento) e depois os ganhadores"),
    n5("Comunicar o que tem no stand / evento que vale a visita (novidades, cupom, ativações, brindes)"),
    n5("Peças do dia aprovadas e agendadas antes; combinar quem dispara no dia"),
    n6("Template de PPT Omie para os palestrantes e revisão dos PPTs recebidos antes do evento"),
    n6("Slides de abertura, intervalo e encerramento e tarjas com nome dos palestrantes"),
    P(n6("Backdrop / painel de fotos, crachás, placas e telas do stand com o KV do evento")),
    P(n7("Ficha de palco dos palestrantes (ordem, horário, microfone, PPT ou vídeo, entradas e saídas)")),
    P(n7("Testeira do estande e pórtico / fachada com o KV, com a grafia conferida")),
  ]),
  P(nsec3("Logística (CLI)", [
    "Identificar o prazo mínimo (SLA): 25 dias para evento do calendário oficial, 20 dias se tiver manuseio ou montagem de kits, 15 dias para volumes prontos",
    "Formalizar a solicitação por e-mail à CLI com @eventos e @compras em cópia",
    "Informar os materiais (com SKU, se já estiverem na CLI), quantidades, total de volumes, peso, dimensões e se precisa de manuseio",
    "Informar endereço completo com CEP, CNPJ ou CPF para a nota fiscal de remessa, responsável pelo recebimento (nome e telefone), janela de entrega e regras de acesso (docas, elevadores, horários)",
    "Confirmar a programação de entrega com a CLI de 48 a 24 horas antes e acompanhar o recebimento",
    "Envio por Lalamove ou app: avisar a recepção da Omie (data e horário), deixar tudo separado e identificado e acompanhar até a entrega",
    "Retirada presencial: separar, identificar com nome completo e área e avisar a recepção",
    "Programar a logística reversa (data, horário, endereço, responsável e lista do que volta)",
  ])),
  sec("Equipe e SDRs", [
    "Receber lista de SDRs participantes",
    "Incluir SDRs na plataforma",
    "Montar cronograma colaboradores x dias de evento",
    "Travar a agenda do time",
    n3("Reunião de treinamento comercial com o time que vai atender (conteúdos e foco em produto), com o PPT padrão"),
    n3("Grupo temporário de WhatsApp do evento (de 1 semana antes até o pós), com Compras e Jurídico se precisar"),
  ]),
  P(sec("Evento", [
    n3("Eventos no 5º andar: lista com CPF dos convidados, TI (projetor e microfone), coffee, brindes, folheteria e organização do espaço"),
    "Levar borrifador",
    "Acompanhar montagem e acesso aos estandes",
    "1º dia de evento",
    "2º dia de evento",
    "Desmontagem",
  ])),
  sec("Pós-evento", [
    n3("E-mail de agradecimento com pesquisa NPS (quem responde recebe as apresentações) por CRM, WhatsApp ou chatbot"),
    n3("E-mail para palestrantes e para parceiros patrocinadores"),
    n3("Enviar a lista de participantes para a área solicitante"),
    n3("Conteúdo pós: TBT e recortes exclusivos em social, newsletter, blog e site de eventos (Conecta)"),
    n3("Cadência comercial pós-evento"),
    "Relatório pós-evento",
    n3("Report completo com números de CRM e de redes sociais"),
    n3("Fechamento no Slack com big numbers e dados padronizados"),
    n3("Acompanhar resultados em 30, 60 e 90 dias"),
    "Atualização de orçado x realizado",
    n3("Conferência: todos os itens com Pipefy marcado, nº preenchido, status concluído e lançados na aba Lançamentos"),
    n3("Prestação de contas final com o financeiro: valor total realizado, arquivo salvo na pasta do projeto e orçamento encerrado"),
    n3("Formulário de feedback dos fornecedores para Compras e Jurídico"),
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

const OMIE_OLD_DESCRIPTION = "Participação da empresa em feiras: stand, brindes, SDRs e pipes.";
const OMIE_DESCRIPTION = "Participação da empresa em feiras: stand, brindes, SDRs e pipes. Também: reuniões, orçamento, comunicação e logística (CLI).";

const WEBCAFE = [
  sec("Definição do evento", [
    "Alinhar com Marketing de Produto para relacionar os produtos ao tema",
    "Entender as dores do público ao definir o tema",
    "Definir o tema",
    "Aprovação do tema (gestão de Eventos e Educação)",
    "Definir data, hora e palestrante",
    "Preencher a planilha de controle de eventos",
    "Alinhar com o palestrante: foto, mini bio, PPT, prazos e materiais de divulgação",
  ]),
  sec("Criação e configurações", [
    "Criar / editar a capa do evento",
    "Criar a sala do Zoom",
    "Criar o evento no Sympla",
    "Criar o convite na agenda (Google)",
    "Gerar link tagueado (Bitly e UTM)",
    "Criar grupo no WhatsApp ou Slack para centralizar as informações",
    "Criar o quadro \"Você sabia?\" com o time de Marketing (se necessário)",
    "Roteiro para o vídeo do palestrante (se necessário)",
    "Roteiro do host com os CTAs estratégicos",
    "Enviar o cronograma do dia no grupo, junto com o BG",
  ]),
  sec("Materiais e PPT", [
    "Editar / solicitar peças: stories, WhatsApp, e-mail e Sistema Omie (ERP, G-Click, OneFlow, Omie Cash e Decola CNPJ)",
    "Pedir / reforçar o PPT do palestrante e o vídeo de divulgação (com o roteiro)",
    "Enviar o PPT do palestrante para revisão (time de Criação)",
    "Revisão de conteúdo aprovada pelo palestrante",
    "Salvar o PPT final aprovado + backup na pasta do palestrante no Drive",
    "Subir os materiais do WebCafé na pasta compartilhada do Drive",
  ]),
  sec("Divulgação", [
    "Abrir chamado de CRM (convite oficial, é amanhã e agradecimento) e avaliar disparos de reforço conforme as inscrições",
    "Enviar as peças e o link para o time de Social e pedir a programação das publicações",
    "Disparar a copy de divulgação no grupo dos ECs",
    "Disparar a copy de divulgação no grupo dos Conectas",
    "Acionar o responsável pelo grupo Slack Divulgação Grupos Educação",
    "Collab com Omie Contadores – alinhar com o responsável os melhores dias e horários",
    "Extra: grupo VocêPode (acionar o responsável pelo grupo)",
    "Newsletter: calendário trimestral e convite do mês (time de Branding)",
    "Blog: alinhar matéria vinculada ao site de eventos (responsável pelo blog)",
    "Pop-up ou comunicação no produto, se aplicável",
  ]),
  sec("Acompanhamento pré-evento", [
    "Começar a cadência de divulgação 20 dias antes",
    "Reforços de divulgação conforme a necessidade",
    "Confirmação final com o palestrante e envio do cronograma",
    "Monitorar o número de inscritos",
    "Mandar o número de inscritos no grupo dos ECs (1x por semana) e no comunicados-ecs do Slack (2x por semana)",
    "Garantir que todos os inscritos tenham acesso",
  ]),
  sec("Dia do evento", [
    "Disparar o lembrete aos inscritos com o link de acesso (Sympla) – 30 minutos antes",
    "Entrar na sala 15 a 20 minutos antes",
    "Checar o PPT de backup",
    "Testes no Zoom (música, PPT de backup, enquete)",
    "Confirmar com o palestrante que está tudo certo antes de abrir a sala",
    "Definir quem faz a introdução / host (Eventos ou Marketing de Produto)",
    "Ativar a enquete do Zoom",
    "Definir a moderação do chat / Q&A",
    "Confirmar que a gravação começou antes de abrir para o público",
    "Plano de contingência técnica",
    "Fazer o check-in",
  ]),
  sec("Pós-evento", [
    "Disponibilizar a gravação no YouTube (definir capa e corte)",
    "Compartilhar os materiais usados no Canva",
    "E-mail de agradecimento via CRM com os 3 CTAs (opcional)",
    "Pesquisa NPS e certificado de participação",
    "Coletar feedbacks",
    "Follow-up com o palestrante e oportunidades para próximas edições",
    "Analisar resultados: inscritos, presentes, participantes por canal de divulgação e perfil do público",
    "Acompanhamento em 90 dias no Databricks e atualizar a planilha Report_EVENTOS-Omie",
  ]),
  sec("Relatórios e registro", [
    "Pedir o relatório de métricas ao CRM (entregas, aberturas, cliques)",
    "Pedir o relatório de Social Media (time de Social)",
    "Analisar o resultado do link tagueado / UTM",
    "Analisar o desempenho no YouTube (validar o período com a gestão de Eventos)",
    "Registrar os resultados na planilha de controle do evento",
    "Retrospectiva rápida: o que funcionou e o que ajustar",
    "Documentar cases e aprendizados para reaproveitar em divulgações futuras",
  ]),
];

const TEMPLATES = [
  { id: "geral", name: "Checklist geral de eventos", group: "geral", description: "Serve para qualquer evento, em qualquer lugar.", sections: GERAL },
  { id: "almier", name: "Omie", group: "especifico", description: OMIE_DESCRIPTION, sections: ALMIER },
  { id: "omie-webcafe", name: "Omie – WebCafé", group: "especifico", description: "Evento online da Omie: tema, Zoom e Sympla, divulgação, dia do evento e relatórios.", sections: WEBCAFE, since: 3, formats: "online" },
  { id: "show", name: "Produção de show", group: "especifico", description: "Artistas, riders, palco, bilheteria e bar.", sections: SHOW, formats: "presencial" },
  { id: "feira", name: "Organização de feira (pavilhão)", group: "especifico", description: "Quando a organização da feira é sua: planta, expositores e montadoras.", sections: FEIRA, formats: "presencial" },
  { id: "ingresso", name: "Evento com ingresso e patrocínio", group: "especifico", description: "Vendas, patrocinadores, marketing e comunicação ao vivo.", sections: INGRESSO, formats: "presencial" },
];

// Ids estáveis: originais por posição entre os originais; novos (v2) por ordem de declaração.
function buildSections(tid, sections) {
  let si = 0;
  const ns = {}, ni = {};
  const next = (bag, v) => { bag[v] = (bag[v] || 0) + 1; return bag[v] - 1; };
  return sections.map((sct) => {
    const id = sct.isNew ? `${tid}-v${sct.v}s-${next(ns, sct.v)}` : `${tid}-s${si}`;
    const sIdx = sct.isNew ? null : si++;
    let ii = 0;
    const items = sct.items.map((it) => {
      const item = typeof it === "string" || it.orig
        ? { id: `${tid}-${sIdx}-${ii++}`, text: typeof it === "string" ? it : it.text, done: false }
        : { id: `${tid}-v${it.v}-${next(ni, it.v)}`, text: it.text, done: false };
      if (it.only) FORMAT_INDEX[item.id] = it.only;
      return item;
    });
    if (sct.only) FORMAT_INDEX[id] = sct.only;
    return { id, title: sct.title, items };
  });
}

const FORMAT_INDEX = {};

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
  opp("op-usp", "plano-concurso", "Concurso", "USP (Fuvest) – nível médio", "USP", "2027-01-07", "https://www.gazetasp.com.br/brasil/concursos-em-sao-paulo-reunem-milhares-de-vagas-e-salarios-de-ate-r-12-mil-com-inscricoes-abertas-em-dezembro-e-oportunidades-para-2027/", ""),
  opp("op-ses", "plano-concurso", "Concurso", "Secretaria da Saúde SP – 532 vagas (autorizado)", "Governo de SP", "", "https://www.estrategiaconcursos.com.br/blog/concursos-sp/", "Aguardando edital; vários níveis, inclusive superior."),
  opp("op-vagas-eventos", "plano-shows", "Vaga", "Buscar: produtor(a) de eventos em São Paulo", "Indeed", "", "https://br.indeed.com/produtor-de-eventos-vagas-jobs?l=S%C3%A3o+Paulo%2C+SP", "Busca salva: abra para ver as vagas mais recentes (corporativo, shows, ativações)."),
  opp("op-vagas-eventos-2", "plano-shows", "Vaga", "Buscar: vagas de eventos em São Paulo", "Vagas.com", "", "https://www.vagas.com.br/vagas-de-eventos-em-sao-paulo", "Busca salva."),
  opp("op-vagas-moda", "plano-shows", "Vaga", "Buscar: produtor(a) de moda / desfiles em São Paulo", "Vagas.com", "", "https://www.vagas.com.br/vagas-de-produtor-de-moda-em-sao-paulo", "Busca salva. Dica: olhar também o site da SPFW e agências de produção de desfiles."),
  opp("op-vagas-crm", "plano-crm", "Vaga", "Buscar: analista de CRM em São Paulo", "Vagas.com", "", "https://www.vagas.com.br/vagas-de-analista-de-crm-em-sao-paulo", "Busca salva. Os requisitos que mais aparecem: Salesforce Marketing Cloud e SQL."),
];

// Sugestões antigas retiradas: fora de São Paulo capital ou de docência/ensino.
const REMOVED_OPPORTUNITY_IDS = new Set(["op-jandira", "op-gcm-campinas", "op-osasco", "op-campinas", "op-paula-souza"]);


// Caderno "Comunicação de eventos": o que você sabe sobre comunicação de eventos, em tópicos editáveis.
const DEFAULT_COMMS_GUIDE = [
  { id: "com-antes", title: "Antes: divulgação e régua", notes: [
    "Definir mensagem principal, tom de voz e hashtag do evento",
    "Régua de contagem regressiva: save the date, convite oficial, faltam 2 semanas, 1 semana, 3 dias, é amanhã, é hoje",
    "Régua conforme o porte: G – save the date, convite, contagem regressiva, cupom, spoiler das novidades e vídeos; M e P – convite oficial e \"é amanhã!\"",
    "Peças de WhatsApp e CRM seguindo a mesma régua; card com a copy para o time comercial divulgar",
    "Acionar parceiros, grupos e collabs; incluir as marcas de parceiros nas peças (conferir as regras de uso)",
    "Links com UTM para saber de onde vêm os inscritos",
    "Página de informações / FAQ e e-mails automáticos (confirmação, lembretes, instruções de chegada)",
    "Sorteios e promoções: validar o regulamento com o jurídico antes de divulgar",
    "Adesão baixa: fazer reforço de divulgação",
  ] },
  { id: "com-durante", title: "Durante o evento", notes: [
    "Comunicação não é só chamar a pessoa para o evento: listar tudo o que precisa ser comunicado lá dentro (programação, sorteios, ativações, horários, brindes, novidades, mudanças)",
    "Peças de CRM para disparar no dia: boas-vindas, programação do dia, lembretes das atividades e encerramento",
    "Evento de mais de um dia: uma peça de programação por dia (palestras, lounge, ativações), disparada na véspera ou na manhã",
    "Programação do lounge e dos espaços paralelos comunicada para quem está no evento",
    "Sorteio: avisar que vai ter, como participar, horário, local e regulamento; depois anunciar os ganhadores e como retirar o prêmio",
    "Definir canal e horário de cada peça (e-mail, WhatsApp, push/SMS, app do evento, telas, sinalização)",
    "Segmentar: quem está no evento, inscritos que não chegaram, quem passou pelo stand",
    "Textos prontos para imprevistos (atraso, troca de sala, atividade cancelada)",
    "Peças do dia aprovadas e agendadas antes; combinar quem dispara e quem aprova no dia",
    "Social faz a cobertura na hora; CRM faz os avisos. Alinhar para não repetir mensagens",
  ] },
  { id: "com-visual", title: "Comunicação visual (o que o participante vê)", notes: [
    "Comunicação é tudo o que o participante vê no evento, não só o que a gente dispara",
    "Mapear a jornada do participante (da inscrição à saída) e a peça de cada ponto de contato",
    "Tudo com a mesma identidade: KV, cores, fontes, logos e hashtag",
    "Template de PPT do evento para os palestrantes, com prazo de devolução; revisar e padronizar os PPTs recebidos",
    "Slides de abertura, intervalo, patrocinadores, QR code da pesquisa e encerramento; tarjas com nome e cargo dos palestrantes",
    "Backdrop / painel de fotos, telão ou LED, crachás por tipo de acesso, placas com a programação de cada espaço",
    "Roll-ups, totens, peças de mesa e balcão (cardápio, Wi-Fi, QR codes), identificação do staff, brindes e sacolas",
    "Online: fundo virtual, tela de espera e banner da plataforma",
    "Planilha de peças: formato, medida, sangria, prazo, fornecedor, quem aprova e status",
    "Conferir no local, antes de abrir, cada peça instalada (posição, leitura de longe, luz, erros)",
  ] },
  { id: "com-local", title: "Peças e estruturas do local", notes: [
    "Ficha de palco de cada palestrante / atração: ordem e horário de entrada, microfone, PPT ou vídeo, posição, entradas e saídas",
    "Pórtico de entrada / fachada com a marca do evento",
    "Totens e placas direcionais (entrada, credenciamento, salas, banheiros, alimentação, saídas)",
    "Balcão de credenciamento: arte, divisão das filas e materiais",
    "Cenografia de palco: projeto aprovado, medidas do LED / telão e aplicação da marca",
    "Banners: quantidade, medidas e lugar de cada um",
    "Adesivos de piso e parede (caminhos, filas, área de fotos)",
    "Testeira dos estandes com o nome do expositor padronizado e a grafia conferida",
    "Pulseira de acesso por tipo de público: cor e quantidade",
    "Certificado de participação: arte, texto, carga horária, quem recebe e como envia",
  ] },
  { id: "com-depois", title: "Depois do evento", notes: [
    "Agradecimento com pesquisa NPS (quem responde recebe as apresentações) por CRM, WhatsApp ou chatbot",
    "Enviar fotos, vídeos e materiais; post de encerramento nas redes",
    "Desdobrar o conteúdo (recortes, TBT, blog, newsletter)",
    "Pedir os números de CRM (entregas, aberturas, cliques), redes sociais e links com UTM para o relatório",
    "Compartilhar os big numbers com os envolvidos",
  ] },
  { id: "com-licoes", title: "Minhas lições aprendidas", notes: [] },
];
export function defaultCommsGuide() { return DEFAULT_COMMS_GUIDE.map((t) => ({ ...t, notes: [...t.notes] })); }
function normalizeCommsGuide(raw) {
  if (!Array.isArray(raw)) return defaultCommsGuide();
  return raw.filter((t) => t && typeof t === "object").map((t) => ({ id: String(t.id || ""), title: String(t.title || ""), notes: arr(t.notes).filter((x) => typeof x === "string") }));
}

// Link "Segundo Cérebro", que fica logo abaixo do botão do Drive no topo da Carreira.
const DEFAULT_BRAIN_LINK = "https://claude.ai/artifact/SZ9A7Pip7bjgPMo5ff7k7w";
// Lista de links que existiu por pouco tempo na aba Comunicação: só é guardada se tiver links além do padrão.
function keptCommsLinks(raw) {
  const extra = arr(raw).filter((l) => l && typeof l.url === "string" && l.url.trim() && l.url.trim() !== DEFAULT_BRAIN_LINK);
  return extra.length ? { commsLinks: extra } : {};
}

export function defaultCareerHub() {
  return { plans: DEFAULT_PLANS.map((p) => ({ ...p })), opportunities: DEFAULT_OPPORTUNITIES.map((o) => ({ ...o })), checklists: defaultChecklists(), commsGuide: defaultCommsGuide(), commsPlans: [], brainLink: DEFAULT_BRAIN_LINK, driveLink: "", templatesVersion: TEMPLATES_VERSION };
}

const OLD_OMIE_NAMES = ["Almier – feira como expositora", "Omier – feira como expositora"];
const arr = (v) => (Array.isArray(v) ? v : []);
// Encaixa seções e itens novos (v2) do modelo num checklist salvo antes da ampliação,
// cada um logo depois do vizinho anterior que já existe. Nada salvo é alterado ou removido.
function mergeNewTemplateItems(saved, template, fromVersion) {
  const isNewId = (id) => { const m = /-v(\d+)s?-/.exec(id); return !!m && Number(m[1]) > fromVersion; };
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

export const TEMPLATES_VERSION = 8;

export function normalizeCareerHub(raw) {
  if (!raw || typeof raw !== "object") return defaultCareerHub();
  let checklists = arr(raw.checklists).map((c) => ({ ...c, name: OLD_OMIE_NAMES.includes(c.name) ? "Omie" : c.name, sections: arr(c.sections).map((s) => ({ ...s, items: arr(s.items) })) }));
  const fromVersion = Number(raw.templatesVersion) || 1;
  if (fromVersion < TEMPLATES_VERSION) {
    const templates = defaultChecklists();
    checklists = checklists.map((c) => {
      const t = templates.find((x) => x.id === c.id);
      if (!t) return c;
      const merged = mergeNewTemplateItems(c, t, fromVersion);
      return c.description === OMIE_OLD_DESCRIPTION && t.id === "almier" ? { ...merged, description: t.description } : merged;
    });
    // Checklists inteiros que surgiram depois da versão salva entram logo após o vizinho anterior.
    templates.forEach((t, ti) => {
      if (!(TEMPLATES[ti].since > fromVersion) || checklists.some((c) => c.id === t.id)) return;
      const prev = templates.slice(0, ti).reverse().map((x) => checklists.findIndex((c) => c.id === x.id)).find((i) => i >= 0);
      checklists.splice(prev === undefined ? checklists.length : prev + 1, 0, t);
    });
  }
  return {
    plans: arr(raw.plans), opportunities: arr(raw.opportunities).filter((o) => !REMOVED_OPPORTUNITY_IDS.has(o?.id)), checklists,
    commsGuide: normalizeCommsGuide(raw.commsGuide),
    commsPlans: normalizeCommsPlans(raw.commsPlans),
    ...keptCommsLinks(raw.commsLinks),
    brainLink: typeof raw.brainLink === "string" ? raw.brainLink : DEFAULT_BRAIN_LINK,
    driveLink: typeof raw.driveLink === "string" ? raw.driveLink : "",
    templatesVersion: TEMPLATES_VERSION,
  };
}

// Filtro por formato. "todos" mostra tudo; "hibrido" também (evento híbrido tem parte presencial e parte online).
export const EVENT_FORMATS = [["todos", "Todos"], ["presencial", "Presencial"], ["online", "Online"], ["hibrido", "Híbrido"]];
defaultChecklists(); // preenche FORMAT_INDEX
const fitsFormat = (only, format) => !only || only === "todos" || format === "todos" || format === "hibrido" || only === format;
export function checklistMatchesFormat(checklist, format) {
  const t = TEMPLATES.find((x) => x.id === checklist.id);
  return fitsFormat(t?.formats, format);
}
export function filterChecklistByFormat(checklist, format) {
  if (format === "todos" || format === "hibrido") return checklist;
  const sections = checklist.sections
    .map((s) => ({ ...s, items: s.items.filter((i) => fitsFormat(FORMAT_INDEX[i.id] ?? FORMAT_INDEX[s.id], format)) }))
    // some a seção que ficou vazia pelo filtro; seção que já era vazia continua se for do formato
    .filter((s, idx) => s.items.length > 0 || (checklist.sections[idx].items.length === 0 && fitsFormat(FORMAT_INDEX[s.id], format)));
  return { ...checklist, sections };
}

// Dados para a planilha: uma aba por checklist (respeitando o filtro de formato).
const FORMAT_LABEL = { presencial: "Presencial", online: "Online" };
export function checklistsForExport(checklists, format) {
  const used = new Set(["resumo"]);
  return checklists.filter((c) => checklistMatchesFormat(c, format)).map((c) => {
    const view = filterChecklistByFormat(c, format);
    let n = 0;
    const rows = view.sections.flatMap((s) => s.items.map((i) => ({
      n: ++n, phase: s.title, text: i.text, status: i.done ? "Feito" : "Pendente",
      format: FORMAT_LABEL[FORMAT_INDEX[i.id] ?? FORMAT_INDEX[s.id]] || "Todos",
    })));
    const clean = (c.name || "Checklist").replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim() || "Checklist";
    // aba do Excel tem no máximo 31 caracteres: corta numa palavra inteira e põe reticências
    const base = clean.length <= 31 ? clean : `${clean.slice(0, 30).replace(/\s+\S*$/, "")}…`;
    let sheetName = base, k = 2;
    while (used.has(sheetName.toLowerCase())) { const suf = ` (${k++})`; sheetName = base.slice(0, 31 - suf.length) + suf; }
    used.add(sheetName.toLowerCase());
    return { id: c.id, name: c.name, description: c.description || "", sheetName, rows };
  });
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
