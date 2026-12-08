// ==========================================================
// CARDÁPIO
//
// 1. Busca os dados na planilha do Google (js/planilha.js);
//    se não der, usa data/cardapio.json como reserva
// 2. Desenha categorias e itens a partir desses dados
// 3. Busca por texto + aba ativa conforme o scroll
// 4. Sacola salva no localStorage (sobrevive ao recarregar),
//    com adicionais e observação por item
// 5. Horário: aberto/fechado automático (js/horario.js)
// 6. Entrega por km: CEP ou GPS → distância → taxa (js/entrega.js)
// 7. Fechamento: valida o formulário, QR do Pix (js/pix.js)
//    e monta o pedido no WhatsApp
// ==========================================================

// v2: a sacola mudou de formato (agora tem adicionais) → chave nova
const CHAVE_SACOLA = 'johnburgers:sacola:v2';
const CHAVE_CLIENTE = 'johnburgers:cliente';

let LOJA = {};        // dados da loja (taxa, pedido mínimo, WhatsApp)
let CATEGORIAS = [];  // categorias com seus itens
let ITENS = [];       // todos os itens numa lista só (para achar por id)
let ADICIONAIS = [];  // bacon extra, cheddar extra… (aba "adicionais")
let FAIXAS = [];      // tabela de entrega por km (aba "entrega")

// item sem foto na planilha → foto ilustrativa (a mesma para todos)
const FOTO_PADRAO = 'assets/fotos/item-padrao.webp';

const elLista = document.getElementById('lista');
const elCategorias = document.getElementById('categorias');

// formata 38.9 → "R$ 38,90"
const formatarPreco = (valor) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// "Mais pedidos" → "mais-pedidos" (para usar como id/âncora)
const criarSlug = (texto) =>
  texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-');

const acharItem = (id) => ITENS.find((item) => item.id === id);

