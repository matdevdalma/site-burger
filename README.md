# John Burgers 🔥

Site cinematográfico de uma hamburgueria fictícia: o scroll controla um vídeo real do burger sendo virado na grelha, a fumaça conta a história do blend e os clássicos passam numa galeria horizontal. O cardápio muda de cara e vira um app de delivery, com sacola e pedido pelo WhatsApp.

**Ao vivo:** https://matdevdalma.github.io/site-burger/

## O que tem de interessante

| Parte | Técnica |
|---|---|
| Carregamento | O nome da marca "enche de fogo" conforme os frames da cena 1 baixam; brilho de brasa segue o mouse. Some sozinho em no máximo 7s. |
| Cena 1 — a virada | Vídeo quebrado em 144 frames (ffmpeg) e desenhado num `<canvas>`; o scroll escolhe o frame (GSAP ScrollTrigger). Parado no topo, um loop "fritando" em vai-e-volta. |
| Letreiro | Faixas infinitas que aceleram com a velocidade do scroll e invertem com a direção. |
| Cena 2 — a fumaça | Segundo trecho do vídeo; palavras "saem da fumaça" (blur + opacidade) e números contam ao entrar. |
| Cena 3 — os clássicos | Scroll vertical vira galeria horizontal (`containerAnimation`): cards abrem com `clip-path`, fotos com parallax. |
| Mobile | As cenas viram carrossel com `scroll-snap`; os vídeos rodam em loop. |
| Desempenho | Celular baixa 1 frame a cada 2; a cena 2 só baixa depois da cena 1; com "economia de dados" ou 2G, vira foto parada. |
| Troca de páginas | View Transitions API: as abas deslizam como carrossel, na direção certa (inclusive no botão voltar). |
| Cardápio editável | O dono edita uma **planilha do Google Sheets** (preço, item esgotado, adicionais, horário, chave Pix) e o site lê como CSV, com parser próprio e JSON de reserva. Textos escapados contra XSS. |
| Cardápio | Dados via `fetch`, busca, abas que acompanham o scroll, sacola no `localStorage`, pedido mínimo, entrega × retirada e mensagem pronta no WhatsApp (`wa.me`). |
| Entrega por km | CEP (ViaCEP) ou GPS → coordenadas (OpenStreetMap) → distância de Haversine × 1,3 → taxa da tabela da planilha. Fora do raio, sugere retirada. |
| Pix | QR Code "copia-e-cola" gerado no navegador com o valor do pedido: campos EMV + CRC16 escritos à mão. |
| Formulários | Validador próprio por atributos (`data-regras`), máscara de telefone e erros acessíveis (`aria-invalid`). |
| Acessibilidade | `prefers-reduced-motion` respeitado em todas as animações. |
| Modelo reaproveitável | `js/config.js` concentra nome, slogan, horário, cores e planilha; `js/marca.js` aplica em todas as páginas. |
| SEO e LGPD | Open Graph, favicon, sitemap, 404, Schema.org `Restaurant`; política de privacidade com botão "apagar meus dados". |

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
index.html            home com as cenas (+ tela de carregamento)
cardapio.html         app de delivery
historia · lojas · trabalhe-conosco · privacidade · projeto (oferta comercial) · 404
css/  base (comum) · home · paginas · cardapio
js/   config (TROQUE AQUI) · marca · carregamento · main · sequencia (vídeo por frames)
      fogo · foguinhos · transicao · nav · paginas · form
      cardapio · planilha · horario · pix · entrega
data/cardapio.json    reserva: produtos, adicionais, tabela de entrega, dados da loja
GUIA-DO-DONO.md       manual de 1 página para quem compra o site
assets/frames/        frames das cenas 1 e 2 (desktop e mobile)
assets/fotos/         fotos dos clássicos
```

## Créditos

Marca, textos, lojas e valores são fictícios (projeto de estudo). Vídeo e fotos ilustrativas do [Pexels](https://www.pexels.com/license/); detalhes em [assets/fotos/CREDITOS.md](assets/fotos/CREDITOS.md).

## Cardápio pela planilha (o dono edita sem mexer em código)

1. No Google Sheets, crie uma planilha com as abas `itens`, `loja`, `adicionais` e `entrega`.
2. Importe os modelos de `data/planilha-modelo/` (*Arquivo → Importar → Upload*, "Substituir a página atual"), um em cada aba.
3. *Compartilhar* → **Qualquer pessoa com o link → Leitor**.
4. Copie o ID do link (o trecho entre `/d/` e `/edit`) para `planilhaId` em `js/config.js`.

O passo a passo para o dono (sem código) está no [GUIA-DO-DONO.md](GUIA-DO-DONO.md).

| Coluna (aba `itens`) | Para quê |
|---|---|
| categoria | Agrupa os itens (na ordem em que aparecem) |
| nome · descricao · preco | Preço aceita `38,90`, `38.9` ou `R$ 38,90` |
| tag | Selo opcional ("Mais vendido", "Picante") |
| foto | Link `https://` de uma imagem (opcional) |
| disponivel | `não` = aparece como **Esgotado**; vazio ou `sim` = à venda |

A aba `adicionais` (opcional) tem `nome`, `preco` e `categorias` (ex.: `Mais pedidos; Burgers da brasa`; vazio = vale para todas). Itens com adicionais abrem um "personalizar" com opções e observação.

A aba `entrega` (opcional) é a tabela por km: `km` (até quantos km) e `taxa`. A última linha é o raio máximo. Sem ela, vale a `taxaEntrega` fixa.

A aba `loja` tem uma linha só: `nome`, `whatsapp` (com DDI, ex.: +55 11 91234-5678), `taxaEntrega`, `pedidoMinimo`, `chavePix`, `cidade`, `lat` e `lng` (posição da loja, para a entrega por km) e, opcionais, `abre`, `fecha` e `fechadoEm`. Vazios, vale o horário do `js/config.js`, o mesmo do rodapé. Fora do horário dá para montar a sacola, mas não enviar.

Com `chavePix` preenchida, quem escolhe Pix recebe um **QR Code com o valor do pedido** (padrão BR Code do Banco Central, com CRC16), sem gateway e sem taxa.
Editou e salvou → recarregou o site, já mudou. Se a planilha falhar, o site usa `data/cardapio.json`.
