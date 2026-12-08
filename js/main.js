// ==========================================================
// MAIN — animações da home
//
// 1. Fogo (canvas)
// 2. Rolagem suave (Lenis) — só desktop
// 3. Revelação do título
// 4. Cena 1: o burger virando (filme ou desenho)
// 5. Cena 2: o blend na fumaça (palavras + números)
// 6. Letreiro entre as cenas 1 e 2
// (foguinhos de fundo: js/foguinhos.js, compartilhado por todas as páginas)
// 8. Carrossel no mobile (bolinhas)
// ==========================================================

gsap.registerPlugin(ScrollTrigger);

const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ehMobile = matchMedia('(max-width: 768px)').matches;

// ---------- 1. FOGO ----------
const fogo = criarFogo(document.getElementById('fogo'), {
  max: ehMobile ? 120 : 260, // menos partículas no celular
  alcance: ehMobile ? 1 : 0.8,
  reduzir: reduzirMovimento,
});

// ---------- 2. ROLAGEM SUAVE ----------
if (!ehMobile && !reduzirMovimento) {
  const lenis = new Lenis();
  lenis.stop();                                      // parada enquanto a tela de carregamento está na frente
  carregamento.pronto.then(() => lenis.start());
  lenis.on('scroll', ScrollTrigger.update);         // avisa o ScrollTrigger a cada rolagem
  gsap.ticker.add((t) => lenis.raf(t * 1000));       // Lenis anda no mesmo "relógio" do GSAP
  gsap.ticker.lagSmoothing(0);
}

// ---------- 3. REVELAÇÃO DO TÍTULO ----------
// cada palavra está dentro de uma .linha com overflow:hidden;
// começa 100% para baixo (escondida) e sobe para o lugar.
// Só começa quando a tela de carregamento sai (senão acontece escondido atrás dela)
if (!reduzirMovimento) {
  const revelar = gsap.timeline({ paused: true, delay: 0.2 })
    .from('.titulo-hero .linha > span', { yPercent: 110, duration: 1.1, stagger: 0.12, ease: 'power4.out' })
    .from('.cena-grill .revelar', { opacity: 0, y: 20, duration: 0.8, stagger: 0.1 }, '-=0.6');
  carregamento.pronto.then(() => revelar.play());
}

// ---------- 4. CENA 1: A VIRADA ----------
// Uma timeline descreve a "coreografia". Depois decidimos QUEM controla
// o tempo dela: o scroll (desktop) ou um loop automático (mobile).
function criarTimelineVirada() {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });

  tl.fromTo('.espatula', { xPercent: 110, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 1 }) // entra por baixo
    .to(['.burger', '.espatula'], { y: -70, duration: 0.6 })                                         // levanta junto
    .to('.burger', { rotateX: 180, y: -170, duration: 1, ease: 'power1.inOut' })                     // gira no ar
    .to('.espatula', { y: -30, rotation: -8, duration: 0.5 }, '<')
    .to('.burger', { y: 0, duration: 0.5, ease: 'bounce.out' })                                      // cai na grelha
    .to(fogo.estado, { intensidade: 1.9, duration: 0.25 }, '<0.2')                                   // labareda!
    .to(fogo.estado, { intensidade: 1, duration: 0.9 })
    .to('.espatula', { xPercent: 110, y: 0, rotation: 0, opacity: 0, duration: 0.8 }, '<');

  return tl;
}

