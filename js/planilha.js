// ==========================================================
// PLANILHA → CARDÁPIO
//
// O dono edita uma planilha do Google Sheets; o site lê essa
// planilha como CSV (texto separado por vírgulas) e transforma
// no mesmo formato que o data/cardapio.json já usava.
//
// Planilha com 4 abas:
//   itens      → categoria | nome | descricao | preco | tag | foto | disponivel
//   adicionais → nome | preco | categorias   (opcional; categorias vazias = vale para todas)
//   entrega    → km | taxa                   (opcional; tabela de entrega por km)
//   loja       → nome | whatsapp | taxaEntrega | pedidoMinimo | chavePix | cidade
//                | lat | lng | abre | fecha | fechadoEm   (uma linha só de valores)
//
// abre/fecha/fechadoEm na planilha são opcionais: vazios = vale o
// horário do js/config.js (o mesmo do rodapé do site).
//
// Se o ID da planilha (js/config.js) estiver vazio, ou a planilha
// falhar, o cardápio usa o data/cardapio.json como reserva.
// ==========================================================

// ID = o trecho entre /d/ e /edit no link da planilha
// ex.: docs.google.com/spreadsheets/d/  1AbC...xYz  /edit
// Fica no js/config.js (no Node, para os testes, não existe MARCA).
const PLANILHA_ID = typeof MARCA !== 'undefined' ? MARCA.planilhaId : '';

// Endpoint "gviz" do Google: devolve uma aba como CSV, pelo nome.
// Exige a planilha compartilhada como "Qualquer pessoa com o link: leitor".
// headers=1 → "a 1ª linha é o título das colunas"
const urlDaAba = (aba) =>
  `https://docs.google.com/spreadsheets/d/${PLANILHA_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(aba)}`;

// ---------- CSV → lista de linhas ----------
// Não dá para só fazer split(','): uma descrição pode ter vírgula
// dentro ("Blend 180g, cheddar…"). No CSV, esses campos vêm entre
// aspas, e aspas dentro do texto viram "" (duas aspas).
function lerCSV(texto) {
  const linhas = [];
  let linha = [];
  let campo = '';
  let dentroDeAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];

    if (dentroDeAspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; } // "" = uma aspa
      else if (c === '"') dentroDeAspas = false;                     // fechou aspas
      else campo += c;                                               // vírgula/quebra valem como texto
    } else if (c === '"') {
      dentroDeAspas = true;
    } else if (c === ',') {
      linha.push(campo); campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++; // \r\n do Windows conta como uma quebra
      linha.push(campo); campo = '';
      linhas.push(linha); linha = [];
    } else {
      campo += c;
    }
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }

  // descarta linhas totalmente vazias
  return linhas.filter((l) => l.some((v) => v.trim() !== ''));
}

// "Preço " → "preco"  (títulos sem acento, minúsculos, sem espaço)
const normalizarTitulo = (t) =>
  t.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');

// [[títulos], [valores], …] → [{ titulo: valor }, …]
function csvParaObjetos(texto) {
  const [titulos, ...linhas] = lerCSV(texto);
  const chaves = titulos.map(normalizarTitulo);
  return linhas.map((linha) =>
    Object.fromEntries(chaves.map((chave, i) => [chave, (linha[i] ?? '').trim()]))
  );
}

