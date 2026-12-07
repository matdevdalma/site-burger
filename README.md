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
| Cardápio | Dados em JSON via `fetch`, busca, abas que acompanham o scroll, sacola no `localStorage`, pedido mínimo, entrega × retirada e mensagem pronta no WhatsApp (`wa.me`). |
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
