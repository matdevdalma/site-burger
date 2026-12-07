// ==========================================================
// HORÁRIO DE FUNCIONAMENTO
//
// Na aba "loja" da planilha:
//   abre        → 18:00
//   fecha       → 23:30   (pode passar da meia-noite: 18:00 até 01:00)
//   fechadoEm   → seg      (dias sem expediente; vários: "seg, ter")
//
// Um expediente que passa da meia-noite "pertence" ao dia em que
// começou: sábado 18:00–01:00 ainda está aberto no domingo à 00:30.
// ==========================================================

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
const DIAS_EXTENSO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// "18:00", "18h", "18:00:00" → minutos desde 00:00 (1080). Inválido → null
function lerHora(texto) {
  const m = String(texto ?? '').match(/(\d{1,2})\s*[:h]\s*(\d{2})?/i);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2] || 0);
  return h < 24 && min < 60 ? h * 60 + min : null;
}

// 1080 → "18h" · 1410 → "23h30"
const mostrarHora = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return `${h}h${m ? String(m).padStart(2, '0') : ''}`;
};

// "seg, Ter;dom" → [1, 2, 0]
const lerDias = (texto) =>
  String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[,;\s]+/).map((d) => DIAS.indexOf(d.slice(0, 3))).filter((i) => i >= 0);

// Diz se a loja está aberta em "agora" e, se não, quando abre.
// Sem horário na planilha → sempre aberta.
function situacaoLoja(loja, agora = new Date()) {
  const abre = lerHora(loja.abre);
  const fecha = lerHora(loja.fecha);
  if (abre === null || fecha === null || abre === fecha) return { aberta: true };

  const fechados = lerDias(loja.fechadoEm);
  const passaDaMeiaNoite = fecha < abre;
  const hoje = agora.getDay();
  const ontem = (hoje + 6) % 7;
  const min = agora.getHours() * 60 + agora.getMinutes();

  // expediente de HOJE
  if (!fechados.includes(hoje) && min >= abre && (passaDaMeiaNoite || min < fecha)) {
    return { aberta: true, ate: fecha };
  }
  // sobra do expediente de ONTEM (ex.: 00:30 de um turno que vai até 01:00)
  if (passaDaMeiaNoite && !fechados.includes(ontem) && min < fecha) {
    return { aberta: true, ate: fecha };
  }

  // fechada: procura o próximo dia com expediente (hoje mais tarde conta)
  for (let i = 0; i < 8; i++) {
    const dia = (hoje + i) % 7;
    if (fechados.includes(dia)) continue;
    if (i === 0 && min >= abre) continue; // hoje já passou do horário de abrir
    const quando = i === 0 ? 'hoje' : i === 1 ? 'amanhã' : DIAS_EXTENSO[dia];
    return { aberta: false, abre: `${quando} às ${mostrarHora(abre)}` };
  }
  return { aberta: false, abre: null }; // todos os dias marcados como fechados
}

if (typeof module !== 'undefined') module.exports = { situacaoLoja, lerHora, lerDias, mostrarHora };