// "R$ 38,90" → 38.9 · "38.9" → 38.9 · "1.234,50" → 1234.5
function lerNumero(valor) {
  let t = String(valor).replace(/[^\d.,-]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : 0;
}

// "não", "nao", "esgotado", "0" → indisponível. Vazio = disponível.
// coordenada: vazio continua vazio (NaN), e não vira 0 (que é um ponto no oceano!)
const lerCoordenada = (v) => (String(v ?? '').trim() ? lerNumero(v) : NaN);

const estaDisponivel = (v) => !/^(n|nao|não|esgotado|0|false)$/i.test(v.trim());

const slug = (texto) =>
  texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- monta o formato do cardapio.json ----------
function montarCardapio(linhasItens, linhaLoja = {}, linhasAdicionais = [], linhasEntrega = []) {
  const categorias = [];
  const idsUsados = new Set();

  linhasItens.forEach((l) => {
    if (!l.nome || !l.categoria) return; // linha incompleta: ignora

    // id gerado pelo nome → o dono não precisa se preocupar com isso
    let id = slug(l.nome) || 'item';
    while (idsUsados.has(id)) id += '-2';
    idsUsados.add(id);

    // agrupa na ordem em que as categorias aparecem na planilha
    let grupo = categorias.find((c) => c.nome === l.categoria);
    if (!grupo) { grupo = { nome: l.categoria, itens: [] }; categorias.push(grupo); }

    grupo.itens.push({
      id,
      nome: l.nome,
      desc: l.descricao || '',
      preco: lerNumero(l.preco),
      tag: l.tag || undefined,
      foto: l.foto || undefined,
      disponivel: estaDisponivel(l.disponivel || ''),
    });
  });

  // "Mais pedidos; Burgers da brasa" → ['Mais pedidos', 'Burgers da brasa']
  const adicionais = linhasAdicionais
    .filter((l) => l.nome)
    .map((l) => ({
      id: 'ad-' + slug(l.nome),
      nome: l.nome,
      preco: lerNumero(l.preco),
      categorias: (l.categorias || '').split(/[;,]/).map((c) => c.trim()).filter(Boolean),
    }));

  // tabela de entrega: só linhas com km, da menor para a maior distância
  const entrega = linhasEntrega
    .filter((l) => lerNumero(l.km) > 0)
    .map((l) => ({ km: lerNumero(l.km), taxa: lerNumero(l.taxa) }))
    .sort((a, b) => a.km - b.km);

  return {
    loja: {
      nome: linhaLoja.nome || 'John Burgers',
      whatsapp: String(linhaLoja.whatsapp || '').replace(/\D/g, ''), // só dígitos
      taxaEntrega: lerNumero(linhaLoja.taxaentrega || 0),
      pedidoMinimo: lerNumero(linhaLoja.pedidominimo || 0),
      chavePix: (linhaLoja.chavepix || '').trim(),
      cidade: linhaLoja.cidade || '',
      lat: lerCoordenada(linhaLoja.lat),
      lng: lerCoordenada(linhaLoja.lng),
      abre: linhaLoja.abre || '',
      fecha: linhaLoja.fecha || '',
      fechadoEm: linhaLoja.fechadoem || '',
    },
    categorias,
    adicionais,
    entrega,
  };
}

async function buscarAba(aba) {
  // cache: 'no-store' → sempre a versão mais nova (o dono acabou de editar)
  const resposta = await fetch(urlDaAba(aba), { cache: 'no-store' });
  if (!resposta.ok) throw new Error(`aba "${aba}": HTTP ${resposta.status}`);
  const texto = await resposta.text();
  // planilha privada → o Google devolve uma página HTML de login, não CSV
  if (texto.trimStart().startsWith('<')) throw new Error(`aba "${aba}": planilha não está pública`);
  return csvParaObjetos(texto);
}

// Pegadinha do Google: se a aba pedida NÃO existe, ele devolve a
// PRIMEIRA aba no lugar (sem erro). Então conferimos as colunas:
// se veio a coluna "categoria" (singular), é a aba de itens.
const ehAbaDeItens = (linhas) => linhas.length > 0 && 'categoria' in linhas[0];

// Ponto de entrada usado pelo cardapio.js
async function carregarDaPlanilha() {
  // as abas ao mesmo tempo (Promise.all), não uma depois da outra.
  // "adicionais" e "entrega" são opcionais: se der erro, segue sem.
  const [itens, loja, adicionais, entrega] = await Promise.all([
    buscarAba('itens'),
    buscarAba('loja'),
    buscarAba('adicionais').catch(() => []),
    buscarAba('entrega').catch(() => []),
  ]);
  const cardapio = montarCardapio(
    itens,
    ehAbaDeItens(loja) ? {} : loja[0],
    ehAbaDeItens(adicionais) ? [] : adicionais,
    ehAbaDeItens(entrega) ? [] : entrega,
  );
  if (cardapio.categorias.length === 0) throw new Error('planilha sem itens');
  return cardapio;
}

// permite testar as funções puras no Node (no navegador isso é ignorado)
if (typeof module !== 'undefined') module.exports = { lerCSV, csvParaObjetos, lerNumero, montarCardapio };