// ---------- 5. CENA 2: O BLEND NA FUMAÇA ----------
// Desktop: a cena trava e o scroll conta uma pequena história:
//   palavras saem da fumaça (e ficam) → 180g → 400°C → 26 anos
// Tudo numa timeline de "10 unidades de tempo"; o filme corre por baixo.
function criarTimelineBlend(filme) {
  document.getElementById('cena2').classList.add('animada');
  const numeros = gsap.utils.toArray('#cena2 .numeros li');
  gsap.set(numeros, { yPercent: -50 }); // centraliza os números na linha de 38%

  const tl = gsap.timeline({ paused: true });

  if (filme) tl.add(filme.criarAnimacao({ duration: 10 }), 0); // fumaça do começo ao fim

  tl.from('#cena2 .rotulo', { opacity: 0, y: 20, duration: 0.6 }, 0.2)
    // cada palavra nasce borrada e transparente, como se saísse da fumaça
    .from('#cena2 .palavra', { opacity: 0, y: 40, filter: 'blur(12px)', stagger: 0.35, duration: 1, ease: 'power2.out' }, 0.4)
    .from('#cena2 .blend-texto p', { opacity: 0, y: 20, duration: 0.8 }, 1.9);
  // o texto NÃO some: fica completo embaixo enquanto os números passam

  // os números entram um de cada vez, contando, e saem para o próximo
  numeros.forEach((li, i) => {
    const inicio = 3 + i * 2.2;
    const contador = li.querySelector('.contador');
    const valor = { atual: 0 };

    tl.fromTo(li,
      { opacity: 0, scale: 0.9, filter: 'blur(10px)' },
      { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.7, ease: 'power2.out' }, inicio)
      .to(valor, {
        atual: Number(contador.dataset.alvo),
        duration: 0.9,
        ease: 'power2.out',
        onUpdate: () => (contador.textContent = Math.round(valor.atual)),
      }, inicio);

    const ehUltimo = i === numeros.length - 1;
    if (!ehUltimo) tl.to(li, { opacity: 0, y: -40, filter: 'blur(8px)', duration: 0.6, ease: 'power2.in' }, inicio + 1.5);
  });

  return tl;
}

// Mobile: sem scroll vertical na cena → revela as palavras quando a cena aparece
function revelarBlendAoAparecer() {
  const tl = gsap.timeline({ paused: true })
    .from('#cena2 .palavra', { opacity: 0, y: 30, filter: 'blur(10px)', stagger: 0.2, duration: 0.8, ease: 'power2.out' })
    .from('#cena2 .blend-texto p', { opacity: 0, y: 15, duration: 0.6 }, '-=0.3');

  // o carrossel avisa qual cena está na tela (evento 'trocou-cena', lá embaixo)
  document.addEventListener('trocou-cena', function aoTrocar(e) {
    if (e.detail !== 'cena2') return;
    tl.play();
    document.removeEventListener('trocou-cena', aoTrocar); // revela só uma vez
  });
}

// Contadores simples (mobile): contam uma vez quando aparecem
function observarContadores() {
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      const el = entrada.target;
      const valor = { atual: 0 };
      gsap.to(valor, {
        atual: Number(el.dataset.alvo),
        duration: 1.8,
        ease: 'power2.out',
        onUpdate: () => (el.textContent = Math.round(valor.atual)),
      });
      obs.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('.contador').forEach((el) => obs.observe(el));
}

