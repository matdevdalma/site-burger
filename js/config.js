// ==========================================================
// CONFIG — o único arquivo que muda de uma hamburgueria pra outra
//
// Para usar este site em outra loja, comece por aqui:
// nome, slogan, horário, cores e o ID da planilha do cardápio.
// (Textos das cenas da home e da história ficam no próprio HTML.)
//
// Quem lê isto: js/marca.js (todas as páginas) e o cardápio.
// ==========================================================

const MARCA = {
  nome: 'John Burgers',
  slogan: 'Brasa de verdade desde 1998.',

  // HORÁRIO — vale para o site todo (rodapé, lojas e o aberto/fechado do cardápio)
  abre: '11:00',
  fecha: '23:30',     // pode passar da meia-noite: abre 18:00, fecha 01:00
  fechadoEm: '',      // dias sem expediente: 'seg' ou 'seg, ter'

  // true = mostruário: aparece o aviso de projeto de estudo e
  // os "(ilustrativo)" ao lado de avaliações, endereços e horários.
  // Numa loja real: false.
  ilustrativo: true,

  // cores principais (o resto do visual se adapta a elas)
  cores: {
    fogo: '#ff6a1a',     // destaque do site escuro (botões, chamas)
    brasa: '#ffb347',    // rótulos e detalhes
    cardapio: '#ea1d2c', // destaque do cardápio claro (botões, sacola)
  },

  // Google Sheets do cardápio: o trecho entre /d/ e /edit do link.
  // Vazio = usa data/cardapio.json.
  planilhaId: '',
};
