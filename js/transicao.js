// ==========================================================
// TRANSIÇÃO ENTRE PÁGINAS — "carrossel" de abas
//
// Quem anima é o NAVEGADOR (View Transitions API, ligada no CSS
// com @view-transition). Ele tira uma "foto" da página antiga,
// carrega a nova e anima as duas. Este script só decide a DIREÇÃO:
// aba mais à direita → desliza para a esquerda (avançar), e vice-versa.
//
// Roda no <head> (antes de desenhar a página) para a direção já
// estar marcada quando a animação começar.
// Navegador sem suporte (ex.: Firefox): troca de página normal.
// ==========================================================

(function () {
  // ordem das abas = ordem do "carrossel"
  const ORDEM = ['index.html', 'cardapio.html', 'historia.html', 'lojas.html', 'trabalhe-conosco.html', 'privacidade.html', 'projeto.html'];
  const CHAVE = 'johnburgers:direcao';

  // "/site/lojas.html" → posição 3 ("/" sozinho = index.html)
  const posicao = (caminho) => ORDEM.indexOf(caminho.split('/').pop() || 'index.html');

  // ---------- 1. NA PÁGINA NOVA: aplica a direção ----------
  let direcao = sessionStorage.getItem(CHAVE);
  sessionStorage.removeItem(CHAVE);

  // botão voltar/avançar do navegador não passa pelo clique:
  // a Navigation API (quando existe) diz de onde viemos
  const de = window.navigation?.activation?.from?.url;
  if (!direcao && de) {
    const a = posicao(new URL(de).pathname);
    const b = posicao(location.pathname);
    if (a >= 0 && b >= 0 && a !== b) direcao = b > a ? 'avancar' : 'voltar';
  }

  // o CSS usa html[data-direcao="..."] para escolher a animação
  if (direcao) document.documentElement.dataset.direcao = direcao;

  // ---------- 2. NA PÁGINA ATUAL: anota a direção do próximo clique ----------
  // "true" no final = fase de captura: pega o clique antes de qualquer outro script
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link || link.target === '_blank' || link.origin !== location.origin) return;
    const atual = posicao(location.pathname);
    const destino = posicao(link.pathname);
    if (atual < 0 || destino < 0 || atual === destino) return;
    sessionStorage.setItem(CHAVE, destino > atual ? 'avancar' : 'voltar');
  }, true);
})();
