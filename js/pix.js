// ==========================================================
// PIX COPIA-E-COLA (BR Code) com o valor do pedido
//
// O QR Code do Pix é só um TEXTO num formato padrão do Banco
// Central (EMV). Cada campo é: ID (2 dígitos) + TAMANHO (2 dígitos)
// + VALOR. Ex.: "5303986" → campo 53, tamanho 03, valor "986" (Real).
// No fim vai um código de verificação (CRC16) que o app do banco
// confere para saber que ninguém alterou o texto.
//
// Não precisa de API nem gateway: o dinheiro cai direto na chave
// da loja. A conferência é pelo comprovante no WhatsApp.
// ==========================================================

// monta um campo: id + tamanho com 2 dígitos + valor
const campoPix = (id, valor) => id + String(valor.length).padStart(2, '0') + valor;

// o padrão só aceita letras sem acento, em maiúsculas
const textoPix = (texto, limite) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ]/g, '')
    .toUpperCase().trim().slice(0, limite);

// CRC16-CCITT (polinômio 0x1021, começa em 0xFFFF) — o "dígito verificador"
function crc16(texto) {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff; // mantém 16 bits
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// Cada tipo de chave tem um jeito certo de ser escrito:
// e-mail minúsculo, celular com +55, CPF/CNPJ só números.
function normalizarChave(chave) {
  const c = chave.trim();
  if (c.includes('@')) return c.toLowerCase();
  if (c.startsWith('+')) return '+' + c.replace(/\D/g, '');
  if (/^[\d.\-/\s]+$/.test(c)) return c.replace(/\D/g, ''); // CPF ou CNPJ
  return c; // chave aleatória (uuid)
}

function gerarPix({ chave, nome, cidade, valor }) {
  const conta = campoPix('00', 'br.gov.bcb.pix') + campoPix('01', normalizarChave(chave));
  const semCrc =
    campoPix('00', '01') +                          // versão do formato
    campoPix('26', conta) +                         // quem recebe (a chave)
    campoPix('52', '0000') +                        // categoria (não informada)
    campoPix('53', '986') +                         // moeda: Real
    (valor > 0 ? campoPix('54', valor.toFixed(2)) : '') + // valor "38.90"
    campoPix('58', 'BR') +
    campoPix('59', textoPix(nome, 25) || 'LOJA') +
    campoPix('60', textoPix(cidade, 15) || 'BRASIL') +
    campoPix('62', campoPix('05', '***')) +         // id da transação ("***" = sem id)
    '6304';                                         // campo do CRC (tamanho 04)
  return semCrc + crc16(semCrc);
}

if (typeof module !== 'undefined') module.exports = { gerarPix, crc16, normalizarChave };