// Os textos vêm de uma planilha que outra pessoa edita. Se alguém
// digitar <script> ou <img onerror=…> num nome, o innerHTML executaria.
// escapar() troca < > & " ' por códigos que só APARECEM na tela.
const escapar = (texto) =>
  String(texto ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// só aceita foto com link http(s) — evita "javascript:" e afins.
// Aspas, parênteses e espaços viram %xx para não "fecharem" o url('…') do CSS.
const urlSegura = (url) =>
  /^https?:\/\//i.test(url || '') ? url.replace(/["'()\s]/g, encodeURIComponent) : '';

async function buscarDados() {
  if (PLANILHA_ID) {
    try {
      return await carregarDaPlanilha();
    } catch (erro) {
      console.warn('[cardápio] planilha falhou, usando o JSON de reserva:', erro);
    }
  }
  const resposta = await fetch('data/cardapio.json');
  if (!resposta.ok) throw new Error('HTTP ' + resposta.status); // 404, 500…
  return resposta.json();
}

// ---------- 1. CARREGAR DADOS ----------
// async/await: "espere a resposta chegar antes de continuar",
// sem travar a página enquanto isso.
async function carregarCardapio() {
  elLista.innerHTML = '<p class="estado-carregando">Acendendo a grelha…</p>';
  try {
    const dados = await buscarDados();

    LOJA = dados.loja;
    CATEGORIAS = dados.categorias;
    ADICIONAIS = dados.adicionais || [];
    FAIXAS = dados.entrega || [];
    // horário: o da planilha, se o dono preencheu; senão o do js/config.js
    // (o mesmo texto do rodapé → site e cardápio sempre concordam)
    if (!LOJA.abre || !LOJA.fecha) Object.assign(LOJA, { abre: MARCA.abre, fecha: MARCA.fecha, fechadoEm: MARCA.fechadoEm });
    // Marca nos PRÓPRIOS objetos (não em cópias), porque a tela é desenhada
    // a partir de CATEGORIAS e a sacola consulta ITENS: os dois precisam ver o mesmo item.
    CATEGORIAS.forEach((c) => c.itens.forEach((item) => {
      item.categoria = c.nome; // para saber quais adicionais valem
      if (item.disponivel === undefined) item.disponivel = true; // JSON não tem a coluna
    }));
    ITENS = CATEGORIAS.flatMap((c) => c.itens);

    document.getElementById('infoEntrega').textContent = textoEntrega();
    // sem tabela de km na planilha: taxa fixa, então some o "usar localização"
    document.getElementById('usarLocalizacao').hidden = !porKm();
    elFrete.hidden = !porKm();

    renderizarCategorias();
    renderizar();
    observarCategorias();
    restaurarSacola();
    restaurarCliente();
    atualizarHorario();
    setInterval(atualizarHorario, 60 * 1000); // confere de novo a cada minuto
  } catch (erro) {
    console.error('[cardápio]', erro);
    elLista.innerHTML = `
      <div class="estado-erro">
        <p>Não foi possível carregar o cardápio.</p>
        <button type="button" id="tentarDeNovo">Tentar de novo</button>
      </div>`;
    document.getElementById('tentarDeNovo').addEventListener('click', carregarCardapio);
  }
}

// ---------- 2. RENDERIZAÇÃO ----------
function renderizar(filtro = '') {
  const termo = filtro.trim().toLowerCase();

  const html = CATEGORIAS.map((grupo) => {
    const itens = grupo.itens.filter((item) =>
      (item.nome + ' ' + item.desc).toLowerCase().includes(termo)
    );
    if (itens.length === 0) return '';

    return `
      <section class="categoria" id="${criarSlug(grupo.nome)}">
        <h2>${escapar(grupo.nome)}</h2>
        <div class="itens">
          ${itens.map((item) => {
            const nome = escapar(item.nome);
            const foto = urlSegura(item.foto) || FOTO_PADRAO;
            return `
            <article class="item${item.disponivel ? '' : ' esgotado'}">
              <div>
                <h3>${nome}${item.tag ? `<span class="tag">${escapar(item.tag)}</span>` : ''}</h3>
                <p>${escapar(item.desc)}</p>
                <span class="preco">${item.disponivel ? formatarPreco(item.preco) : 'Esgotado'}</span>
              </div>
              <div class="item-foto com-foto" role="img" aria-label="Foto de ${nome}"
                style="background-image:url('${escapar(foto)}')">
                ${item.disponivel ? `<button class="item-add" data-id="${escapar(item.id)}" aria-label="Adicionar ${nome}">+</button>` : ''}
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>`;
  }).join('');

  elLista.innerHTML = html || '<p class="vazio">Nada encontrado. Tente outra palavra.</p>';
}

function renderizarCategorias() {
  elCategorias.innerHTML = CATEGORIAS.map(
    (grupo, i) => `<a href="#${criarSlug(grupo.nome)}" class="${i === 0 ? 'ativa' : ''}">${escapar(grupo.nome)}</a>`
  ).join('');
}

// ---------- 3. ABA ATIVA + BUSCA ----------
let observador;
function observarCategorias() {
  if (observador) observador.disconnect();
  observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      elCategorias.querySelectorAll('a').forEach((a) =>
        a.classList.toggle('ativa', a.getAttribute('href') === '#' + entrada.target.id)
      );
    });
  }, { rootMargin: '-30% 0px -60% 0px' }); // "linha" de detecção perto do topo
  document.querySelectorAll('.categoria').forEach((sec) => observador.observe(sec));
}

document.getElementById('busca').addEventListener('input', (e) => {
  renderizar(e.target.value);
  observarCategorias();
});

// ---------- 4. SACOLA (com localStorage) ----------
// Cada LINHA da sacola é um item + suas escolhas. "The John com bacon"
// e "The John puro" são linhas diferentes; repetir a mesma combinação
// só aumenta a quantidade.
// sacola = [{ id: 'the-john', qtd: 2, adicionais: ['ad-bacon-extra'], obs: 'sem cebola' }]
let sacola = [];

const acharAdicional = (id) => ADICIONAIS.find((a) => a.id === id);

// adicionais que valem para o item: os da categoria dele, ou os "para todas"
const adicionaisDoItem = (item) =>
  ADICIONAIS.filter((a) => a.categorias.length === 0 || a.categorias.includes(item.categoria));

// preço de UMA unidade da linha = item + adicionais escolhidos.
// Sempre recalculado a partir do cardápio atual: o preço nunca vem do localStorage.
const precoUnitario = (linha) =>
  acharItem(linha.id).preco +
  linha.adicionais.reduce((soma, id) => soma + acharAdicional(id).preco, 0);

function salvarSacola() {
  // localStorage só guarda TEXTO → JSON.stringify transforma o objeto em texto
  localStorage.setItem(CHAVE_SACOLA, JSON.stringify(sacola));
}

function restaurarSacola() {
  try {
    const salva = JSON.parse(localStorage.getItem(CHAVE_SACOLA));
    // descarta o que saiu do cardápio ou esgotou desde a última visita
    sacola = (Array.isArray(salva) ? salva : [])
      .filter((l) => acharItem(l.id)?.disponivel && l.qtd > 0)
      .map((l) => ({
        id: l.id,
        qtd: Math.min(Math.floor(l.qtd), 99),
        adicionais: (l.adicionais || []).filter(acharAdicional),
        obs: String(l.obs || '').slice(0, 140),
      }));
  } catch {
    sacola = []; // texto corrompido? começa do zero
  }
  atualizarSacola();
}

function adicionarNaSacola(id, adicionais = [], obs = '', qtd = 1) {
  const ordenados = [...adicionais].sort();
  const igual = sacola.find((l) =>
    l.id === id && l.obs === obs && l.adicionais.join() === ordenados.join());
  if (igual) igual.qtd += qtd;
  else sacola.push({ id, qtd, adicionais: ordenados, obs });
  salvarSacola();
  atualizarSacola();
}

function alterarQtd(indice, delta) {
  sacola[indice].qtd += delta;
  if (sacola[indice].qtd <= 0) sacola.splice(indice, 1); // tira a linha
  salvarSacola();
  atualizarSacola();
}

function ehRetirada() {
  return document.querySelector('[name="tipo"]:checked').value === 'retirada';
}

// toda a matemática do pedido num lugar só
function calcularTotais() {
  const qtd = sacola.reduce((soma, l) => soma + l.qtd, 0);
  const subtotal = sacola.reduce((soma, l) => soma + l.qtd * precoUnitario(l), 0);
  let entrega = 0;
  if (!ehRetirada() && qtd > 0) {
    // por km: só cobra depois de calcular; antes disso, mostra "informe o CEP"
    entrega = porKm() ? (frete?.ok ? frete.taxa : 0) : LOJA.taxaEntrega;
  }
  return { qtd, subtotal, entrega, total: subtotal + entrega };
}

// "Bacon extra, Cheddar extra"
const nomesAdicionais = (linha) => linha.adicionais.map((id) => acharAdicional(id).nome).join(', ');

function atualizarSacola() {
  const { qtd, subtotal, entrega, total } = calcularTotais();

  document.getElementById('barraSacola').hidden = qtd === 0;
  document.getElementById('sacolaQtd').textContent = `${qtd} ${qtd === 1 ? 'item' : 'itens'}`;
  document.getElementById('sacolaTotal').textContent = formatarPreco(subtotal);

  document.getElementById('resumoSubtotal').textContent = formatarPreco(subtotal);
  document.getElementById('resumoEntrega').textContent = textoResumoEntrega(entrega);
  document.getElementById('gavetaTotal').textContent = formatarPreco(total);

  // pedido mínimo: explica quanto falta
  const falta = LOJA.pedidoMinimo - subtotal;
  const aviso = document.getElementById('avisoMinimo');
  aviso.hidden = falta <= 0;
  aviso.textContent = `Pedido mínimo de ${formatarPreco(LOJA.pedidoMinimo)} — faltam ${formatarPreco(Math.max(falta, 0))}.`;
  // o botão só libera com pedido mínimo atingido, loja aberta e endereço dentro da área
  const foraDaArea = !ehRetirada() && frete && !frete.ok;
  document.getElementById('finalizar').disabled = falta > 0 || !lojaAberta || foraDaArea;

  document.getElementById('itensSacola').innerHTML = sacola.map((linha, i) => {
    const item = acharItem(linha.id);
    const extras = linha.adicionais.length ? `<small class="linha-extra">+ ${escapar(nomesAdicionais(linha))}</small>` : '';
    const obs = linha.obs ? `<small class="linha-extra">Obs.: ${escapar(linha.obs)}</small>` : '';
    return `
      <li>
        <div><strong>${escapar(item.nome)}</strong>${extras}${obs}<small>${formatarPreco(precoUnitario(linha) * linha.qtd)}</small></div>
        <div class="qtd">
          <button type="button" data-menos="${i}" aria-label="Remover um ${escapar(item.nome)}">−</button>
          <span>${linha.qtd}</span>
          <button type="button" data-mais="${i}" aria-label="Adicionar um ${escapar(item.nome)}">+</button>
        </div>
      </li>`;
  }).join('');

  atualizarPix(total);
  if (qtd === 0) fecharGaveta();
}

// "delegação de eventos": um único listener no container pega
// cliques em botões que foram criados depois pelo innerHTML.
// Item com adicionais → abre o "personalizar"; sem → vai direto.
elLista.addEventListener('click', (e) => {
  const botao = e.target.closest('.item-add');
  if (!botao) return;
  const item = acharItem(botao.dataset.id);
  if (adicionaisDoItem(item).length) abrirPersonalizar(item);
  else adicionarNaSacola(item.id);
});

document.getElementById('itensSacola').addEventListener('click', (e) => {
  const { mais, menos } = e.target.dataset;
  if (mais !== undefined) alterarQtd(Number(mais), 1);
  if (menos !== undefined) alterarQtd(Number(menos), -1);
});

const gaveta = document.getElementById('gaveta');
function abrirGaveta() {
  gaveta.hidden = false;
  document.getElementById('pedidoStatus').textContent = '';
}
function fecharGaveta() { gaveta.hidden = true; }

document.getElementById('barraSacola').addEventListener('click', abrirGaveta);
document.getElementById('fecharSacola').addEventListener('click', fecharGaveta);
gaveta.addEventListener('click', (e) => { if (e.target === gaveta) fecharGaveta(); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!modal.hidden) fecharPersonalizar(); // fecha o que está por cima primeiro
  else fecharGaveta();
});

// ---------- PERSONALIZAR ITEM (adicionais + observação) ----------
const modal = document.getElementById('modalItem');
const formItem = document.getElementById('formItem');
let itemAberto = null;
let qtdModal = 1;

function abrirPersonalizar(item) {
  itemAberto = item;
  qtdModal = 1;
  document.getElementById('modalTitulo').textContent = item.nome; // textContent: não interpreta HTML
  document.getElementById('modalDesc').textContent = item.desc;
  document.getElementById('modalAdicionais').innerHTML = adicionaisDoItem(item).map((a) => `
    <label class="opcao">
      <input type="checkbox" name="adicional" value="${escapar(a.id)}">
      <span>${escapar(a.nome)}</span>
      <small>+ ${formatarPreco(a.preco)}</small>
    </label>`).join('');
  formItem.elements.obsItem.value = '';
  atualizarModal();
  modal.hidden = false;
  formItem.querySelector('input, textarea').focus();
}

function fecharPersonalizar() { modal.hidden = true; itemAberto = null; }

const adicionaisMarcados = () =>
  [...formItem.querySelectorAll('[name="adicional"]:checked')].map((c) => c.value);

// o botão mostra o preço já com adicionais × quantidade
function atualizarModal() {
  const unidade = precoUnitario({ id: itemAberto.id, adicionais: adicionaisMarcados() });
  document.getElementById('modalQtd').textContent = qtdModal;
  document.getElementById('modalAdicionar').textContent = `Adicionar · ${formatarPreco(unidade * qtdModal)}`;
}

formItem.addEventListener('change', atualizarModal);
document.getElementById('modalMenos').addEventListener('click', () => { qtdModal = Math.max(1, qtdModal - 1); atualizarModal(); });
document.getElementById('modalMais').addEventListener('click', () => { qtdModal = Math.min(99, qtdModal + 1); atualizarModal(); });
document.getElementById('fecharModal').addEventListener('click', fecharPersonalizar);
modal.addEventListener('click', (e) => { if (e.target === modal) fecharPersonalizar(); });

formItem.addEventListener('submit', (e) => {
  e.preventDefault();
  const obs = formItem.elements.obsItem.value.trim().slice(0, 140);
  adicionarNaSacola(itemAberto.id, adicionaisMarcados(), obs, qtdModal);
  fecharPersonalizar();
});

// ---------- 5. HORÁRIO ----------
let lojaAberta = true;

function atualizarHorario() {
  const situacao = situacaoLoja(LOJA);
  lojaAberta = situacao.aberta;

  const status = document.getElementById('statusLoja');
  status.classList.toggle('fechado', !lojaAberta);
  status.textContent = lojaAberta
    ? (situacao.ate !== undefined ? `● Aberto até ${mostrarHora(situacao.ate)}` : '● Aberto agora')
    : `● Fechado${situacao.abre ? ` · abre ${situacao.abre}` : ''}`;

  // fechado: dá para olhar e montar a sacola, mas não enviar
  const aviso = document.getElementById('avisoFechado');
  aviso.hidden = lojaAberta;
  aviso.textContent = `Estamos fechados agora${situacao.abre ? ` — abrimos ${situacao.abre}` : ''}. Sua sacola fica guardada.`;
  atualizarSacola();
}

const formPedido = document.getElementById('formPedido');

// ---------- 6. ENTREGA POR KM ----------
// frete = { ok, taxa, km, coords, gps } depois de calcular; null antes.
let frete = null;
let pedidoDeFrete = 0; // cada cálculo ganha um número: resposta atrasada de um CEP antigo é ignorada

const porKm = () => entregaPorKm(LOJA, FAIXAS);
const elFrete = document.getElementById('freteStatus');

function textoEntrega() {
  if (porKm()) return `Entrega a partir de ${formatarPreco(FAIXAS[0].taxa)} · até ${FAIXAS.at(-1).km} km`;
  return LOJA.taxaEntrega ? `Entrega ${formatarPreco(LOJA.taxaEntrega)}` : 'Entrega grátis';
}

function textoResumoEntrega(valor) {
  if (ehRetirada()) return 'Grátis';
  if (porKm() && !frete) return 'Informe o CEP';
  if (frete && !frete.ok) return 'Fora da área';
  return valor ? formatarPreco(valor) : 'Grátis';
}

function mostrarFrete(texto, tipo = '') {
  elFrete.textContent = texto;
  elFrete.className = `frete-status largo ${tipo}`;
}

// recebe as coordenadas do cliente e aplica a tabela
function aplicarFrete(coords, gps = false) {
  const km = distanciaRua({ lat: LOJA.lat, lng: LOJA.lng }, coords);
  frete = { ...taxaPorDistancia(km, FAIXAS), coords, gps };
  const kmTexto = km.toLocaleString('pt-BR');
  if (frete.ok) mostrarFrete(`≈ ${kmTexto} km da loja · entrega ${formatarPreco(frete.taxa)}`, 'ok');
  else mostrarFrete(`≈ ${kmTexto} km: fora da nossa área (até ${frete.raio} km). Que tal retirar na loja?`, 'erro');
  atualizarSacola();
}

function preencherSeVazio(campo, valor) {
  const el = formPedido.elements[campo];
  if (valor && !el.value.trim()) el.value = valor;
}

async function calcularPorCep(cep) {
  if (!porKm()) return;
  const meu = ++pedidoDeFrete;
  frete = null;
  mostrarFrete('Procurando o CEP…');
  atualizarSacola();
  try {
    const endereco = await buscarCep(cep);
    if (meu !== pedidoDeFrete) return;
    preencherSeVazio('rua', endereco.rua);
    preencherSeVazio('bairro', endereco.bairro);
    mostrarFrete('Calculando a distância…');
    const coords = await buscarCoordenadas(endereco);
    if (meu !== pedidoDeFrete) return;
    aplicarFrete(coords);
  } catch (erro) {
    if (meu !== pedidoDeFrete) return;
    mostrarFrete(`${erro.message} Tente "Usar minha localização".`, 'erro');
  }
}

document.getElementById('usarLocalizacao').addEventListener('click', async (e) => {
  if (!porKm()) return;
  const botao = e.currentTarget;
  const meu = ++pedidoDeFrete;
  botao.disabled = true;
  mostrarFrete('Pegando sua localização…');
  try {
    const coords = await pegarLocalizacao();
    if (meu !== pedidoDeFrete) return;
    aplicarFrete(coords, true);
    // bônus: preenche rua/bairro/CEP pelo ponto do mapa (se der)
    const endereco = await buscarEndereco(coords).catch(() => ({}));
    ['rua', 'numero', 'bairro'].forEach((c) => preencherSeVazio(c, endereco[c]));
    if (endereco.cep?.length === 8) preencherSeVazio('cep', `${endereco.cep.slice(0, 5)}-${endereco.cep.slice(5)}`);
  } catch (erro) {
    if (meu === pedidoDeFrete) mostrarFrete(erro.message + ' Digite o CEP.', 'erro');
  } finally {
    botao.disabled = false;
  }
});

// CEP completo (8 números) → calcula na hora; apagou → volta ao início
formPedido.addEventListener('input', (e) => {
  if (e.target.name !== 'cep') return;
  const digitos = e.target.value.replace(/\D/g, '');
  if (digitos.length === 8) calcularPorCep(digitos);
  else if (frete && !frete.gps) {
    frete = null;
    mostrarFrete('Informe o CEP ou use sua localização para calcular a entrega.');
    atualizarSacola();
  }
});

// ---------- 7. FECHAMENTO DO PEDIDO ----------
const pagandoComPix = () => formPedido.elements.pagamento.value === 'Pix' && LOJA.chavePix;

// entrega × retirada: mostra/esconde endereço e recalcula a taxa
formPedido.addEventListener('change', (e) => {
  if (e.target.name === 'tipo') {
    document.getElementById('blocoEndereco').hidden = ehRetirada();
    atualizarSacola();
  }
  if (e.target.name === 'pagamento') {
    document.getElementById('blocoTroco').hidden = e.target.value !== 'Dinheiro';
    atualizarSacola(); // atualizarPix mostra/esconde o bloco do Pix
  }
});

// QR Code + copia-e-cola com o VALOR do pedido (o cliente só confirma no banco)
let codigoPix = '';
function atualizarPix(total) {
  const bloco = document.getElementById('blocoPix');
  bloco.hidden = !pagandoComPix() || total <= 0;
  if (bloco.hidden) return;

  codigoPix = gerarPix({ chave: LOJA.chavePix, nome: LOJA.nome, cidade: LOJA.cidade || 'Brasil', valor: total });
  document.getElementById('codigoPix').textContent = codigoPix;
  document.getElementById('chavePix').textContent = LOJA.chavePix;
  document.getElementById('valorPix').textContent = formatarPreco(total);

  // qrcode() vem da biblioteca no CDN; se não carregou, fica só o copia-e-cola
  const elQr = document.getElementById('qrPix');
  if (typeof qrcode === 'function') {
    const qr = qrcode(0, 'M'); // 0 = tamanho automático, M = correção de erro média
    qr.addData(codigoPix);
    qr.make();
    elQr.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  } else {
    elQr.innerHTML = '';
  }
}

// copia o Pix copia-e-cola para a área de transferência
document.getElementById('copiarPix').addEventListener('click', async (e) => {
  try {
    await navigator.clipboard.writeText(codigoPix);
    e.target.textContent = 'Copiado ✓';
  } catch {
    e.target.textContent = 'Selecione e copie';
  }
  setTimeout(() => { e.target.textContent = 'Copiar código'; }, 2000);
});

// lembra nome/telefone/endereço para o próximo pedido
const CAMPOS_LEMBRADOS = ['nome', 'telefone', 'cep', 'rua', 'numero', 'bairro', 'complemento'];

function salvarCliente(dados) {
  const cliente = Object.fromEntries(CAMPOS_LEMBRADOS.map((c) => [c, dados[c] || '']));
  localStorage.setItem(CHAVE_CLIENTE, JSON.stringify(cliente));
}

function restaurarCliente() {
  try {
    const cliente = JSON.parse(localStorage.getItem(CHAVE_CLIENTE)) || {};
    CAMPOS_LEMBRADOS.forEach((c) => { if (cliente[c]) formPedido.elements[c].value = cliente[c]; });
    // CEP do último pedido → já recalcula a entrega
    if (cliente.cep) calcularPorCep(cliente.cep);
  } catch { /* nada salvo ainda */ }
}

// monta o texto do pedido. *texto* = negrito no WhatsApp
function montarMensagem(dados) {
  const { subtotal, entrega, total } = calcularTotais();
  const linhas = [`*Novo pedido — ${LOJA.nome}*`, ''];

  sacola.forEach((linha) => {
    const item = acharItem(linha.id);
    linhas.push(`${linha.qtd}x ${item.nome} — ${formatarPreco(precoUnitario(linha) * linha.qtd)}`);
    if (linha.adicionais.length) linhas.push(`   + ${nomesAdicionais(linha)}`);
    if (linha.obs) linhas.push(`   _${linha.obs}_`); // _texto_ = itálico no WhatsApp
  });

  linhas.push('', `Subtotal: ${formatarPreco(subtotal)}`);
  if (entrega) linhas.push(`Entrega${frete?.ok ? ` (≈ ${frete.km.toLocaleString('pt-BR')} km)` : ''}: ${formatarPreco(entrega)}`);
  linhas.push(`*Total: ${formatarPreco(total)}*`, '');

  linhas.push(`*Cliente:* ${dados.nome.trim()}`, `*WhatsApp:* ${dados.telefone}`);

  if (dados.tipo === 'retirada') {
    linhas.push('*Retirada na loja*');
  } else {
    const compl = dados.complemento.trim() ? ` (${dados.complemento.trim()})` : '';
    const cep = dados.cep ? ` — CEP ${dados.cep}` : '';
    linhas.push(`*Entregar em:* ${dados.rua.trim()}, ${dados.numero.trim()} — ${dados.bairro.trim()}${compl}${cep}`);
    // veio do GPS: manda o ponto no mapa (ajuda o entregador)
    if (frete?.gps) linhas.push(`*Localização:* https://maps.google.com/?q=${frete.coords.lat.toFixed(6)},${frete.coords.lng.toFixed(6)}`);
  }

  let pagamento = dados.pagamento;
  if (pagamento === 'Dinheiro' && dados.troco) pagamento += ` (troco para R$ ${dados.troco})`;
  if (pagamento === 'Pix' && LOJA.chavePix) pagamento += ' (QR com o valor — vou enviar o comprovante aqui)';
  linhas.push(`*Pagamento:* ${pagamento}`);

  if (dados.obs.trim()) linhas.push(`*Obs.:* ${dados.obs.trim()}`);

  return linhas.join('\n');
}

// ativarValidacao vem do js/form.js — só chama a função se estiver tudo válido
ativarValidacao(formPedido, (dados) => {
  // entrega por km precisa da distância antes de enviar
  if (!ehRetirada() && porKm() && !frete?.ok) {
    mostrarFrete(frete ? elFrete.textContent : 'Calcule a entrega: digite o CEP ou use sua localização.', 'erro');
    formPedido.elements.cep.focus();
    return;
  }
  salvarCliente(dados);

  // wa.me abre o WhatsApp (app ou web) com a mensagem pronta.
  // encodeURIComponent troca espaços, acentos e quebras de linha por códigos de URL.
  // Sem número configurado, o WhatsApp pede para escolher o contato.
  const texto = encodeURIComponent(montarMensagem(dados));
  const url = LOJA.whatsapp ? `https://wa.me/${LOJA.whatsapp}?text=${texto}` : `https://wa.me/?text=${texto}`;
  window.open(url, '_blank', 'noopener');

  // pedido enviado: esvazia a sacola, mantendo os dados do cliente
  sacola = [];
  salvarSacola();
  formPedido.elements.obs.value = '';
  document.getElementById('pedidoStatus').textContent = 'Pedido montado! Confira e envie no WhatsApp.';
  setTimeout(atualizarSacola, 2500); // dá tempo de ler a mensagem antes de fechar
});

// ---------- INÍCIO ----------
carregarCardapio();
