// ==========================================================
// FOGUINHOS — chamas de traço fino espalhadas pelo fundo
// Compartilhado por TODAS as páginas: basta marcar a área
// com o atributo data-foguinhos e incluir este script.
// ==========================================================

// Espalha chamas de traço fino (SVG) numa "grade bagunçada":
// divide a área em células e sorteia uma posição dentro de cada uma.
// Assim elas ficam espalhadas por igual, sem amontoar.
const CHAMA_SVG = `
  <svg viewBox="0 0 24 30" aria-hidden="true">
    <path d="M12 1C13 6 18 9 18 17c0 6-2.6 11-6 11s-6-4.5-6-10c0-4 2-7 3.5-9 .4 2.5 1.4 4 2.5 4-.9-4-.9-8 0-12z"/>
    <path d="M12 27c-1.8 0-3-1.6-3-3.6 0-2.4 1.8-3.8 3-6 1.2 2.2 3 3.6 3 6 0 2-1.2 3.6-3 3.6z"/>
  </svg>`;

function espalharFoguinhos() {
  const sorteio = (min, max) => min + Math.random() * (max - min);
  const celula = innerWidth < 769 ? 130 : 170; // tamanho da célula (px): menor = mais chamas

  document.querySelectorAll('[data-foguinhos]').forEach((area) => {
    const camada = document.createElement('div');
    camada.className = 'foguinhos';
    camada.setAttribute('aria-hidden', 'true');

    const colunas = Math.ceil(area.offsetWidth / celula);
    const linhas = Math.ceil(area.offsetHeight / celula);
    let html = '';

    for (let l = 0; l < linhas; l++) {
      for (let c = 0; c < colunas; c++) {
        if (Math.random() < 0.35) continue; // pula algumas células: fica mais natural
        const tamanho = sorteio(14, 38);
        html += `<span class="foguinho" style="
          left:${(c + sorteio(0.1, 0.8)) * celula}px;
          top:${(l + sorteio(0.1, 0.8)) * celula}px;
          width:${tamanho}px;
          --r:${sorteio(-18, 18)}deg;
          --o:${sorteio(0.12, 0.32).toFixed(2)};
          --d:${sorteio(1.8, 3.6).toFixed(2)}s;
          --atraso:${sorteio(-3, 0).toFixed(2)}s">${CHAMA_SVG}</span>`;
      }
    }

    camada.innerHTML = html;
    area.prepend(camada);
  });
}
espalharFoguinhos();
