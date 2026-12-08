// ==========================================================
// FORM — validação de formulários (reaproveitável)
//
// Cada campo diz no HTML quais regras precisa cumprir:
//   <input name="email" data-regras="obrigatorio email">
//   <textarea data-regras="obrigatorio min:30">
//
// Por que não só o "required" do navegador? Porque aqui a
// mensagem é nossa, em português claro, aparece embaixo do
// campo e some assim que a pessoa corrige.
// ==========================================================

// Cada regra recebe o valor e devolve true (ok) ou o texto do erro.
const REGRAS = {
  obrigatorio: (v, campo) =>
    (campo.type === 'checkbox' ? campo.checked : v.trim() !== '') || 'Campo obrigatório.',

  nome: (v) =>
    /^\S{2,}(\s+\S{2,})+$/.test(v.trim()) || 'Digite nome e sobrenome.',

  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'E-mail inválido. Ex.: nome@email.com',

  telefone: (v) =>
    [10, 11].includes(v.replace(/\D/g, '').length) || 'Telefone com DDD. Ex.: (11) 91234-5678',

  cep: (v) =>
    v.replace(/\D/g, '').length === 8 || 'CEP com 8 números. Ex.: 01310-100',

  // "min:30" → pelo menos 30 caracteres
  min: (v, campo, n) => {
    const faltam = Number(n) - v.trim().length;
    return faltam <= 0 || `Escreva pelo menos ${n} caracteres (faltam ${faltam}).`;
  },
};

// Valida UM campo, mostra/esconde a mensagem e devolve true/false
function validarCampo(campo) {
  // campo escondido (ex.: endereço quando é retirada) não é validado
  if (campo.closest('[hidden]')) { limparErro(campo); return true; }

  const valor = campo.value || '';
  const regras = (campo.dataset.regras || '').split(' ').filter(Boolean);
  const vazio = campo.type === 'checkbox' ? !campo.checked : valor.trim() === '';

  // campo opcional e vazio: tudo certo
  if (vazio && !regras.includes('obrigatorio')) { limparErro(campo); return true; }

  for (const regra of regras) {
    const [nomeRegra, parametro] = regra.split(':'); // "min:30" → ["min", "30"]
    const resultado = REGRAS[nomeRegra](valor, campo, parametro);
    if (resultado !== true) {
      mostrarErro(campo, resultado);
      return false;
    }
  }
  limparErro(campo);
  return true;
}

function mostrarErro(campo, mensagem) {
  let erro = document.getElementById(campo.name + '-erro');
  if (!erro) {
    erro = document.createElement('small');
    erro.className = 'erro';
    erro.id = campo.name + '-erro';
    (campo.closest('label') || campo).append(erro);
  }
  erro.textContent = mensagem;
  campo.setAttribute('aria-invalid', 'true');
  campo.setAttribute('aria-describedby', erro.id); // leitor de tela lê o erro junto
}

function limparErro(campo) {
  document.getElementById(campo.name + '-erro')?.remove();
  campo.removeAttribute('aria-invalid');
  campo.removeAttribute('aria-describedby');
}

// Máscara de telefone: 11912345678 → (11) 91234-5678
function mascararTelefone(campo) {
  const d = campo.value.replace(/\D/g, '').slice(0, 11);
  let r = d;
  if (d.length > 2) r = `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length > 6) r = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
  campo.value = r;
}

// Máscara de CEP: 01310100 → 01310-100
function mascararCep(campo) {
  const d = campo.value.replace(/\D/g, '').slice(0, 8);
  campo.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

// Liga a validação num formulário. `aoEnviar` só roda se TUDO estiver válido.
function ativarValidacao(form, aoEnviar) {
  form.noValidate = true; // desliga os balões padrão do navegador
  const campos = () => [...form.querySelectorAll('[data-regras]')];

  form.addEventListener('input', (e) => {
    if (e.target.dataset.mascara === 'telefone') mascararTelefone(e.target);
    if (e.target.dataset.mascara === 'cep') mascararCep(e.target);
    // só revalida enquanto digita se o campo JÁ estava com erro (não incomoda antes)
    if (e.target.hasAttribute('aria-invalid')) validarCampo(e.target);
  });

  // ao sair do campo, valida (blur não "borbulha"; focusout sim)
  form.addEventListener('focusout', (e) => {
    if (e.target.dataset?.regras !== undefined && e.target.value) validarCampo(e.target);
  });

  form.addEventListener('change', (e) => {
    if (e.target.type === 'checkbox' && e.target.dataset.regras !== undefined) validarCampo(e.target);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault(); // impede a página de recarregar
    const invalidos = campos().filter((c) => !validarCampo(c));
    if (invalidos.length) {
      invalidos[0].focus(); // leva a pessoa direto ao primeiro problema
      return;
    }
    aoEnviar(Object.fromEntries(new FormData(form)), form);
  });
}

// Formulários de demonstração (trabalhe conosco):
// ainda não há servidor, então só mostramos a confirmação.
// Com backend, aqui entraria um fetch('/api/...', { method: 'POST', body }).
document.querySelectorAll('[data-form-demo]').forEach((form) => {
  ativarValidacao(form, (dados) => {
    const aviso = form.querySelector('.form-aviso');
    aviso.textContent = `Valeu, ${dados.nome.trim().split(' ')[0]}! Recebemos seu contato (demonstração — nada foi enviado).`;
    form.reset();
  });
});
