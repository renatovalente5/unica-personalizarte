# ÚNICA Personalizarte — site

Site da **ÚNICA Personalizarte** (@unica_personalizarte, Vila do Conde): bordados, estampados DTF, personalização
UV e retratos 3D feitos a partir das fotografias dos clientes («Transformo fotografias em lembranças únicas»).
Escolhe-se a peça e a personalização (o que bordar, tipo de bordado, tamanho, nome…), junta-se ao pedido e o pedido
segue pelo WhatsApp da marca, já escrito; a marca responde com o preço, o prazo e o desenho para aprovar.

- Pré-visualização: https://renatovalente5.github.io/unica-personalizarte/ (noindex). Três sites para a marca
  escolher, cada um com o seu cabeçalho, rodapé, início, loja, ficha e pedido (o conteúdo, o pedido e os textos
  legais são os mesmos):
  - A «Ponto» na raiz — creme e castanho do logótipo, o pesponto tracejado; Baloo 2 + Instrument Sans;
  - B «Ateliê» em `/propostas/b/` — linho, logótipo ao centro, capa com o vídeo da máquina a bordar; Mona Sans;
  - C «Retalho» em `/propostas/c/` — branca e laranja, cabeçalho em cápsula; Comfortaa + Golos Text.
- Conteúdo: `content/marca.json` (textos, contactos, envios, com as fontes) e `content/pecas.json` (23 peças em
  quatro tipos: Bordados, Estampados, Utilidades e Retrato 3D, com as opções de cada uma). Os preços que a marca
  ainda não disse, a identificação de quem vende, o email, os portes, o prazo e os pagamentos aparecem
  «[por confirmar: …]» e o `testar.mjs --final` não deixa ir para o ar assim.
- Imagens: `content/fotos.json` (recortes das publicações e dos reels da marca, sem os textos por cima) →
  `scripts/imagens.py` → `assets/img/`. O vídeo da capa B é um reel deles (`assets/video/maquina.mp4`).
- Marca: `assets/marca/` — o logótipo deles sem redesenhar (o creme tirado do ficheiro de 1080 px).

```sh
python3 -I scripts/imagens.py          # versões web das fotografias (só quando content/fotos.json muda)
sh scripts/construir.sh                # gera _site/ (local: node scripts/servir.mjs → http://127.0.0.1:8998)
node scripts/testar.mjs                # páginas, ligações, imagens, WhatsApp, Livro de Reclamações, frases proibidas
```
