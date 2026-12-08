// ==========================================================
// PÁGINAS INTERNAS — entrada animada (sem biblioteca)
//
// 1. Título: quebra o <h1> nas linhas (<br>) e cada linha sobe
//    de trás de uma "máscara", como na home.
// 2. Blocos (linha do tempo, lojas, vantagens, formulário):
//    aparecem quando entram na tela (IntersectionObserver).
//
// A animação em si está no CSS (paginas.css). O JS só prepara
// o HTML e liga as classes na hora certa.
// ==========================================================

const titulo = document.querySelector('.pagina-hero h1');

if (titulo) {
  // "Começou<br>com uma grelha." → duas linhas, cada uma com máscara
  const linhas = titulo.innerHTML.split(/<br\s*\/?>/i);
  titulo.innerHTML = linhas
    .map((texto, i) => `<span class="linha"><span style="--i:${i}">${texto.trim()}</span></span>`)
    .join('');
}

// requestAnimationFrame duplo: garante que o navegador desenhou o estado
// inicial (escondido) antes de ligar a animação
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('pagina-pronta')));

// blocos que aparecem ao rolar, com um pequeno atraso em cascata
const blocos = document.querySelectorAll('.linha-tempo li, .loja, .vantagens > div, .conteudo h2, .form, .recursos article, .plano');
blocos.forEach((bloco, i) => {
  bloco.classList.add('surgir');
  bloco.style.setProperty('--atraso', `${(i % 3) * 0.1}s`);
});

const observador = new IntersectionObserver((entradas) => {
  entradas.forEach((entrada) => {
    if (!entrada.isIntersecting) return;
    entrada.target.classList.add('visivel');
    observador.unobserve(entrada.target); // anima só uma vez
  });
}, { threshold: 0.15 });

blocos.forEach((bloco) => observador.observe(bloco));
