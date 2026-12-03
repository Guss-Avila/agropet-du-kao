/* Agro Pet Du Kão · conteúdo do site.
   Tudo que muda no dia a dia fica aqui: main.js só desenha a página.
   Na versão final, PRODUCTS vem do sistema da loja (exportação ou API; plano B: planilha).
   PROTÓTIPO: produtos e preços são exemplos (alguns tirados dos posts do Instagram @agropetdukaonh).
   Lojas, horário, entrega e sorteio vêm do Google e dos posts de 2026; avaliações e nota, do Google (textos de 30/11/2026, contagem de 03/12/2026). */

const CONFIG = {
  nome: "Agro Pet Du Kão",
  curto: "Du Kão",
  instagram: "agropetdukaonh",
  nota: "5,0",
  avaliacoes: 133,
  estrelas: { 5: 132, 4: 1, 3: 0, 2: 0, 1: 0 }, // as duas lojas somadas (mapa do Google em 03/12/2026: matriz 47, filial 86)
  desde: 2018,
  // As duas lojas abrem igual: segunda a sábado, das 8h às 19h, sem fechar ao meio-dia.
  // 0 = domingo ... 6 = sábado. Cada dia: lista de [abre, fecha] em "HH:MM".
  horarios: {
    0: [],
    1: [["08:00", "19:00"]],
    2: [["08:00", "19:00"]],
    3: [["08:00", "19:00"]],
    4: [["08:00", "19:00"]],
    5: [["08:00", "19:00"]],
    6: [["08:00", "19:00"]],
  },
  lojaPadrao: "filial", // o WhatsApp do link da bio do Instagram
  lojas: [
    {
      id: "matriz", nome: "Matriz Canudos", curto: "Canudos", bairro: "Canudos",
      endereco: "R. Bartolomeu de Gusmão, 1231", cidade: "Novo Hamburgo/RS", cep: "93546-000",
      whatsapp: "5551997913908", whatsappDisplay: "(51) 99791-3908",
      fone2: "+5551920004250", fone2Display: "(51) 92000-4250",
      lat: -29.686954, lon: -51.098951,
      nota: "5,0", avaliacoes: 47,
      foto: "img/loja-matriz.webp",
      fotoAlt: "Fachada turquesa da Agro Pet Du Kão em Canudos, com toldo amarelo e a bancada de mudas na calçada",
      comoAchar: "A fachada turquesa com toldo amarelo e as mudas na calçada.",
      destaque: "Horta e jardim na calçada",
      placeId: "ChIJUVv3T95DGZURlQ6ZaP0GgwM",
    },
    {
      id: "filial", nome: "Filial São Jorge", curto: "São Jorge", bairro: "São Jorge",
      endereco: "R. João Amando Schilling, 312", cidade: "Novo Hamburgo/RS", cep: "93537-170",
      whatsapp: "5551980318152", whatsappDisplay: "(51) 98031-8152",
      fone2: "+5551997725219", fone2Display: "(51) 99772-5219",
      lat: -29.672207, lon: -51.095096,
      nota: "5,0", avaliacoes: 86,
      foto: "img/loja-filial.webp",
      fotoAlt: "Loja de esquina vermelha da Agro Pet Du Kão no São Jorge, com as faixas de ração e produtos na calçada",
      comoAchar: "A loja de esquina vermelha, com as faixas de ração.",
      destaque: "Loja de esquina, ração na porta",
      placeId: "ChIJgeNVagBBGZURxs1Dvd-YW9Q",
    },
  ],
  entrega: {
    gratisAcima: 80, // post de 30/11/2026: "Pedidos acima de R$ 80,00 não tem custo de entrega"
    cidades: ["Novo Hamburgo", "Estância Velha", "Campo Bom", "São Leopoldo"],
    // Se o ViaCEP não responder, a faixa de CEP decide
    faixasCep: [
      { cidade: "Novo Hamburgo", de: 93300000, ate: 93599999 },
      { cidade: "Estância Velha", de: 93600000, ate: 93609999 },
      { cidade: "Campo Bom", de: 93700000, ate: 93709999 },
      { cidade: "São Leopoldo", de: 93000000, ate: 93179999 },
    ],
  },
  // Promoção do momento (post de 30/11/2026). ativa: false some com a faixa e a meta do carrinho.
  promo: { ativa: true, minimo: 55, titulo: "Sorteio de uma bike", texto: "Compras acima de R$ 55 concorrem a uma bike." },
  pagamentos: ["Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro"],
};