// ---------- CENA 3: GALERIA HORIZONTAL DOS CLÁSSICOS ----------
// A cena trava e o scroll VERTICAL vira movimento HORIZONTAL do trilho.
// Cada card usa "containerAnimation": seus gatilhos são calculados
// pela posição dentro do trilho que anda para o lado.
function criarGaleriaClassicos() {
  const cena = document.getElementById('cena3');
  const trilho = cena.querySelector('.trilho-galeria');
  const barra = cena.querySelector('.galeria-progresso span');
  cena.classList.add('animada');

  // quanto o trilho precisa andar: largura total − largura da tela
  const distancia = () => trilho.scrollWidth - innerWidth;

  const andar = gsap.to(trilho, { x: () => -distancia(), ease: 'none' }); // linear!

  ScrollTrigger.create({
    trigger: cena,
    start: 'top top',
    end: () => '+=' + distancia(),   // 1px de scroll = 1px para o lado
    pin: true,
    scrub: 1,
    animation: andar,
    invalidateOnRefresh: true,       // recalcula se a janela mudar de tamanho
    onUpdate: (self) => gsap.set(barra, { scaleX: self.progress }),
  });

  // título da introdução sobe linha por linha quando a cena chega
  gsap.from('#cena3 .painel-intro .linha > span', {
    yPercent: 110, duration: 1.1, stagger: 0.12, ease: 'power4.out',
    scrollTrigger: { trigger: cena, start: 'top 65%', toggleActions: 'play none none reverse' },
  });
  gsap.from('#cena3 .painel-intro p', {
    opacity: 0, y: 20, duration: 0.8, delay: 0.3,
    scrollTrigger: { trigger: cena, start: 'top 65%', toggleActions: 'play none none reverse' },
  });

  gsap.utils.toArray('#cena3 .prato').forEach((prato) => {
    const comTrilho = { trigger: prato, containerAnimation: andar }; // atalho

    // 1. o card "abre" como uma cortina ao entrar pela direita
    gsap.fromTo(prato,
      { clipPath: 'inset(14% 45% 14% 0% round 18px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 18px)', ease: 'none',
        scrollTrigger: { ...comTrilho, start: 'left 100%', end: 'left 45%', scrub: true } });

    // 2. parallax: a foto anda mais devagar que o card (profundidade)
    gsap.fromTo(prato.querySelector('img'),
      { xPercent: -8 },
      { xPercent: 8, ease: 'none',
        scrollTrigger: { ...comTrilho, start: 'left right', end: 'right left', scrub: true } });

    // 3. o número gigante desliza em sentido contrário
    gsap.fromTo(prato.querySelector('.prato-num'),
      { xPercent: 60, opacity: 0 },
      { xPercent: 0, opacity: 1, ease: 'none',
        scrollTrigger: { ...comTrilho, start: 'left 90%', end: 'left 40%', scrub: true } });

    // 4. rótulo, nome, descrição e preço sobem em cascata
    gsap.from(prato.querySelectorAll('.prato-info > *'), {
      yPercent: 80, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
      scrollTrigger: { ...comTrilho, start: 'left 55%', toggleActions: 'play none none reverse' },
    });
  });

  // painel final: a foto de fundo "afasta" (zoom out) enquanto chega
  gsap.fromTo('#cena3 .painel-cta img',
    { scale: 1.35 },
    { scale: 1, ease: 'none',
      scrollTrigger: { trigger: '#cena3 .painel-cta', containerAnimation: andar, start: 'left right', end: 'right right', scrub: true } });
}

