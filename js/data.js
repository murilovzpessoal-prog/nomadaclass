/* =========================================================
   CONTEÚDO DA ÁREA DE MEMBROS
   Edite este arquivo para trocar nomes, aulas, vídeos e materiais.
   ========================================================= */

const BRAND = {
  name: "Nomad Class",                 // nome do treinamento
  signature: "por Murilo & Ingrid",     // assinatura
  support: "suporte@nomadclass.com.br",
  telegram: "https://t.me/+nomadclass", // cole aqui o link de convite oficial do grupo no Telegram
};

/* Fotos: coloque os arquivos em assets/murilo.jpg e assets/ingrid.jpg.
   Enquanto não existirem, é exibido o monograma. */
const MENTORS = {
  murilo: { name: "Murilo Vaz", short: "Murilo", role: "Cofundador · Operação e escala", initials: "MV", photo: "assets/murilo.jpg",
    bio: "Estruturou operações de TikTok Shop em mercados internacionais e cuida da parte de contas, logística e escala." },
  ingrid: { name: "Ingrid", short: "Ingrid", role: "Cofundadora · Conteúdo e lives", initials: "IN", photo: "assets/ingrid.jpg",
    bio: "Responsável pela estratégia de conteúdo, criadores afiliados e lives de venda que convertem fora do Brasil." },
};

/* Para vincular um vídeo, preencha `video` com o link de embed
   (YouTube, Vimeo, Panda Video etc.). Ex.: "https://player.vimeo.com/video/123456" */
const L = (title, duration, extra = {}) => ({ title, duration, type: "video", video: "", ...extra });
const F = (title, format) => ({ title, duration: format, type: "file" });