/* Atalhos dos departamentos (abrem a loja já filtrada) */
const DEPARTAMENTOS = [
  { cat: "caes", nome: "Cães", texto: "Ração, petisco e ração clínica", icone: "cao" },
  { cat: "gatos", nome: "Gatos", texto: "Ração, areia e brinquedo", icone: "gato" },
  { cat: "aves", nome: "Aves e outros", texto: "Galinha, pássaro, peixe e roedor", icone: "passaro" },
  { cat: "farmacia", nome: "Farmácia", texto: "Antipulgas, vermífugo e ouvido", icone: "cruz" },
  { cat: "acessorios", nome: "Casinhas e acessórios", texto: "Casinha, caminha e coleira", icone: "casinha" },
  { cat: "horta", nome: "Horta e jardim", texto: "Mudas, terra, adubo e lenha", icone: "planta" },
  { cat: "kits", nome: "Kits econômicos", texto: "Ração com brinde e combos", icone: "presente" },
];

/* Categorias da loja: cada uma abre as subcategorias na lateral */
const CATEGORIAS = [
  { id: "caes", nome: "Cães", icone: "cao", subs: [
    { id: "racao-caes", nome: "Rações" },
    { id: "clinica-caes", nome: "Raças e dietas específicas" },
  ]},
  { id: "gatos", nome: "Gatos", icone: "gato", subs: [
    { id: "racao-gatos", nome: "Rações" },
    { id: "areia", nome: "Areia e caixa" },
    { id: "brinquedos-gatos", nome: "Brinquedos e arranhadores" },
  ]},
  { id: "aves", nome: "Aves e outros", icone: "passaro", subs: [
    { id: "galinhas", nome: "Galinhas" },
    { id: "passaros", nome: "Pássaros" },
    { id: "peixes-roedores", nome: "Peixes e roedores" },
  ]},
  { id: "farmacia", nome: "Farmácia", icone: "cruz", subs: [
    { id: "antipulgas", nome: "Antipulgas e carrapatos" },
    { id: "vermifugos", nome: "Vermífugos" },
    { id: "ouvido", nome: "Ouvido e pele" },
  ]},
  { id: "acessorios", nome: "Casinhas e acessórios", icone: "casinha", subs: [
    { id: "casinhas", nome: "Casinhas e caminhas" },
    { id: "passeio", nome: "Coleiras e comedouros" },
  ]},
  { id: "horta", nome: "Horta e jardim", icone: "planta", subs: [
    { id: "mudas", nome: "Mudas" },
    { id: "terra", nome: "Terra e adubo" },
    { id: "patio", nome: "Lenha e churrasco" },
  ]},
  { id: "kits", nome: "Kits econômicos", icone: "presente", subs: [
    { id: "kits-racao", nome: "Ração com brinde" },
    { id: "combos", nome: "Combos" },
  ]},
];

/* Produtos de EXEMPLO (protótipo). preco/precoDe em reais ou null = "preço no WhatsApp".
   pack = embalagem ilustrada (saco, rafia, terra, caixa, pacote, pote, coleira, cama, muda, arranhador).
   imagem = foto real (do Instagram da loja). brinde = faixa no cartão.
   Ração: kg (peso do saco), especie, fase (filhote, adulto, idoso, todas), porte (pequeno, medio, grande, todos),
   linha (economica, premium, superpremium, clinica) e foco (castrado, pele, energia): a "Ração certa" usa. */