// Mobile: quando o carrossel chega na cena 3, tudo entra em cascata
function revelarClassicosAoAparecer() {
  const tl = gsap.timeline({ paused: true })
    .from('#cena3 .painel-intro .linha > span', { yPercent: 110, duration: 0.9, stagger: 0.1, ease: 'power4.out' })
    .from('#cena3 .prato, #cena3 .painel-cta', { y: 50, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, '-=0.5');

  document.addEventListener('trocou-cena', function aoTrocar(e) {
    if (e.detail !== 'cena3') return;
    tl.play();
    document.removeEventListener('trocou-cena', aoTrocar);
  });
}

// ---------- LIGANDO TUDO ----------
// Carrega os dois filmes ANTES de criar as cenas travadas: o ScrollTrigger
// precisa criar os "pins" na ordem da página (cena 1, depois cena 2).
// Se um filme não existir, ele vem null e a cena usa a reserva.
//
// Prioridade de download:
//   1º a cena 1 inteira (a tela de carregamento mostra o progresso)
//   2º a fumaça da cena 2, só quando a tela de carregamento sai
const sequencia1 = criarSequencia(document.getElementById('filme'), {
  ...FILME,
  aoProgresso: (fracao) => {
    carregamento.progresso(fracao);
    if (fracao >= 1) carregamento.concluir();
  },
});
const sequencia2 = criarSequencia(document.getElementById('filme2'), FILME_FUMACA);

sequencia1.then((filme1) => { if (!filme1) carregamento.concluir(); }); // sem filme: nada a esperar
carregamento.pronto.then(() => sequencia2.then((filme2) => filme2?.liberar()));

Promise.all([sequencia1, sequencia2]).then(([filme1, filme2]) => {
  if (reduzirMovimento) {
    filme1?.irPara(0.5); // um quadro parado de cada filme
    filme2?.irPara(0.5);
    return;              // números já estão escritos no HTML
  }

  const mm = gsap.matchMedia();

  // DESKTOP: cenas "pinadas" (travadas); o scroll anda as animações
  mm.add('(min-width: 769px)', () => {
    filme1?.iniciarOcioso(); // parado no topo: burger fritando em loop

    ScrollTrigger.create({
      trigger: '#cena1',
      start: 'top top',
      end: '+=160%',   // quanto scroll a cena dura
      pin: true,
      scrub: 1,        // 1s de "atraso" suave entre scroll e animação
      animation: filme1 ? filme1.criarAnimacao({ paused: true }) : criarTimelineVirada(),
    });

    ScrollTrigger.create({
      trigger: '#cena2',
      start: 'top top',
      end: '+=250%',
      pin: true,
      scrub: 1,
      animation: criarTimelineBlend(filme2),
    });

    criarGaleriaClassicos();

    // os "pins" acrescentam espaço na página: recalcula os gatilhos já criados (ex.: letreiro)
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    // ao sair do desktop (redimensionou a janela), desfaz o layout animado
    return () => ['cena2', 'cena3'].forEach((id) => document.getElementById(id).classList.remove('animada'));
  });

  // MOBILE: carrossel → os filmes rodam sozinhos em loop
  mm.add('(max-width: 768px)', () => {
    if (filme1) {
      filme1.criarAnimacao({ duration: filme1.segundos, repeat: -1, repeatDelay: 0.8 });
    } else {
      criarTimelineVirada().repeat(-1).repeatDelay(1.5).play();
    }
    if (filme2) filme2.criarAnimacao({ duration: filme2.segundos, repeat: -1 });
    revelarBlendAoAparecer();
    revelarClassicosAoAparecer();
    observarContadores();
  });
});

// ---------- 6. LETREIRO (intervalo entre as cenas 1 e 2) ----------
// Duas faixas de texto andando sem fim, em sentidos opostos.
// Truque do "sem fim": o conteúdo é duplicado; quando a faixa andou
// metade (= uma cópia inteira), volta para o começo sem dar pra perceber.
// A rolagem dá um "empurrão" (impulso) e decide o sentido.
function iniciarLetreiro() {
  const trilhos = gsap.utils.toArray('#letreiro .trilho');
  trilhos.forEach((t) => (t.innerHTML += t.innerHTML)); // duplica o conteúdo

  if (reduzirMovimento) return; // fica parado

  const VELOCIDADE = 2.2;             // % da faixa por segundo (ritmo base)
  const prender = gsap.utils.wrap(-50, 0); // mantém x entre -50% e 0%
  const faixas = trilhos.map((el, i) => ({
    mover: gsap.quickSetter(el, 'xPercent'), // jeito rápido de aplicar transform
    x: i % 2 ? -50 : 0,                        // começa em pontos diferentes
    lado: i % 2 ? 1 : -1,                      // 1ª vai p/ esquerda, 2ª p/ direita
  }));

  let impulso = 0;
  let sentido = 1;
  let visivel = false;

  ScrollTrigger.create({
    trigger: '#letreiro',
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => (visivel = self.isActive),
    onUpdate: (self) => {
      impulso = Math.min(Math.abs(self.getVelocity()) / 250, 12); // rolou rápido = empurrão forte
      sentido = self.direction;                                   // 1 = descendo, -1 = subindo
    },
  });

  // no celular (carrossel) não há scroll vertical: anda sempre
  const sempreVisivel = matchMedia('(max-width: 768px)').matches;

  gsap.ticker.add((tempo, delta) => {
    if (!visivel && !sempreVisivel) return;
    impulso *= 0.93; // o empurrão vai perdendo força a cada quadro
    const passo = (delta / 1000) * VELOCIDADE * (1 + impulso) * sentido;
    faixas.forEach((f) => {
      f.x = prender(f.x + passo * f.lado);
      f.mover(f.x);
    });
  });
}
iniciarLetreiro();

// ---------- 8. CARROSSEL (mobile) ----------
const trilho = document.getElementById('cenas');
const pontos = document.querySelectorAll('.carrossel-pontos button');

pontos.forEach((ponto, i) => {
  ponto.addEventListener('click', () => {
    trilho.scrollTo({ left: i * trilho.clientWidth, behavior: 'smooth' });
  });
});

let cenaAtual = 0;
trilho.addEventListener('scroll', () => {
  const indice = Math.round(trilho.scrollLeft / trilho.clientWidth);
  if (indice === cenaAtual) return;
  cenaAtual = indice;
  pontos.forEach((p, i) => p.classList.toggle('ativo', i === indice));
  // "grita" para o resto do código qual cena entrou (quem quiser, escuta)
  document.dispatchEvent(new CustomEvent('trocou-cena', { detail: trilho.children[indice].id }));
}, { passive: true });
