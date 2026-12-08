// ==========================================================
// SEQUÊNCIA — "vídeo controlado pelo scroll"
//
// Um vídeo real é quebrado em centenas de imagens (frames).
// O scroll decide qual imagem aparece: rolou 50% → frame do meio.
// É mais suave que pular o tempo de um <video>, e é a técnica
// usada nas páginas de produto da Apple.
//
// Enquanto FILME.total for 0 (ou os arquivos não existirem),
// o site usa a versão desenhada em CSS como reserva.
// ==========================================================

// Duas versões do mesmo trecho (0,5s → 6s do vídeo original):
//  desktop/ → faixa 16:9 recortada na altura da grelha (1080×608)
//  mobile/  → vídeo vertical inteiro (720×1280)
const CELULAR = matchMedia('(max-width: 768px)').matches;
const VERSAO = CELULAR ? 'mobile/' : 'desktop/';

// Economia: o aparelho pediu "economizar dados" ou a rede é 2G →
// baixa só o 1º frame de cada filme (vira uma foto parada).
const conexao = navigator.connection;
const ECONOMIA = !!(conexao && (conexao.saveData || /(^|-)2g$/.test(conexao.effectiveType || '')));

const FILME = {
  pasta: 'assets/frames/' + VERSAO,
  prefixo: 'frame_',
  extensao: '.webp',
  digitos: 4,       // frame_0001.webp
  total: 144,       // quantos frames foram extraídos (6s × 24fps)
  zoomExtra: 0.08,  // "câmera se aproximando": 8% de zoom ao longo da cena
  fps: 24,          // velocidade do loop no celular
  ocioso: 16,       // frames 0–16 (0,7s, sem espátula) = loop "fritando" com a página parada
  fpsOcioso: 14,    // velocidade desse loop
  passo: CELULAR ? 2 : 1, // celular: 1 frame a cada 2 → metade do download, mesma duração
  economia: ECONOMIA,
  adiar: false,     // true = só baixa o resto quando alguém chamar liberar()
  aoProgresso: null, // função(0 a 1) chamada conforme os frames chegam
};

// Cena 2: o burger descansando na fumaça (16,5s → 23s do vídeo original)
const FILME_FUMACA = {
  ...FILME,          // copia as configurações acima e troca só o que muda
  pasta: 'assets/frames/fumaca/' + VERSAO,
  total: 154,
  zoomExtra: 0.1,
  ocioso: 0,         // sem loop parado nesta cena
  adiar: true,       // a fumaça só baixa quando a cena 1 terminar ou a cena 2 chegar perto
};

function criarSequencia(canvas, cfg) {
  return new Promise((resolve) => {
    if (!cfg.total) return resolve(null);

    // com passo 2 usamos os frames 1, 3, 5… → metade dos arquivos.
    // Daqui pra baixo, "total" e "ocioso" contam só os frames usados.
    const passo = cfg.passo || 1;
    const total = Math.ceil(cfg.total / passo);
    const ocioso = Math.round((cfg.ocioso || 0) / passo);
    const fpsOcioso = (cfg.fpsOcioso || 1) / passo;

    const ctx = canvas.getContext('2d');
    const quadros = [];
    const carregado = [];
    let atual = 0;
    let zoom = 1;

    const url = (i) => cfg.pasta + cfg.prefixo + String(i * passo + 1).padStart(cfg.digitos, '0') + cfg.extensao;

    function redimensionar() {
      const dpr = Math.min(devicePixelRatio, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      desenhar();
    }

    function desenhar() {
      // se o frame pedido ainda não chegou, usa o carregado mais próximo antes dele
      let i = atual;
      while (i > 0 && !carregado[i]) i--;
      const img = quadros[i];
      if (!carregado[i]) return;

      // efeito "cover": preenche a tela toda, cortando as sobras
      const escala = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight) * zoom;
      const w = img.naturalWidth * escala;
      const h = img.naturalHeight * escala;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    }

    // progresso de 0 a 1 → frame + zoom
    // A rolagem usa os frames DEPOIS do trecho ocioso: progresso 0 = último
    // frame do loop parado, então a virada começa sem "pulo".
    const primeiro = ocioso;
    function irPara(progresso) {
      // rolou → pausa o loop parado | voltou ao topo → retoma
      if (loopOcioso) progresso > 0.0005 ? loopOcioso.pause() : loopOcioso.resume();
      atual = primeiro + Math.round(progresso * (total - 1 - primeiro));
      zoom = 1 + progresso * cfg.zoomExtra;
      desenhar();
    }

    // LOOP PARADO ("fritando"): vai e volta nos frames 0 → ocioso.
    // Ir e voltar (yoyo) evita o corte seco do fim para o começo.
    let loopOcioso = null;
    function iniciarOcioso() {
      if (!ocioso) return;
      const estado = { f: primeiro };
      loopOcioso = gsap.fromTo(estado, { f: primeiro }, {
        f: 0,
        duration: ocioso / fpsOcioso,
        ease: 'none',
        repeat: -1,
        yoyo: true,
        onUpdate: () => {
          atual = Math.round(estado.f);
          zoom = 1;
          desenhar();
        },
      });
    }

    // cria uma animação GSAP que percorre o filme todo
    function criarAnimacao(opcoes = {}) {
      const estado = { p: 0 };
      return gsap.to(estado, { p: 1, ease: 'none', onUpdate: () => irPara(estado.p), ...opcoes });
    }

    function carregar(i, aoCarregar, aoFalhar) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { carregado[i] = true; aoCarregar && aoCarregar(); };
      img.onerror = aoFalhar || null;
      img.src = url(i);
      quadros[i] = img;
    }

    // baixa todos os frames depois do 1º, avisando o progresso.
    // Só roda uma vez, mesmo que liberar() seja chamado de novo.
    let chegaram = 1;
    let liberado = false;
    const avisar = () => cfg.aoProgresso?.(chegaram / total);

    function liberar() {
      if (liberado) return;
      liberado = true;
      if (cfg.economia) { chegaram = total; avisar(); return; }
      const contar = (i) => () => {
        chegaram++;
        avisar();
        if (i === atual) desenhar(); // o frame que a tela queria acabou de chegar
      };
      for (let i = 1; i < total; i++) carregar(i, contar(i), contar(i)); // erro também conta (não trava o progresso)
    }

    // 1º frame: se falhar, não existe filme → usa a reserva em CSS
    carregar(0, () => {
      // mostra o canvas ANTES de medir: escondido (display:none) ele mede 0×0
      canvas.closest('.cena')?.classList.add('com-filme');
      redimensionar();
      window.addEventListener('resize', redimensionar);
      avisar();
      if (!cfg.adiar) liberar();
      // segundos = duração real do trecho, igual com ou sem "passo"
      resolve({ irPara, criarAnimacao, iniciarOcioso, liberar, total, segundos: cfg.total / cfg.fps });
    }, () => {
      console.warn('[sequencia] frames não encontrados em', cfg.pasta, '— usando versão CSS.');
      resolve(null);
    });
  });
}