const PRODUCTS = [
  // Cães
  { id: "mandala-14", marca: "Mandala", nome: "Cães Adultos Carne e Arroz", peso: "14 kg", kg: 14, especie: "cao", fase: "adulto", porte: "todos", linha: "economica", cat: "caes", sub: "racao-caes", preco: 95, precoDe: 115, destaque: true, pack: { tipo: "saco", bg: "#8E1F3A", accent: "#F2C230", txt: "#FFFFFF" } },
  { id: "billy-dog-15", marca: "Billy Dog", nome: "Cães Adultos Carne", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "economica", cat: "caes", sub: "racao-caes", preco: 105, precoDe: 120, destaque: true, pack: { tipo: "saco", bg: "#1D5C2E", accent: "#F4D03F", txt: "#FFFFFF" } },
  { id: "famil-15", marca: "Fâmil Premium", nome: "Cães Adultos Carne e Cereais", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "premium", cat: "caes", sub: "racao-caes", preco: 129.9, pack: { tipo: "saco", bg: "#5A1E1E", accent: "#E7B53C", txt: "#FFFFFF" } },
  { id: "primus-15", marca: "Primus", nome: "All Day Cães Adultos Carne e Frango", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "premium", cat: "caes", sub: "racao-caes", preco: 139.9, brinde: "Ganha colchonete", pack: { tipo: "saco", bg: "#13336B", accent: "#E63B2E", txt: "#FFFFFF" } },
  { id: "brain-15", marca: "Brain", nome: "Premium Especial Cães Adultos", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "premium", cat: "caes", sub: "racao-caes", preco: 159.9, pack: { tipo: "saco", bg: "#2A2622", accent: "#E8701E", txt: "#FFFFFF" } },
  { id: "seven-filhotes-14", marca: "Seven Dogs", nome: "Power Active Filhotes Frango", peso: "14 kg", kg: 14, especie: "cao", fase: "filhote", porte: "todos", linha: "superpremium", foco: ["energia"], cat: "caes", sub: "racao-caes", preco: 165, destaque: true, pack: { tipo: "saco", bg: "#0C3B2E", accent: "#F28C28", txt: "#FFFFFF" } },
  { id: "power-training-15", marca: "Nutri Sabore", nome: "Power Training Cães Adultos Carne e Frango", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "superpremium", foco: ["energia"], cat: "caes", sub: "racao-caes", preco: 179, pack: { tipo: "saco", bg: "#2B2440", accent: "#9B5DE5", txt: "#FFFFFF" } },
  { id: "golden-adultos-15", marca: "Golden", nome: "Fórmula Cães Adultos Frango e Arroz", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "premium", foco: ["pele"], cat: "caes", sub: "racao-caes", preco: 189.9, pack: { tipo: "saco", bg: "#E5772A", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "golden-sn-peq-10", marca: "Golden", nome: "Seleção Natural Raças Pequenas Frango", peso: "10,1 kg", kg: 10, especie: "cao", fase: "adulto", porte: "pequeno", linha: "premium", foco: ["pele"], cat: "caes", sub: "racao-caes", preco: 159.9, pack: { tipo: "saco", bg: "#2F5E3A", accent: "#E8D9B0", txt: "#FFFFFF" } },
  { id: "premier-grandes-15", marca: "Premier", nome: "Fórmula Raças Grandes e Gigantes", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "grande", linha: "superpremium", cat: "caes", sub: "racao-caes", preco: 255, pack: { tipo: "saco", bg: "#1F3E7A", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "premier-grandes-20", marca: "Premier", nome: "Fórmula Raças Grandes e Gigantes", peso: "20 kg", kg: 20, especie: "cao", fase: "adulto", porte: "grande", linha: "superpremium", cat: "caes", sub: "racao-caes", preco: 339, pack: { tipo: "saco", bg: "#1F3E7A", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "quartz-15", marca: "Quartz", nome: "Supreme+ Cães Adultos", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "premium", foco: ["pele"], cat: "caes", sub: "racao-caes", preco: null, pack: { tipo: "saco", bg: "#101820", accent: "#C9A646", txt: "#FFFFFF" } },
  { id: "premier-idosos-12", marca: "Premier", nome: "Fórmula Cães Idosos Raças Médias", peso: "12 kg", kg: 12, especie: "cao", fase: "idoso", porte: "medio", linha: "superpremium", cat: "caes", sub: "clinica-caes", preco: 289.9, pack: { tipo: "saco", bg: "#1F3E7A", accent: "#9BC4E2", txt: "#FFFFFF" } },
  { id: "premier-castrados-10", marca: "Premier", nome: "Cães Castrados Raças Pequenas", peso: "10,1 kg", kg: 10, especie: "cao", fase: "adulto", porte: "pequeno", linha: "superpremium", foco: ["castrado"], cat: "caes", sub: "clinica-caes", preco: 259.9, pack: { tipo: "saco", bg: "#1F3E7A", accent: "#F2C230", txt: "#FFFFFF" } },
  { id: "dermato-10", marca: "Linha veterinária", nome: "Ração clínica dermatológica para cães", peso: "7,5 kg", kg: 7.5, especie: "cao", fase: "adulto", porte: "todos", linha: "clinica", foco: ["pele"], cat: "caes", sub: "clinica-caes", preco: null, pack: { tipo: "saco", bg: "#FFFFFF", accent: "#0E6E5C", txt: "#0E6E5C" } },
  // Gatos
  { id: "billy-cat-10", marca: "Billy Cat", nome: "Gatos Adultos Mix", peso: "10,1 kg", kg: 10, especie: "gato", fase: "adulto", porte: "todos", linha: "economica", cat: "gatos", sub: "racao-gatos", preco: 99.9, pack: { tipo: "saco", bg: "#6B2A7A", accent: "#F4D03F", txt: "#FFFFFF" } },
  { id: "golden-castrados-10", marca: "Golden", nome: "Gatos Castrados Salmão", peso: "10,1 kg", kg: 10, especie: "gato", fase: "adulto", porte: "todos", linha: "premium", foco: ["castrado"], cat: "gatos", sub: "racao-gatos", preco: 179.9, destaque: true, pack: { tipo: "saco", bg: "#2A2622", accent: "#E7B53C", txt: "#FFFFFF" } },
  { id: "granplus-castrados-10", marca: "GranPlus", nome: "Gatos Castrados Carne e Arroz", peso: "10,1 kg", kg: 10, especie: "gato", fase: "adulto", porte: "todos", linha: "premium", foco: ["castrado"], cat: "gatos", sub: "racao-gatos", preco: 169.9, pack: { tipo: "saco", bg: "#5B2C83", accent: "#F2C230", txt: "#FFFFFF" } },
  { id: "golden-filhotes-gato-3", marca: "Golden", nome: "Gatos Filhotes Frango", peso: "3 kg", kg: 3, especie: "gato", fase: "filhote", porte: "todos", linha: "premium", cat: "gatos", sub: "racao-gatos", preco: 74.9, pack: { tipo: "saco", bg: "#2A2622", accent: "#F28C28", txt: "#FFFFFF" } },
  { id: "premier-gato-7", marca: "Premier", nome: "Gatos Adultos Pelo Longo Frango", peso: "7,5 kg", kg: 7.5, especie: "gato", fase: "adulto", porte: "todos", linha: "superpremium", foco: ["pele"], cat: "gatos", sub: "racao-gatos", preco: 229.9, pack: { tipo: "saco", bg: "#1F3E7A", accent: "#E8A0BF", txt: "#FFFFFF" } },
  { id: "pipicat-4", marca: "Pipicat", nome: "Areia higiênica granulada", peso: "4 kg", cat: "gatos", sub: "areia", preco: 18.9, pack: { tipo: "pacote", bg: "#1E73BE", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "caixa-areia", marca: "Du Kão", nome: "Caixa de areia fechada desmontável", peso: "Grande", cat: "gatos", sub: "areia", preco: null, pack: { tipo: "caixa", bg: "#D8CBB8", accent: "#51341D", txt: "#51341D" } },
  { id: "arranhador", marca: "Du Kão", nome: "Arranhador com plataforma", peso: "60 cm", cat: "gatos", sub: "brinquedos-gatos", preco: 89.9, pack: { tipo: "arranhador", bg: "#E7E2D6", accent: "#2C6FB7", txt: "#30271C" } },
  { id: "torre-bolinhas", marca: "Du Kão", nome: "Torre de bolinhas interativa", peso: "3 andares", cat: "gatos", sub: "brinquedos-gatos", preco: 39.9, pack: { tipo: "torre", bg: "#E7E2D6", accent: "#E07A2E", txt: "#30271C" } },
  // Aves e outros
  { id: "postura-25", marca: "Du Kão", nome: "Ração para galinhas poedeiras", peso: "25 kg", cat: "aves", sub: "galinhas", preco: 94.9, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#069649", txt: "#30271C" } },
  { id: "milho-25", marca: "Du Kão", nome: "Milho quebrado", peso: "25 kg", cat: "aves", sub: "galinhas", preco: 64.9, pack: { tipo: "rafia", bg: "#F4F1E8", accent: "#E7B53C", txt: "#30271C" } },
  { id: "alpiste-1", marca: "Du Kão", nome: "Alpiste selecionado", peso: "1 kg", cat: "aves", sub: "passaros", preco: 12.9, pack: { tipo: "pacote", bg: "#E8D9B0", accent: "#069649", txt: "#30271C" } },
  { id: "calopsita-500", marca: "Du Kão", nome: "Mistura para calopsita", peso: "500 g", cat: "aves", sub: "passaros", preco: 9.9, pack: { tipo: "pacote", bg: "#F2D13A", accent: "#069649", txt: "#30271C" } },
  { id: "peixe-50", marca: "Alcon", nome: "Basic ração para peixes", peso: "50 g", cat: "aves", sub: "peixes-roedores", preco: 14.9, pack: { tipo: "pote", bg: "#E7E2D6", accent: "#1E73BE", txt: "#30271C" } },
  { id: "coelho-15", marca: "Du Kão", nome: "Ração para coelhos e roedores", peso: "1,5 kg", cat: "aves", sub: "peixes-roedores", preco: 24.9, pack: { tipo: "pacote", bg: "#85BE53", accent: "#FFFFFF", txt: "#1E3A12" } },
  // Farmácia
  { id: "nexgard-10-25", marca: "NexGard", nome: "Antipulgas e carrapatos cães 10,1 a 25 kg", peso: "1 tablete", cat: "farmacia", sub: "antipulgas", preco: 74.9, pack: { tipo: "caixa", bg: "#B8102B", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "simparic-10-20", marca: "Simparic", nome: "Antipulgas e carrapatos cães 10,1 a 20 kg", peso: "1 comprimido", cat: "farmacia", sub: "antipulgas", preco: 89.9, pack: { tipo: "caixa", bg: "#E35205", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "frontline-10-20", marca: "Frontline", nome: "Plus pipeta cães 10 a 20 kg", peso: "1 pipeta", cat: "farmacia", sub: "antipulgas", preco: 59.9, pack: { tipo: "caixa", bg: "#00843D", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "coleira-antipulgas", marca: "Seresto", nome: "Coleira antipulgas cães até 8 kg", peso: "8 meses", cat: "farmacia", sub: "antipulgas", preco: null, pack: { tipo: "caixa", bg: "#4B2A7A", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "drontal-plus", marca: "Drontal Plus", nome: "Vermífugo cães até 10 kg", peso: "2 comprimidos", cat: "farmacia", sub: "vermifugos", preco: 39.9, pack: { tipo: "caixa", bg: "#00843D", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "otologico", marca: "Pet Clean", nome: "Limpador de ouvido para cães e gatos", peso: "100 ml", cat: "farmacia", sub: "ouvido", preco: 29.9, pack: { tipo: "caixa", bg: "#E9F3FA", accent: "#1E73BE", txt: "#1E3A5F" } },
  // Casinhas e acessórios
  { id: "casinha-plastica", marca: "Du Kão", nome: "Casinha de plástico com telhado", peso: "Vários tamanhos e cores", cat: "acessorios", sub: "casinhas", preco: null, destaque: true, imagem: "img/prod-casinhas.webp", pack: { tipo: "cama", bg: "#E7E2D6", accent: "#2C6FB7", txt: "#30271C" } },
  { id: "caminha-m", marca: "Du Kão", nome: "Caminha redonda de pelúcia", peso: "Tamanho M", cat: "acessorios", sub: "casinhas", preco: 89.9, pack: { tipo: "cama", bg: "#E7E2D6", accent: "#B26137", txt: "#30271C" } },
  { id: "coleira-guia-m", marca: "Du Kão", nome: "Coleira com guia ajustável", peso: "Tamanho M", cat: "acessorios", sub: "passeio", preco: 39.9, pack: { tipo: "coleira", bg: "#E7E2D6", accent: "#069649", txt: "#30271C" } },
  { id: "comedouro-inox", marca: "Du Kão", nome: "Comedouro de inox antiderrapante", peso: "900 ml", cat: "acessorios", sub: "passeio", preco: 24.9, pack: { tipo: "pote", bg: "#E7E2D6", accent: "#069649", txt: "#30271C" } },
  // Horta e jardim
  { id: "mudas-temperos", marca: "Du Kão", nome: "Mudas de temperos: salsa, cebolinha, manjericão", peso: "Bandeja com 15", cat: "horta", sub: "mudas", preco: 12, destaque: true, imagem: "img/horta-mudas.webp", pack: { tipo: "muda", bg: "#E7E2D6", accent: "#069649", txt: "#30271C" } },
  { id: "mudas-chas", marca: "Du Kão", nome: "Muda de chá: hortelã, cidreira ou camomila", peso: "1 muda", cat: "horta", sub: "mudas", preco: 4.5, pack: { tipo: "muda", bg: "#E7E2D6", accent: "#85BE53", txt: "#30271C" } },
  { id: "terra-adubada", marca: "Du Kão", nome: "Terra vegetal adubada", peso: "25 kg", cat: "horta", sub: "terra", preco: 16.9, pack: { tipo: "terra", bg: "#51341D", accent: "#85BE53", txt: "#FFFFFF" } },
  { id: "terra-preta", marca: "Du Kão", nome: "Terra preta", peso: "20 kg", cat: "horta", sub: "terra", preco: 14.9, pack: { tipo: "terra", bg: "#2B1E12", accent: "#B26137", txt: "#FFFFFF" } },
  { id: "po-coco", marca: "Du Kão", nome: "Substrato de pó de coco", peso: "10 L", cat: "horta", sub: "terra", preco: 19.9, pack: { tipo: "terra", bg: "#8A5A2B", accent: "#E8D9B0", txt: "#FFFFFF" } },
  { id: "argila", marca: "Du Kão", nome: "Argila expandida para drenagem", peso: "2,5 L", cat: "horta", sub: "terra", preco: 14.9, pack: { tipo: "pacote", bg: "#B26137", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "npk", marca: "Du Kão", nome: "Adubo NPK 10-10-10", peso: "1 kg", cat: "horta", sub: "terra", preco: 14.9, pack: { tipo: "pacote", bg: "#069649", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "lenha", marca: "Du Kão", nome: "Lenha seca para churrasco", peso: "Saco", cat: "horta", sub: "patio", preco: 19, destaque: true, imagem: "img/prod-lenha.webp", pack: { tipo: "terra", bg: "#8A5A2B", accent: "#E8D9B0", txt: "#FFFFFF" } },
  { id: "churrasqueira-tonel", marca: "Du Kão", nome: "Churrasqueira de tonel com grelhas", peso: "Com espetos", cat: "horta", sub: "patio", preco: null, imagem: "img/prod-churrasqueira.webp", pack: { tipo: "pote", bg: "#E7E2D6", accent: "#2B1E12", txt: "#30271C" } },
  // Kits
  { id: "kit-cao", marca: "Du Kão", curto: "Kit Cão Econômico", nome: "Kit Cão Econômico: 1 kg de Golden, sachê e tapete higiênico", peso: "Combo", cat: "kits", sub: "combos", preco: 44, destaque: true, pack: { tipo: "caixa", bg: "#069649", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "kit-gato", marca: "Du Kão", curto: "Kit Gato Econômico", nome: "Kit Gato Econômico: ração, sachê e areia 2,8 kg", peso: "Combo", cat: "kits", sub: "combos", preco: null, pack: { tipo: "caixa", bg: "#B26137", accent: "#FFFFFF", txt: "#FFFFFF" } },
  { id: "kit-golden-colchonete", marca: "Golden", nome: "Special Cães Adultos + colchonete PremierPet", peso: "15 kg", kg: 15, especie: "cao", fase: "adulto", porte: "todos", linha: "premium", cat: "kits", sub: "kits-racao", preco: 175, brinde: "Com colchonete", pack: { tipo: "saco", bg: "#C8102E", accent: "#FFFFFF", txt: "#FFFFFF" } },
];

/* Ração certa: estimativa pra ração seca (energia de manutenção).
   fator = multiplicador sobre 70 × peso^0,75; kcal por grama muda com a linha da ração. */
const RACAO = {
  kcalPorGrama: { economica: 3.2, premium: 3.6, superpremium: 3.9, clinica: 3.7 },
  fatores: {
    cao: { filhote: 2.0, adulto: 1.6, idoso: 1.3 },
    gato: { filhote: 2.5, adulto: 1.2, idoso: 1.1 },
  },
  ajusteFoco: { castrado: 0.85, energia: 1.25, pele: 1, nenhum: 1 },
  pesoPadrao: { cao: 12, gato: 4 },
  pesoMax: { cao: 60, gato: 10 },
  porte: (kg) => (kg <= 10 ? "pequeno" : kg <= 25 ? "medio" : "grande"),
};

/* Avaliações reais dos dois perfis da Du Kão no Google (leitura de 30/11/2026, erros de digitação corrigidos) */
const AVALIACOES = [
  { nome: "Magda K.", loja: "São Jorge", quando: "há 8 meses", texto: "Fui muito bem atendida, com atenção, educação e grande conhecimento sobre os produtos. A equipe demonstrou paciência para esclarecer minhas dúvidas e dedicação em oferecer as melhores soluções." },
  { nome: "Nicoly S.", loja: "Canudos", quando: "há 8 meses", texto: "Atendentes muito simpáticos e competentes, sabem explicar bem o produto e sempre dispostos a ajudar. Tem serviço de entrega facilitando a vida do cliente, atendimento super ágil no WhatsApp." },
  { nome: "Alison C.", loja: "São Jorge", quando: "há 5 meses", texto: "Excelente atendimento! Pessoal muito educado e prestativo, loja organizada, produtos de qualidade e preços justos." },
  { nome: "Geiso P.", loja: "Canudos", quando: "há 10 meses", texto: "Atendimento muito bom, com pessoa que conhece os produtos que vende. Preço justo!" },
  { nome: "Nice F.", loja: "São Jorge", quando: "há 6 meses", texto: "Adoro comprar aqui, atendimento nota 10, tudo que preciso encontro aqui." },
  { nome: "Eliane S.", loja: "Canudos", quando: "há 8 meses", texto: "Super recomendo! Atendimento maravilhoso e mercadorias sempre novas!" },
];
const AVALIACAO_DESTAQUE = { nome: "Nicoli B.", loja: "São Jorge", quando: "há 8 meses", texto: "A minha experiência foi muito diferente de todas as outras que já tive no segmento de agropet. Fui muito bem atendida pelo Henrique e pela Joy, proprietários. Estão de parabéns!" };

/* As perguntas frequentes ficam direto no index.html (seção #duvidas e o JSON-LD FAQPage),
   porque o Google lê melhor o que já vem no HTML. Mudou uma pergunta, muda nos dois. */
