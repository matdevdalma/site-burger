# Guia do dono: como cuidar do seu site

Tudo do dia a dia se resolve **na planilha do Google**, pelo celular mesmo. Salvou e recarregou o site, já mudou.

---

## Cardápio (aba `itens`)

| Quero… | Faço assim |
|---|---|
| Mudar um preço | Troco o valor na coluna **preco** (`38,90` ou `R$ 38,90`, tanto faz) |
| Marcar um item como esgotado | Escrevo **não** na coluna **disponivel**. Para voltar, apago ou escrevo **sim** |
| Criar um item | Adiciono uma linha. A **categoria** precisa ser escrita igual às outras |
| Criar uma categoria | Escrevo um nome novo em **categoria**. Ela aparece na ordem da planilha |
| Colocar um selo | Coluna **tag**: “Mais vendido”, “Picante”, “Novo”… |
| Trocar a foto | Coluna **foto**: link de uma imagem que começa com `https://`. Vazio = foto padrão |

## Adicionais (aba `adicionais`)

- **nome** e **preco** do adicional (ex.: Bacon extra, 6,00).
- **categorias**: em quais categorias ele aparece, separadas por `;`. Vazio = vale para todas.

## Entrega por km (aba `entrega`)

Uma tabela simples: **até quantos km** e **quanto cobra**.

| km | taxa |
|---|---|
| 1 | 5,00 |
| 2 | 6,00 |
| … | … |
| 8 | 15,00 |

- A última linha é o **limite**: mais longe que isso, o site avisa “fora da área” e sugere retirada.
- O cliente informa o CEP ou toca em “Usar minha localização”, e o site calcula sozinho.
- A distância é uma **estimativa de rua** (linha reta × 1,3). Confira no WhatsApp se estiver em dúvida.

## Dados da loja (aba `loja`, uma linha só)

| Coluna | Para quê |
|---|---|
| nome | Nome que vai no pedido e no Pix |
| whatsapp | Número que **recebe os pedidos**, com DDI: `+55 11 91234-5678` |
| pedidoMinimo | Valor mínimo do pedido |
| taxaEntrega | Taxa fixa, usada **só** se a aba `entrega` estiver vazia |
| chavePix | Sua chave Pix. O cliente recebe um QR já com o valor |
| cidade | Cidade da conta do Pix (sem acento) |
| lat · lng | Onde fica a loja. No Google Maps, clique com o botão direito em cima da loja e os dois números aparecem. Copie o 1º em **lat** e o 2º em **lng** |
| abre · fecha · fechadoEm | **Opcional.** Vazio = vale o horário do site (veja abaixo). Preencha só para um dia diferente (feriado) e depois apague |

---

## O que fica no código (peça ao desenvolvedor)

O arquivo **`js/config.js`** concentra o que muda de uma loja para outra:

- **nome** e **slogan**;
- **horário** (abre, fecha, dias fechados). Vale para o rodapé, a página de lojas e o “aberto/fechado” do cardápio;
- **cores** do site;
- **planilhaId**: qual planilha o cardápio lê;
- **ilustrativo**: `true` só no mostruário. Na loja real fica `false` (some o aviso de projeto de estudo e os “ilustrativo”).

Também ficam no código: os textos das cenas da home e da história (`index.html`, `historia.html`), as lojas (`lojas.html`), os dados para o Google (bloco `ld+json` no `index.html`, que deve repetir o horário do `config.js`) e as fotos e o vídeo (`assets/`).

---

## Se algo der errado

| Aconteceu | Por quê / o que fazer |
|---|---|
| O site mostra o cardápio antigo | A planilha não está **pública**. Vá em *Compartilhar → Qualquer pessoa com o link → Leitor* |
| Um item sumiu | Faltou **nome** ou **categoria** nessa linha |
| Preço apareceu R$ 0,00 | A célula tem texto que não é número (ex.: “trinta”) |
| A entrega não calcula | Confira **lat** e **lng** na aba `loja` e se a aba `entrega` tem km e taxa |
| O pedido não chega | Confira o número na coluna **whatsapp** (com 55 na frente) |
