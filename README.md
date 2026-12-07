# John Burgers 🔥

Site cinematográfico de uma hamburgueria fictícia: o scroll controla um vídeo real do burger sendo virado na grelha, a fumaça conta a história do blend e os clássicos passam numa galeria horizontal. O cardápio muda de cara e vira um app de delivery, com sacola e pedido pelo WhatsApp.

**Ao vivo:** https://matdevdalma.github.io/site-burger/

## O que tem de interessante

| Parte | Técnica |
|---|---|
| Cena 1 — a virada | Vídeo quebrado em 144 frames (ffmpeg) e desenhado num `<canvas>`; o scroll escolhe o frame (GSAP ScrollTrigger). Parado no topo, um loop "fritando" em vai-e-volta. |
| Letreiro | Faixas infinitas que aceleram com a velocidade do scroll e invertem com a direção. |
| Cena 2 — a fumaça | Segundo trecho do vídeo; palavras "saem da fumaça" (blur + opacidade) e números contam ao entrar. |
| Cena 3 — os clássicos | Scroll vertical vira galeria horizontal (`containerAnimation`): cards abrem com `clip-path`, fotos com parallax. |
| Mobile | As cenas viram carrossel com `scroll-snap`; os vídeos rodam em loop. |
| Troca de páginas | View Transitions API: as abas deslizam como carrossel, na direção certa (inclusive no botão voltar). |
| Cardápio editável | O dono edita uma **planilha do Google Sheets** (preço, item esgotado, adicionais, horário, chave Pix) e o site lê como CSV, com parser próprio e JSON de reserva. Textos escapados contra XSS. |
| Cardápio | Dados via `fetch`, busca, abas que acompanham o scroll, sacola no `localStorage`, pedido mínimo, entrega × retirada e mensagem pronta no WhatsApp (`wa.me`). |
| Pix | QR Code "copia-e-cola" gerado no navegador com o valor do pedido: campos EMV + CRC16 escritos à mão. |
| Formulários | Validador próprio por atributos (`data-regras`), máscara de telefone e erros acessíveis (`aria-invalid`). |
| Acessibilidade | `prefers-reduced-motion` respeitado em todas as animações. |

## Stack

HTML, CSS e JavaScript puro · GSAP + ScrollTrigger · Lenis · Canvas 2D · View Transitions API · ffmpeg (preparo dos frames)

## Rodar localmente

O cardápio usa `fetch` e a transição entre páginas precisa de servidor (não funciona abrindo o arquivo direto):

```bash
python -m http.server 5500
# abra http://localhost:5500
```

## Estrutura

```
index.html            home com as cenas
cardapio.html         app de delivery
historia · lojas · trabalhe-conosco · franqueado
css/  base (comum) · home · paginas · cardapio
js/   main · sequencia (vídeo por frames) · fogo · foguinhos · transicao · nav · paginas · form · cardapio
data/cardapio.json    produtos, taxa de entrega e pedido mínimo
assets/frames/        frames das cenas 1 e 2 (desktop e mobile)
assets/fotos/         fotos dos clássicos
```

## Créditos

Marca, textos, lojas e valores são fictícios (projeto de estudo). Vídeo e fotos ilustrativas do [Pexels](https://www.pexels.com/license/); detalhes em [assets/fotos/CREDITOS.md](assets/fotos/CREDITOS.md).

## Cardápio pela planilha (o dono edita sem mexer em código)

1. No Google Sheets, crie uma planilha com **duas abas**: `itens` e `loja`.
2. Importe os modelos de `data/planilha-modelo/` (*Arquivo → Importar → Upload*, "Substituir a página atual"), um em cada aba.
3. *Compartilhar* → **Qualquer pessoa com o link → Leitor**.
4. Copie o ID do link (o trecho entre `/d/` e `/edit`) para `PLANILHA_ID` em `js/planilha.js`.

| Coluna (aba `itens`) | Para quê |
|---|---|
| categoria | Agrupa os itens (na ordem em que aparecem) |
| nome · descricao · preco | Preço aceita `38,90`, `38.9` ou `R$ 38,90` |
| tag | Selo opcional ("Mais vendido", "Picante") |
| foto | Link `https://` de uma imagem (opcional) |
| disponivel | `não` = aparece como **Esgotado**; vazio ou `sim` = à venda |

A aba `adicionais` (opcional) tem `nome`, `preco` e `categorias` (ex.: `Mais pedidos; Burgers da brasa`; vazio = vale para todas). Itens com adicionais abrem um "personalizar" com opções e observação.

A aba `loja` tem uma linha só: `nome`, `whatsapp` (com DDI, ex.: +55 11 91234-5678), `taxaEntrega`, `pedidoMinimo`, `chavePix`, `cidade`, `abre`, `fecha` (ex.: 18:00 e 01:00, pode passar da meia-noite) e `fechadoEm` (ex.: `seg`). Fora do horário dá para montar a sacola, mas não enviar.

Com `chavePix` preenchida, quem escolhe Pix recebe um **QR Code com o valor do pedido** (padrão BR Code do Banco Central, com CRC16), sem gateway e sem taxa.
Editou e salvou → recarregou o site, já mudou. Se a planilha falhar, o site usa `data/cardapio.json`.
