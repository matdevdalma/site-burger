// ==========================================================
// CARREGAMENTO — tela de entrada da home
//
// Enquanto os frames da cena 1 baixam, o nome da marca vai
// "enchendo de fogo" de baixo para cima. Quem avisa o progresso
// é o js/sequencia.js (aoProgresso); quem diz "acabou" é o main.js.
//
// Regras para nunca prender ninguém aqui:
//   • no máximo 7s, mesmo se a internet travar
//   • na 2ª visita da mesma sessão, nem aparece (frames já estão no cache)
//   • sem JavaScript, o <noscript> do HTML esconde a tela
//
// Outros scripts esperam o fim por: carregamento.pronto.then(...)
// ==========================================================

window.carregamento = (function () {
  const tela = document.getElementById('carregando');
  const CHAVE = 'johnburgers:carregou';
  let resolver;
  const pronto = new Promise((r) => (resolver = r));

  // sem tela, ou já viu nesta sessão → segue direto
  if (!tela || sessionStorage.getItem(CHAVE)) {
    tela?.remove();
    resolver();
    return { progresso() {}, concluir() {}, pronto };
  }

  document.documentElement.classList.add('carregando-ativo'); // trava a rolagem
  const elPct = tela.querySelector('.carregando-pct');
  const inicio = performance.now();
  const MINIMO = 1100;  // ms: tempo para a animação ser vista (não "piscar")
  const MAXIMO = 7000;  // ms: desiste de esperar e entra assim mesmo

  let alvo = 0;      // progresso real (0 a 1)
  let mostrado = 0;  // progresso desenhado: persegue o alvo suavemente
  let terminou = false;

  // a cada quadro, o número "anda" 10% do caminho que falta → desacelera chegando
  function animar() {
    mostrado += (alvo - mostrado) * 0.1;
    if (alvo - mostrado < 0.002) mostrado = alvo;
    tela.style.setProperty('--p', mostrado.toFixed(4));
    const pct = Math.round(mostrado * 100);
    elPct.textContent = pct;
    tela.setAttribute('aria-valuenow', pct);
    if (!(terminou && mostrado >= 1)) requestAnimationFrame(animar);
    else sair();
  }
  requestAnimationFrame(animar);

  // o brilho de brasa segue o mouse (no celular, fica no centro)
  tela.addEventListener('pointermove', (e) => {
    tela.style.setProperty('--mx', `${(e.clientX / innerWidth) * 100}%`);
    tela.style.setProperty('--my', `${(e.clientY / innerHeight) * 100}%`);
  });

  function progresso(fracao) {
    alvo = Math.max(alvo, Math.min(fracao, 1) * 0.95); // os últimos 5% são do concluir()
  }

  function concluir() {
    if (terminou) return;
    const espera = Math.max(0, MINIMO - (performance.now() - inicio));
    // fontes também contam: o nome não pode trocar de fonte na hora de sair
    Promise.all([document.fonts.ready, new Promise((r) => setTimeout(r, espera))]).then(() => {
      terminou = true;
      alvo = 1;
    });
  }

  function sair() {
    sessionStorage.setItem(CHAVE, '1');
    tela.classList.add('saindo');
    document.documentElement.classList.remove('carregando-ativo');
    resolver(); // libera o título da home e o aviso de estudo
    // remove do HTML quando a animação de saída acabar
    setTimeout(() => tela.remove(), 1200);
  }

  setTimeout(concluir, MAXIMO);
  return { progresso, concluir, pronto };
})();
