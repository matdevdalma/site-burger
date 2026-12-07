// ==========================================================
// NAV — menu mobile + marca a aba da página atual
// Usado em todas as páginas.
// ==========================================================

const botaoMenu = document.querySelector('.menu-btn');
const menu = document.querySelector('.menu');

if (botaoMenu && menu) {
  botaoMenu.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    botaoMenu.setAttribute('aria-expanded', aberto);
    botaoMenu.textContent = aberto ? 'Fechar' : 'Menu';
  });

  // fecha o menu ao clicar em um link
  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => menu.classList.remove('aberto'));
  });
}

// descobre o arquivo atual (ex.: "lojas.html") e marca o link certo
const paginaAtual = location.pathname.split('/').pop() || 'index.html';
document.querySelectorAll('.menu a').forEach((link) => {
  if (link.getAttribute('href') === paginaAtual) {
    link.setAttribute('aria-current', 'page');
  }
});