const MODULES = [
  {
    id: "ucrania", num: "01", title: "Criando conta na Ucrânia",
    subtitle: "Configuração inicial e abertura da conta com segurança.",
    mentor: "murilo",
    about: "Passo a passo completo para criar e validar sua conta na Ucrânia sem erros de região, evitando bloqueios logo nos primeiros dias.",
    lessons: [
      L("Sejam bem-vindos", "06:15", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/12/18/56e2cf5e-873f-4f2a-b2e0-9d6c29f4e746/56e2cf5e-873f-4f2a-b2e0-9d6c29f4e746-1080p.m3u8" }),
      L("O que você vai aprender", "09:40", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/12/18/a88cec31-b1b1-455d-974e-25d87e94ca37/a88cec31-b1b1-455d-974e-25d87e94ca37-720p.m3u8" }),
      L("Criando conta no TikTok", "16:45", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/12/18/2b3dc14b-dd3e-4737-b352-368207e39bfa/2b3dc14b-dd3e-4737-b352-368207e39bfa-1080p.m3u8" }),
    ],
  },
  {
    id: "vpn", num: "02", title: "VPN",
    subtitle: "IP limpo, estabilidade e proteção da operação.",
    mentor: "murilo",
    about: "Como escolher, configurar e manter a VPN correta para operar no mercado desejado sem quedas de alcance ou alertas de segurança.",
    lessons: [
      L("VPN pra que serve", "11:30", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/12/1b960e95-4daa-4c41-828b-43861b4c1ce7/1b960e95-4daa-4c41-828b-43861b4c1ce7-720p.m3u8" }),
      L("VPN", "14:50", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/12/84a17743-df55-4314-9132-2cad5e5f6d17/84a17743-df55-4314-9132-2cad5e5f6d17-1080p.m3u8" }),
    ],
    resources: [
      { title: "TunnelBear (VPN Gratuita)", tag: "VPN Gratuita", url: "https://www.tunnelbear.com/" },
      { title: "SuperVPN Free — Google Play", tag: "VPN Gratuita", url: "https://play.google.com/store/apps/details?id=com.jrzheng.supervpnfree&hl=pt_BR" },
      { title: "LetsVPN", tag: "VPN Paga", url: "https://letsvpn.world/" },
      { title: "NordVPN (Oferta Brasil)", tag: "VPN Paga", url: "https://nordvpn.com/pt-br/offer/brazil-deal/?vpn=brand&nc=20747842971&ns=google&nm=cpc&nt=nordvpn&na=188657546610&gad_source=1&gad_campaignid=20747842971&gbraid=0AAAAADwsNkT7hmup-eDS6Hbgw8hzRssgf&gclid=Cj0KCQiA0JPZBhDlARIsABD51_Et9C99qHgf_Z6tOynnuWwDPczPknWWQ9oy-5jeRcv5jGbNV8trEKEaAuyiEALw_wcB" },
      { title: "Avast SecureLine VPN", tag: "VPN Paga", url: "https://www.avast.com/pt-br/lp-ppc-premium-vpn-buy?tab=1&g_acctid=207-289-4749&g_adgroupid=70928077809&g_adid=385492410181&g_adtype=search&g_campaign=pt-br_scl_sch_brn_exc_adw_dtp&g_campaignid=1742135197&g_keyword=avast%20vpn&g_keywordid=kwd-22202354957&g_network=g&om_sem_cid=hho_sem_sy:~pt-br_scl_sch_brn_exc_adw_dtp~&ppc=a&ppc_code=012&utm_campaign=pt-br_scl_sch_brn_exc_adw_dtp&utm_medium=cpc&utm_source=google&gclsrc=aw.ds&gad_source=1&gad_campaignid=1742135197&gbraid=0AAAAAC0STgQE7UkBzkL-Kv2XFzk0Eo-I8&gclid=Cj0KCQiA0JPZBhDlARIsABD51_HY5dPBiZc4GXN_eCWPOXHa5wekuS_kfoM8QROEbfvyQbJThy9hysEaAiTDEALw_wcB&z_aff=true#mac" },
    ],
  },
  {
    id: "crescimento", num: "03", title: "Crescimento de conta",
    subtitle: "Aquecimento, retenção e destravamento de visualizações.",
    mentor: "ingrid",
    about: "Método prático para aquecer o perfil, ganhar autoridade no algoritmo e atingir os primeiros requisitos de monetização e loja.",
    lessons: [
      L("Crescimento de conta explicação", "15:10", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/13/77557291-8e26-4a1c-a854-f2a776a0d0b0/77557291-8e26-4a1c-a854-f2a776a0d0b0-720p.m3u8" }),
      L("Vídeos ASMR para crescer conta", "13:40", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/12/18/d1017f82-068f-494f-b575-d614f9c46c8b/d1017f82-068f-494f-b575-d614f9c46c8b-1080p.m3u8" }),
    ],
  },
  {
    id: "espionagem", num: "04", title: "Ferramenta de espionagem",
    subtitle: "Rastreamento de produtos, vídeos e lojas em alta.",
    mentor: "murilo",
    about: "Como usar ferramentas de espionagem para descobrir o que já está faturando alto lá fora antes de produzir seu primeiro vídeo.",
    lessons: [
      L("Ferramentas", "19:10", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/12/88f29206-f84c-47e5-bf04-a8b7bce237e1/88f29206-f84c-47e5-bf04-a8b7bce237e1-720p.m3u8" }),
      L("Ferramenta de vídeos virais", "16:35", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/12/18/87d9f3d4-1e70-44fd-a303-1540224812f0/87d9f3d4-1e70-44fd-a303-1540224812f0-1080p.m3u8" }),
      L("Como encontrar vídeos de vendas", "14:20", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/12/18/32092c57-57c1-4372-b439-f16890cfe0e1/32092c57-57c1-4372-b439-f16890cfe0e1-1080p.m3u8" }),
    ],
    resources: [
      { title: "The Daily Virals", tag: "Ferramenta", url: "https://www.thedailyvirals.com/" },
    ],
  },
  {
    id: "vendas-ia", num: "05", title: "Vendas com IA",
    subtitle: "Automação de ganchos, roteiros e escala sem aparecer.",
    mentor: "ingrid",
    about: "Use inteligência artificial para estruturar ofertas, roteiros em outros idiomas e multiplicar sua produção diária com consistência.",
    lessons: [
      L("Formatos de vídeos que dá pra fazer com IA", "17:05", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/22/5cd1bb6b-27d5-44d0-ad9b-6d4a1a9f8a11/5cd1bb6b-27d5-44d0-ad9b-6d4a1a9f8a11-1080p.m3u8" }),
    ],
    resources: [
      { title: "Vídeo 1 — Exemplo (@plushies_co)", tag: "TikTok", url: "https://www.tiktok.com/@plushies_co/video/7695659205428022550?_r=1&_t=ZN-9AkVJ9u0R4I" },
      { title: "Vídeo 2 — Exemplo", tag: "TikTok", url: "https://vm.tiktok.com/ZN8AXoJbX/" },
      { title: "Vídeo 3 — Exemplo (@dennsgallery)", tag: "TikTok", url: "https://www.tiktok.com/@dennsgallery/video/7621319427832728854?_r=1&_t=ZN-9AkVON60ed4" },
      { title: "Vídeo 4 — Exemplo (@suzyelliott4)", tag: "TikTok", url: "https://www.tiktok.com/@suzyelliott4/video/7665722003852332310?_r=1&_t=ZN-9AkVWmUJdmI" },
      { title: "Vídeo 5 — Exemplo (@boffybargains)", tag: "TikTok", url: "https://www.tiktok.com/@boffybargains/video/7673438933593771286?_r=1&_t=ZN-9AkVaI7FCdy" },
      { title: "Submagic — Gerador de Transcrição TikTok", tag: "Ferramenta", url: "https://www.submagic.co/pt-br/tools/tiktok-transcript-generator" },
    ],
  },
  {
    id: "videos-venda", num: "06", title: "Criando vídeos de venda",
    subtitle: "Estrutura de gancho, demonstração e CTA que converte.",
    mentor: "ingrid",
    about: "A anatomia exata de um vídeo curto vendedor no TikTok Shop — dos primeiros 3 segundos até a chamada para o carrinho laranja.",
    lessons: [
      L("Como criar vídeos que vendem na prática parte 1", "18:15", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/13/75785a52-3830-42e9-a472-9156ed72af0d/75785a52-3830-42e9-a472-9156ed72af0d-720p.m3u8" }),
      L("Como criar vídeos que vendem na prática parte 2", "16:40", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/14/888fb28d-d83d-478c-99ce-849532f43d50/888fb28d-d83d-478c-99ce-849532f43d50-1080p.m3u8" }),
    ],
    resources: [
      { title: "Feed Sorter for TikTok (Extensão Chrome)", tag: "Extensão", url: "https://chromewebstore.google.com/detail/feed-sorter-for-tiktok-in/bmljpagafjlkebnopbdncpnifkknlobk?hl=pt-BR" },
    ],
  },
  {
    id: "fornecedores", num: "07", title: "Escolhendo produtos com fornecedores que investem em anúncios",
    subtitle: "Como identificar produtos com tráfego pago ativo e alta margem.",
    mentor: "murilo",
    about: "Aprenda a selecionar produtos onde o próprio fornecedor ou grandes sellers já investem em anúncios, multiplicando seu potencial de comissão.",
    lessons: [
      L("Como escolher os melhores produtos de fornecedores que investem em ads", "18:05", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/13/96776a9a-3b06-4fbf-a4ed-1fece2a9e58c/96776a9a-3b06-4fbf-a4ed-1fece2a9e58c-1080p.m3u8" }),
    ],
  },
  {
    id: "ativar-shop", num: "08", title: "Como ativar TikTok Shop",
    subtitle: "Habilitando a vitrine, afiliação e carrinho nos vídeos.",
    mentor: "murilo",
    about: "Passo a passo completo para ativar os recursos do TikTok Shop na sua conta e começar a vincular produtos nos seus vídeos.",
    lessons: [
      L("Como ativar o TikTok Shop", "15:30", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/17/16d202fb-aecf-4567-a120-2bbfe26e9b63/16d202fb-aecf-4567-a120-2bbfe26e9b63-1080p.m3u8" }),
    ],
  },
  {
    id: "ferramenta-videos", num: "09", title: "Ferramenta premium para criar vídeos",
    subtitle: "Edição profissional, legendas e ritmo de retenção.",
    mentor: "ingrid",
    about: "Domine a ferramenta premium de criação e edição para deixar seus vídeos com acabamento nativo, legendas dinâmicas e alta retenção.",
    lessons: [
      L("Bônus ferramenta paga para facilitar na criação dos vídeos", "16:10", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/31/67059ae5-11da-4970-a2d4-29682519b49f/67059ae5-11da-4970-a2d4-29682519b49f-1080p.m3u8" }),
    ],
  },
  {
    id: "vitrine-viral", num: "10", title: "Vitrine viral",
    subtitle: "Organização estratégica de produtos que vendem no automático.",
    mentor: "ingrid",
    about: "Como montar e otimizar sua vitrine para transformar visualizações do perfil em vendas recorrentes todos os dias.",
    lessons: [
      { title: "Acesse abaixo a vitrine de produtos virais", duration: "PDF", type: "file", file: "assets/vitrine-produtos-virais.pdf" },
    ],
    resources: [
      { title: "Vitrine Oficial de Produtos Validados (PDF)", tag: "PDF", url: "assets/vitrine-produtos-virais.pdf" },
    ],
  },
  {
    id: "documentacao", num: "11", title: "Documentação",
    subtitle: "Documentos, compliance, dados fiscais e aprovação.",
    mentor: "murilo",
    about: "Tudo o que você precisa ter organizado sobre documentação, verificação de identidade e dados fiscais para manter sua operação blindada.",
    lessons: [
      L("Última aula importante!", "18:40", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/10/17/0aaa7668-309a-41bd-8056-f9656cda3811/0aaa7668-309a-41bd-8056-f9656cda3811-1080p.m3u8" }),
    ],
    resources: [
      { title: "WhatsApp — Contato (19 99581-2717)", tag: "WhatsApp", url: "https://wa.me/5519995812717" },
      { title: "Instagram — @ingrid.ia34", tag: "Instagram", url: "https://www.instagram.com/ingrid.ia34/" },
    ],
  },
  {
    id: "clone-ia", num: "12", title: "Clone IA",
    subtitle: "Crie seu avatar digital e escale vídeos sem gravar todo dia.",
    mentor: "murilo",
    about: "Como criar e treinar um clone realista com IA para gerar novos vídeos de venda em múltiplos idiomas mantendo consistência visual.",
    lessons: [
      L("Viral clone", "15:50", { video: "https://d3pjuhbfoxhm7c.cloudfront.net/U1EM5K6Obk1rqaZ/2026/11/11/c88a7e53-5568-48fc-abf8-f85ae4c890bf/c88a7e53-5568-48fc-abf8-f85ae4c890bf-1080p.m3u8" }),
    ],
  },
  {
    id: "bonus", num: "13", title: "Bônus",
    subtitle: "Aulas extras, atualizações e estratégias avançadas.",
    mentor: "ingrid",
    about: "Conteúdos exclusivos de bastidores, estudos de caso reais da nossa operação e atualizações estratégicas do mercado global.",
    lessons: [
      L("Seedence 2.0 gratuito (ferramenta para gerar vídeos de venda para o TikTok Shop)", "Em breve"),
    ],
    resources: [
      { title: "Dola Chat (Seedence 2.0 Gratuito)", tag: "Ferramenta", url: "https://www.dola.com/chat/" },
    ],
  },
];

/* Liberação gradual (drip): módulos listados aqui aparecem bloqueados. Remova a linha para liberar. */
const LOCKED = {};

const MARKETS = [
  { code: "US", name: "Estados Unidos", currency: "USD", symbol: "US$" },
  { code: "UK", name: "Reino Unido", currency: "GBP", symbol: "£" },
  { code: "ES", name: "Espanha", currency: "EUR", symbol: "€" },
  { code: "DE", name: "Alemanha", currency: "EUR", symbol: "€" },
  { code: "FR", name: "França", currency: "EUR", symbol: "€" },
  { code: "IT", name: "Itália", currency: "EUR", symbol: "€" },
  { code: "MX", name: "México", currency: "MXN", symbol: "MX$" },
  { code: "JP", name: "Japão", currency: "JPY", symbol: "¥" },
];

const LIVES = [
  { title: "Mentoria ao vivo: dúvidas de abertura de conta", mentor: "murilo", date: "2026-12-04T20:00:00", tag: "Mentoria" },
  { title: "Análise de vídeos dos alunos", mentor: "ingrid", date: "2026-12-08T20:00:00", tag: "Análise" },
  { title: "Logística: enviando o primeiro estoque", mentor: "murilo", date: "2026-12-11T19:30:00", tag: "Workshop" },
  { title: "Live de venda ao vivo, do zero", mentor: "ingrid", date: "2026-12-15T21:00:00", tag: "Na prática" },
  { title: "Hot seat: operações dos alunos", mentor: "murilo", date: "2026-12-18T20:00:00", tag: "Hot seat" },
];

const REPLAYS = [
  { title: "Como escolhemos o primeiro mercado", mentor: "murilo", date: "2026-11-27T20:00:00", duration: "1:32:10" },
  { title: "Roteiros que funcionaram em novembro", mentor: "ingrid", date: "2026-11-20T20:00:00", duration: "1:18:44" },
  { title: "Câmbio e repasses: perguntas e respostas", mentor: "murilo", date: "2026-11-13T20:00:00", duration: "1:05:02" },
];

const MATERIALS = [
  { title: "Calculadora de precificação multimoeda", desc: "Simule custos, câmbio, comissões e margem líquida em dólar, libra e euro automaticamente.", format: "XLSX", size: "140 KB", group: "Planilhas", module: "04", featured: true },
  { title: "Fluxo de caixa em duas moedas", desc: "Controle entradas internacionais, taxas de conversão e repasses para sua conta no Brasil.", format: "XLSX", size: "96 KB", group: "Planilhas", module: "03", featured: true },
  { title: "Mapa dos mercados do TikTok Shop", desc: "Comparativo de países abertos, exigências fiscais, moedas e volume de tráfego.", format: "PDF", size: "2,4 MB", group: "Guias", module: "01" },
  { title: "Checklist de documentos por mercado", desc: "Relação exata de documentos empresariais e bancários para aprovar sua conta sem reprovação.", format: "PDF", size: "860 KB", group: "Guias", module: "02" },
  { title: "Lista de verificação de logística", desc: "Passo a passo de envio para fulfillment internacional, etiquetagem e prazos de entrega.", format: "PDF", size: "720 KB", group: "Guias", module: "05" },
  { title: "Banco de roteiros para vídeos", desc: "Estruturas validadas de ganchos, demonstração e CTA que convertem no público americano e europeu.", format: "PDF", size: "1,1 MB", group: "Conteúdo", module: "06" },
  { title: "Roteiro de live de venda", desc: "Cronograma minuto a minuto para conduzir sessões de LIVE Shopping de alta retenção.", format: "PDF", size: "540 KB", group: "Conteúdo", module: "07" },
  { title: "Modelo de mensagem para afiliados (EN)", desc: "Scripts prontos em inglês para abordar e fechar parcerias com criadores locais.", format: "DOCX", size: "48 KB", group: "Conteúdo", module: "06" },
];

const POSTS = [
  { author: "Carolina Mendes", initials: "CM", time: "há 18 min", role: "Aluna", channel: "Vitórias",
    text: "Primeira venda nos Estados Unidos. US$ 34,90 em um produto que eu nem acreditava muito. Obrigada pela aula de validação, Ingrid.", likes: 63, comments: 14 },
  { author: "Rafael Tavares", initials: "RT", time: "há 1 h", role: "Aluno", channel: "Logística",
    text: "Alguém já enviou estoque para o Reino Unido usando armazém terceirizado? Queria entender o prazo médio de recebimento.", likes: 12, comments: 9 },
  { author: "Murilo Vaz", initials: "MV", time: "há 3 h", role: "Mentor", channel: "Avisos",
    text: "A mentoria de quinta será focada em abertura de conta. Deixem as dúvidas aqui nos comentários que eu respondo ao vivo.", likes: 88, comments: 31 },
  { author: "Juliana Prado", initials: "JP", time: "ontem", role: "Aluna", channel: "Vitórias",
    text: "Fechamos o mês com £ 4.120 em vendas no Reino Unido. Ainda pequeno, mas há três meses eu não sabia nem como abrir a conta.", likes: 104, comments: 22 },
];

const NOTIFICATIONS = [
  { icon: "play", title: "Nova aula disponível", text: "Precificação em moeda estrangeira foi liberada.", time: "5 min", unread: true },
  { icon: "radio", title: "Mentoria amanhã", text: "Murilo ao vivo às 20h — abertura de conta.", time: "1 h", unread: true },
  { icon: "message", title: "Ingrid respondeu você", text: "Teste esse gancho nos primeiros 2 segundos…", time: "3 h", unread: true },
  { icon: "file", title: "Material atualizado", text: "Checklist de documentos por mercado.", time: "2 d", unread: false },
];

const STUDENT = {
  name: "Mariana Alves",
  first: "Mariana",
  email: "mariana@email.com",
  initials: "MA",
  since: "setembro de 2026",
  market: "US",
};

/* Imagens (pasta assets/) */
const HERO_IMAGE = "assets/hero.jpg";
const BANNER_HERO = "assets/banner-hero-real.jpg";
const POSTERS = {
  ucrania: "assets/mod01-ucrania.jpg",
  vpn: "assets/mod02-vpn.jpg",
  crescimento: "assets/mod03-crescimento.jpg",
  espionagem: "assets/mod04-espionagem.jpg",
  "vendas-ia": "assets/mod05-vendas-ia.jpg",
  "videos-venda": "assets/mod06-videos-venda.jpg",
  fornecedores: "assets/mod07-fornecedores.jpg",
  "ativar-shop": "assets/mod08-ativar-shop.jpg",
  "ferramenta-videos": "assets/mod09-ferramenta-videos.jpg",
  "vitrine-viral": "assets/mod10-vitrine-viral.jpg",
  documentacao: "assets/mod11-documentacao.jpg",
  "clone-ia": "assets/mod12-clone-ia.jpg",
  bonus: "assets/mod13-bonus.jpg",
};
const COVERS = { ...POSTERS };


/* Fotos reais usadas no banner (sem IA) */
const DUO = { murilo: "assets/murilo-banner.jpg", ingrid: "assets/ingrid-recorte.png" };

/* =========================================================
   PRODUTOS EM ALTA (ranking por país)
   Edite à vontade: preço em USD (convertido por país), métricas base e textos.
   ========================================================= */
const PRODUCT_COUNTRIES = [
  { code: "US", name: "Estados Unidos", currency: "USD", rate: 1, reach: 1 },
  { code: "UK", name: "Reino Unido", currency: "GBP", rate: 0.79, reach: 0.62 },
  { code: "ES", name: "Espanha", currency: "EUR", rate: 0.92, reach: 0.38 },
  { code: "DE", name: "Alemanha", currency: "EUR", rate: 0.92, reach: 0.44 },
  { code: "FR", name: "França", currency: "EUR", rate: 0.92, reach: 0.4 },
  { code: "IT", name: "Itália", currency: "EUR", rate: 0.92, reach: 0.33 },
  { code: "MX", name: "México", currency: "MXN", rate: 17.2, reach: 0.5 },
  { code: "JP", name: "Japão", currency: "JPY", rate: 151, reach: 0.29 },
];

const PRODUCTS = [
  { id: "serum", img: "assets/prod/serum.jpg", cat: "Beleza", name: "Sérum Vitamina C 20% Glow Booster", creator: "glowwithlena", price: 24.9, views: 4.2, likes: 0.38, sales: 6800, ad: true,
    hook: "Antes e depois em 7 dias, com luz natural, nos primeiros 2 segundos.", angle: "Prova visual de resultado + rotina de skincare de 30 segundos.", why: ["Transformação visível no primeiro frame", "Preço abaixo de US$ 25 (compra por impulso)", "Comentários pedindo o link geram engajamento", "Afiliados replicando o mesmo formato"] },
  { id: "blender", img: "assets/prod/blender.jpg", cat: "Cozinha", name: "Mini Liquidificador Portátil USB 380ml", creator: "smoothiequeen", price: 29.9, views: 3.6, likes: 0.29, sales: 5400, ad: true,
    hook: "\"Meu café da manhã cabe na bolsa\" — o shake sendo feito em 10 segundos.", angle: "Praticidade no dia a dia: academia, trabalho e viagem.", why: ["Demonstração rápida e satisfatória (ASMR)", "Resolve um problema claro de rotina", "Cores variadas incentivam compra múltipla", "Ótimo para presentes"] },
  { id: "mug", img: "assets/prod/mug.jpg", cat: "Casa", name: "Caneca Térmica Inteligente com Aquecimento", creator: "deskvibes", price: 39.9, views: 3.1, likes: 0.22, sales: 3900, ad: false,
    hook: "\"Nunca mais tomei café frio\" — vapor saindo depois de 1 hora.", angle: "Setup de home office aconchegante e produtivo.", why: ["Dor universal: café esfriando", "Estética de desk setup viraliza", "Ticket médio maior com boa margem", "Funciona muito bem em lives"] },
  { id: "hairbrush", img: "assets/prod/hairbrush.jpg", cat: "Beleza", name: "Escova Secadora Modeladora 3 em 1", creator: "hairbynat", price: 44.9, views: 5.1, likes: 0.47, sales: 4700, ad: true,
    hook: "Cabelo molhado para escova de salão em 5 minutos, em tempo real.", angle: "Economia: escova profissional em casa.", why: ["Antes e depois muito forte", "Comparação com preço de salão", "Tutoriais geram salvamentos", "Alta recompra como presente"] },
  { id: "leggings", img: "assets/prod/leggings.jpg", cat: "Moda", name: "Legging Modeladora Cintura Alta Sculpt", creator: "fitwithcarla", price: 22.9, views: 6.3, likes: 0.61, sales: 9200, ad: false,
    hook: "\"Teste do agachamento\" — não fica transparente.", angle: "Prova de qualidade + caimento em diferentes corpos.", why: ["Prova social com vários corpos", "Teste ao vivo derruba objeções", "Preço baixo e várias cores", "Conteúdo de provador viraliza"] },
  { id: "sunsetlamp", img: "assets/prod/sunsetlamp.jpg", cat: "Casa", name: "Luminária Projetor Pôr do Sol 16 Cores", creator: "cozyroomtok", price: 19.9, views: 2.8, likes: 0.33, sales: 7100, ad: false,
    hook: "Quarto comum se transformando ao apagar a luz.", angle: "Estética e decoração aesthetic barata.", why: ["Impacto visual imediato", "Muito barato para o efeito", "Trend de room makeover", "Fácil de replicar com afiliados"] },
  { id: "earbuds", img: "assets/prod/earbuds.jpg", cat: "Eletrônicos", name: "Fone Bluetooth Esportivo com Cancelamento de Ruído", creator: "techunder50", price: 34.9, views: 2.4, likes: 0.18, sales: 3300, ad: true,
    hook: "\"Testei contra o fone de US$ 250\" — comparação de som lado a lado.", angle: "Custo-benefício contra marcas premium.", why: ["Comparação com marca cara gera curiosidade", "Público fitness muito engajado", "Reviews detalhados aumentam confiança", "Bom para bundles"] },
  { id: "bottle", img: "assets/prod/bottle.jpg", cat: "Fitness", name: "Garrafa Térmica Inox 1L Gelo por 24h", creator: "gymdiaries", price: 27.9, views: 1.9, likes: 0.15, sales: 4100, ad: false,
    hook: "Gelo ainda inteiro depois de 24 horas no carro quente.", angle: "Teste extremo de durabilidade.", why: ["Teste de resistência prende atenção", "Produto do dia a dia com recompra", "Personalização de cores", "Nicho fitness fiel"] },
  { id: "organizer", img: "assets/prod/organizer.jpg", cat: "Beleza", name: "Organizador Giratório de Maquiagem 360°", creator: "vanitygoals", price: 32.9, views: 2.2, likes: 0.24, sales: 3600, ad: false,
    hook: "Bagunça na penteadeira virando organização em timelapse.", angle: "Satisfação de organização (oddly satisfying).", why: ["Formato satisfying viraliza muito", "Transformação antes/depois", "Público de beleza compra acessórios", "Alto valor percebido"] },
  { id: "massager", img: "assets/prod/massager.jpg", cat: "Saúde", name: "Massageador Elétrico de Pescoço Shiatsu", creator: "relaxmode", price: 49.9, views: 1.7, likes: 0.12, sales: 2200, ad: true,
    hook: "Reação real da primeira vez usando depois de um dia de trabalho.", angle: "Alívio de dor e autocuidado.", why: ["Reação genuína gera identificação", "Dor nas costas é muito comum", "Ticket alto com boa comissão", "Excelente para datas comemorativas"] },
];
