// ==========================================================
// MARCA — aplica o js/config.js em todas as páginas
//
// 1. Cores: aplicadas JÁ (este script roda no <head>), antes
//    da página ser desenhada → sem "piscar" a cor antiga.
// 2. Textos: qualquer elemento com data-marca="nome|slogan|horario"
//    recebe o valor da config. O HTML já vem com o texto escrito
//    (bom para o Google e para quem está sem JavaScript).
// 3. data-ilustrativo: some quando MARCA.ilustrativo = false.
// 4. Aviso de projeto de estudo (só no modo ilustrativo).
// ==========================================================

(function () {
  // ---------- 1. CORES ----------
  const raiz = document.documentElement.style;
  raiz.setProperty('--fogo', MARCA.cores.fogo);
  raiz.setProperty('--brasa', MARCA.cores.brasa);
  raiz.setProperty('--cor-cardapio', MARCA.cores.cardapio);

  // ---------- 2. HORÁRIO EM TEXTO ----------
  // '11:00' + '23:30' + 'seg' → "Todos os dias, exceto seg · 11h às 23h30"
  const hora = (t) => {
    const [h, m = '00'] = String(t).split(/[:h]/);
    return `${Number(h)}h${m !== '00' && m !== '' ? m : ''}`;
  };
  const fechados = MARCA.fechadoEm.split(/[,;\s]+/).filter(Boolean);
  const dias = fechados.length ? `Todos os dias, exceto ${fechados.join(', ')}` : 'Todos os dias';
  const TEXTOS = {
    nome: MARCA.nome,
    slogan: MARCA.slogan,
    horario: `${dias} · ${hora(MARCA.abre)} às ${hora(MARCA.fecha)}`,
  };

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-marca]').forEach((el) => {
      const valor = TEXTOS[el.dataset.marca];
      if (valor) el.textContent = valor; // textContent: nunca interpreta HTML
    });

    if (!MARCA.ilustrativo) {
      document.querySelectorAll('[data-ilustrativo]').forEach((el) => el.remove());
      return;
    }
    criarAviso();
  });

  // ---------- 4. AVISO DE PROJETO DE ESTUDO ----------
  // Na 1ª visita abre um cartão explicando; depois fica só a "pílula"
  // no canto, que reabre o cartão quando clicada.
  const CHAVE = 'johnburgers:aviso-visto';

  function criarAviso() {
    const caixa = document.createElement('aside');
    caixa.className = 'aviso-estudo';
    caixa.setAttribute('aria-label', 'Aviso: projeto de estudo');
    caixa.innerHTML = `
      <button type="button" class="aviso-pilula" aria-expanded="false" aria-controls="avisoCartao">
        <span aria-hidden="true">●</span> Projeto de estudo
      </button>
      <div class="aviso-cartao" id="avisoCartao" hidden>
        <strong>Este site é um mostruário</strong>
        <p>A marca, as lojas, avaliações, endereços, horários e preços são <em>ilustrativos</em>.
           Nenhum pedido chega a uma loja de verdade.</p>
        <div class="aviso-acoes">
          <button type="button" class="aviso-ok">Entendi</button>
          <a href="projeto.html">Sobre este projeto →</a>
        </div>
      </div>`;
    document.body.append(caixa);

    const pilula = caixa.querySelector('.aviso-pilula');
    const cartao = caixa.querySelector('.aviso-cartao');

    const abrir = (sim) => {
      cartao.hidden = !sim;
      pilula.setAttribute('aria-expanded', sim);
      if (!sim) localStorage.setItem(CHAVE, '1');
    };

    pilula.addEventListener('click', () => abrir(cartao.hidden));
    caixa.querySelector('.aviso-ok').addEventListener('click', () => { abrir(false); pilula.focus(); });

    // 1ª visita: abre sozinho (com um respiro, depois do carregamento da home)
    if (!localStorage.getItem(CHAVE)) {
      const esperar = window.carregamento ? window.carregamento.pronto : Promise.resolve();
      esperar.then(() => setTimeout(() => abrir(true), 900));
    }
  }
})();
