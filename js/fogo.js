// ==========================================================
// FOGO — sistema de partículas em <canvas>
//
// Ideia: centenas de "bolinhas" com brilho nascem embaixo,
// sobem, encolhem e mudam de cor (branco → laranja → vermelho
// → escuro) até sumir. Desenhadas com o modo 'lighter', as
// cores se SOMAM, e o amontoado vira chama.
//
// Uso:  const fogo = criarFogo(canvas, { max: 260 });
//       fogo.estado.intensidade = 1.8;  // aumenta o fogo
// ==========================================================

function criarFogo(canvas, opcoes = {}) {
  const ctx = canvas.getContext('2d');
  const ESCALA = 0.5; // desenha em meia resolução (mais leve; fogo borrado fica até mais bonito)
  const maximo = opcoes.max || 260;
  const estado = { intensidade: 1 };

  let largura = 0;
  let altura = 0;
  let particulas = [];
  let animacao = null;
  let tempo = 0;

  // "Sprites": uma bolinha com degradê radial pré-desenhada para cada cor.
  // Desenhar imagem pronta é muito mais rápido que criar degradê a cada quadro.
  const cores = ['255,240,200', '255,150,40', '220,60,10', '110,20,0'];
  const sprites = cores.map(criarSprite);

  function criarSprite(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const degrade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    degrade.addColorStop(0, `rgba(${rgb},1)`);
    degrade.addColorStop(0.4, `rgba(${rgb},0.5)`);
    degrade.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = degrade;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  function redimensionar() {
    const r = canvas.getBoundingClientRect();
    largura = canvas.width = Math.max(1, Math.round(r.width * ESCALA));
    altura = canvas.height = Math.max(1, Math.round(r.height * ESCALA));
  }

  // cria uma partícula nova na base do fogo
  function nascer() {
    const faisca = Math.random() < 0.2; // 20% viram faíscas que voam alto
    // Math.random() ** 1.4 concentra mais partículas à ESQUERDA
    const x = Math.random() ** 1.4 * largura * (opcoes.alcance || 0.8);
    const vida = faisca ? 90 + Math.random() * 90 : 40 + Math.random() * 40;
    return {
      x,
      y: altura + 10,
      vx: (Math.random() - 0.5) * (faisca ? 1.5 : 0.6),
      vy: -(1.2 + Math.random() * 2.2) * (altura / 420) * estado.intensidade,
      vida,
      total: vida,
      tamanho: faisca ? 2 + Math.random() * 2 : altura * 0.13 * (0.6 + Math.random() * 0.8),
      faisca,
    };
  }

  function quadro() {
    tempo++;
    ctx.clearRect(0, 0, largura, altura);
    ctx.globalCompositeOperation = 'lighter';

    // nasce um lote por quadro até chegar no alvo (alvo cresce com a intensidade)
    const alvo = maximo * Math.min(estado.intensidade, 2);
    for (let n = 0; n < alvo / 35 && particulas.length < alvo; n++) {
      particulas.push(nascer());
    }

    for (let i = particulas.length - 1; i >= 0; i--) {
      const p = particulas[i];
      p.vida--;
      if (p.vida <= 0) { particulas.splice(i, 1); continue; }

      // sobe + balança um pouco para os lados (seno = movimento de chama)
      p.x += p.vx + Math.sin(p.y * 0.04 + tempo * 0.05) * 0.4;
      p.y += p.vy;

      const k = p.vida / p.total; // 1 = acabou de nascer, 0 = morrendo
      let sprite, tam;
      if (p.faisca) {
        sprite = sprites[1];
        tam = p.tamanho;
        ctx.globalAlpha = k;
      } else {
        sprite = k > 0.75 ? sprites[0] : k > 0.45 ? sprites[1] : k > 0.2 ? sprites[2] : sprites[3];
        tam = p.tamanho * (0.4 + k * 0.8);
        ctx.globalAlpha = Math.min(1, k * 1.4) * 0.4;
      }
      ctx.drawImage(sprite, p.x - tam / 2, p.y - tam / 2, tam, tam);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // movimento reduzido: roda ~2 segundos e congela a imagem
    if (opcoes.reduzir && tempo > 120) return parar();
    animacao = requestAnimationFrame(quadro);
  }

  function iniciar() { if (!animacao) animacao = requestAnimationFrame(quadro); }
  function parar() { cancelAnimationFrame(animacao); animacao = null; }

  redimensionar();
  window.addEventListener('resize', redimensionar);

  // só anima quando o canvas está visível (economiza bateria)
  new IntersectionObserver(([entrada]) => {
    entrada.isIntersecting ? iniciar() : parar();
  }).observe(canvas);

  return { estado, iniciar, parar };
}
