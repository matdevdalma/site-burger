// ==========================================================
// CARDÁPIO
//
// 1. Busca os dados em data/cardapio.json (fetch) — como numa API
// 2. Desenha categorias e itens a partir desses dados
// 3. Busca por texto + aba ativa conforme o scroll
// 4. Sacola salva no localStorage (sobrevive ao recarregar)
// 5. Fechamento: valida o formulário e monta o pedido no WhatsApp
// ==========================================================

const CHAVE_SACOLA = 'johnburgers:sacola';
const CHAVE_CLIENTE = 'johnburgers:cliente';

let LOJA = {};        // dados da loja (taxa, pedido mínimo, WhatsApp)
let CATEGORIAS = [];  // categorias com seus itens
let ITENS = [];       // todos os itens numa lista só (para achar por id)

const elLista = document.getElementById('lista');
const elCategorias = document.getElementById('categorias');

// formata 38.9 → "R$ 38,90"
const formatarPreco = (valor) =>
  valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// "Mais pedidos" → "mais-pedidos" (para usar como id/âncora)
const criarSlug = (texto) =>
  texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-');

const acharItem = (id) => ITENS.find((item) => item.id === id);

// ---------- 1. CARREGAR DADOS ----------
// async/await: "espere a resposta chegar antes de continuar",
// sem travar a página enquanto isso.
async function carregarCardapio() {
  elLista.innerHTML = '<p class="estado-carregando">Acendendo a grelha…</p>';
  try {
    const resposta = await fetch('data/cardapio.json');
    if (!resposta.ok) throw new Error('HTTP ' + resposta.status); // 404, 500…
    const dados = await resposta.json();

    LOJA = dados.loja;
    CATEGORIAS = dados.categorias;
    ITENS = CATEGORIAS.flatMap((c) => c.itens);

    renderizarCategorias();
    renderizar();
    observarCategorias();
    restaurarSacola();
    restaurarCliente();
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
        <h2>${grupo.nome}</h2>
        <div class="itens">
          ${itens.map((item) => `
            <article class="item">
              <div>
                <h3>${item.nome}${item.tag ? `<span class="tag">${item.tag}</span>` : ''}</h3>
                <p>${item.desc}</p>
                <span class="preco">${formatarPreco(item.preco)}</span>
              </div>
              <div class="item-foto" role="img" aria-label="Foto de ${item.nome} (placeholder)">
                <button class="item-add" data-id="${item.id}" aria-label="Adicionar ${item.nome}">+</button>
              </div>
            </article>`).join('')}
        </div>
      </section>`;
  }).join('');

  elLista.innerHTML = html || '<p class="vazio">Nada encontrado. Tente outra palavra.</p>';
}

function renderizarCategorias() {
  elCategorias.innerHTML = CATEGORIAS.map(
    (grupo, i) => `<a href="#${criarSlug(grupo.nome)}" class="${i === 0 ? 'ativa' : ''}">${grupo.nome}</a>`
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
// sacola = { john: 2, fritas: 1 }  (id do item → quantidade)
let sacola = {};

function salvarSacola() {
  // localStorage só guarda TEXTO → JSON.stringify transforma o objeto em texto
  localStorage.setItem(CHAVE_SACOLA, JSON.stringify(sacola));
}

function restaurarSacola() {
  try {
    const salva = JSON.parse(localStorage.getItem(CHAVE_SACOLA)) || {};
    // descarta itens que não existem mais no cardápio (ex.: saíram do JSON)
    sacola = Object.fromEntries(
      Object.entries(salva).filter(([id, qtd]) => acharItem(id) && qtd > 0)
    );
  } catch {
    sacola = {}; // texto corrompido? começa do zero
  }
  atualizarSacola();
}

function alterarQtd(id, delta) {
  sacola[id] = (sacola[id] || 0) + delta;
  if (sacola[id] <= 0) delete sacola[id];
  salvarSacola();
  atualizarSacola();
}

function ehRetirada() {
  return document.querySelector('[name="tipo"]:checked').value === 'retirada';
}

// toda a matemática do pedido num lugar só
function calcularTotais() {
  const ids = Object.keys(sacola);
  const qtd = ids.reduce((soma, id) => soma + sacola[id], 0);
  const subtotal = ids.reduce((soma, id) => soma + sacola[id] * acharItem(id).preco, 0);
  const entrega = ehRetirada() || qtd === 0 ? 0 : LOJA.taxaEntrega;
  return { ids, qtd, subtotal, entrega, total: subtotal + entrega };
}

function atualizarSacola() {
  const { ids, qtd, subtotal, entrega, total } = calcularTotais();

  document.getElementById('barraSacola').hidden = qtd === 0;
  document.getElementById('sacolaQtd').textContent = `${qtd} ${qtd === 1 ? 'item' : 'itens'}`;
  document.getElementById('sacolaTotal').textContent = formatarPreco(subtotal);

  document.getElementById('resumoSubtotal').textContent = formatarPreco(subtotal);
  document.getElementById('resumoEntrega').textContent = entrega ? formatarPreco(entrega) : 'Grátis';
  document.getElementById('gavetaTotal').textContent = formatarPreco(total);

  // pedido mínimo: bloqueia o botão e explica quanto falta
  const falta = LOJA.pedidoMinimo - subtotal;
  const aviso = document.getElementById('avisoMinimo');
  aviso.hidden = falta <= 0;
  aviso.textContent = `Pedido mínimo de ${formatarPreco(LOJA.pedidoMinimo)} — faltam ${formatarPreco(Math.max(falta, 0))}.`;
  document.getElementById('finalizar').disabled = falta > 0;

  document.getElementById('itensSacola').innerHTML = ids.map((id) => {
    const item = acharItem(id);
    return `
      <li>
        <div><strong>${item.nome}</strong><br><small>${formatarPreco(item.preco * sacola[id])}</small></div>
        <div class="qtd">
          <button type="button" data-menos="${id}" aria-label="Remover um ${item.nome}">−</button>
          <span>${sacola[id]}</span>
          <button type="button" data-mais="${id}" aria-label="Adicionar um ${item.nome}">+</button>
        </div>
      </li>`;
  }).join('');

  if (qtd === 0) fecharGaveta();
}

// "delegação de eventos": um único listener no container pega
// cliques em botões que foram criados depois pelo innerHTML
elLista.addEventListener('click', (e) => {
  const botao = e.target.closest('.item-add');
  if (botao) alterarQtd(botao.dataset.id, 1);
});

document.getElementById('itensSacola').addEventListener('click', (e) => {
  if (e.target.dataset.mais) alterarQtd(e.target.dataset.mais, 1);
  if (e.target.dataset.menos) alterarQtd(e.target.dataset.menos, -1);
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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharGaveta(); });

// ---------- 5. FECHAMENTO DO PEDIDO ----------
const formPedido = document.getElementById('formPedido');

// entrega × retirada: mostra/esconde endereço e recalcula a taxa
formPedido.addEventListener('change', (e) => {
  if (e.target.name === 'tipo') {
    document.getElementById('blocoEndereco').hidden = ehRetirada();
    atualizarSacola();
  }
  if (e.target.name === 'pagamento') {
    document.getElementById('blocoTroco').hidden = e.target.value !== 'Dinheiro';
  }
});

// lembra nome/telefone/endereço para o próximo pedido
const CAMPOS_LEMBRADOS = ['nome', 'telefone', 'rua', 'numero', 'bairro', 'complemento'];

function salvarCliente(dados) {
  const cliente = Object.fromEntries(CAMPOS_LEMBRADOS.map((c) => [c, dados[c] || '']));
  localStorage.setItem(CHAVE_CLIENTE, JSON.stringify(cliente));
}

function restaurarCliente() {
  try {
    const cliente = JSON.parse(localStorage.getItem(CHAVE_CLIENTE)) || {};
    CAMPOS_LEMBRADOS.forEach((c) => { if (cliente[c]) formPedido.elements[c].value = cliente[c]; });
  } catch { /* nada salvo ainda */ }
}

// monta o texto do pedido. *texto* = negrito no WhatsApp
function montarMensagem(dados) {
  const { ids, subtotal, entrega, total } = calcularTotais();
  const linhas = [`*Novo pedido — ${LOJA.nome}*`, ''];

  ids.forEach((id) => {
    const item = acharItem(id);
    linhas.push(`${sacola[id]}x ${item.nome} — ${formatarPreco(item.preco * sacola[id])}`);
  });

  linhas.push('', `Subtotal: ${formatarPreco(subtotal)}`);
  if (entrega) linhas.push(`Entrega: ${formatarPreco(entrega)}`);
  linhas.push(`*Total: ${formatarPreco(total)}*`, '');

  linhas.push(`*Cliente:* ${dados.nome.trim()}`, `*WhatsApp:* ${dados.telefone}`);

  if (dados.tipo === 'retirada') {
    linhas.push('*Retirada na loja*');
  } else {
    const compl = dados.complemento.trim() ? ` (${dados.complemento.trim()})` : '';
    linhas.push(`*Entregar em:* ${dados.rua.trim()}, ${dados.numero.trim()} — ${dados.bairro.trim()}${compl}`);
  }

  let pagamento = dados.pagamento;
  if (pagamento === 'Dinheiro' && dados.troco) pagamento += ` (troco para R$ ${dados.troco})`;
  linhas.push(`*Pagamento:* ${pagamento}`);

  if (dados.obs.trim()) linhas.push(`*Obs.:* ${dados.obs.trim()}`);

  return linhas.join('\n');
}

// ativarValidacao vem do js/form.js — só chama a função se estiver tudo válido
ativarValidacao(formPedido, (dados) => {
  salvarCliente(dados);

  // wa.me abre o WhatsApp (app ou web) com a mensagem pronta.
  // encodeURIComponent troca espaços, acentos e quebras de linha por códigos de URL.
  // Sem número configurado, o WhatsApp pede para escolher o contato.
  const texto = encodeURIComponent(montarMensagem(dados));
  const url = LOJA.whatsapp ? `https://wa.me/${LOJA.whatsapp}?text=${texto}` : `https://wa.me/?text=${texto}`;
  window.open(url, '_blank', 'noopener');

  // pedido enviado: esvazia a sacola, mantendo os dados do cliente
  sacola = {};
  salvarSacola();
  formPedido.elements.obs.value = '';
  document.getElementById('pedidoStatus').textContent = 'Pedido montado! Confira e envie no WhatsApp.';
  setTimeout(atualizarSacola, 2500); // dá tempo de ler a mensagem antes de fechar
});

// ---------- INÍCIO ----------
carregarCardapio();
