# ÚNICA Personalizarte — site

Site da **ÚNICA Personalizarte** (@unica_personalizarte, Vila do Conde): bordados, estampados DTF, personalização
UV e retratos 3D feitos a partir das fotografias dos clientes («Transformo fotografias em lembranças únicas»).
Escolhe-se a peça e a personalização (o que bordar, tipo de bordado, tamanho, nome…), junta-se ao pedido e o pedido
segue pelo WhatsApp da marca, já escrito; a marca responde com o preço, o prazo e o desenho para aprovar.

- Pré-visualização: https://renatovalente5.github.io/unica-personalizarte/ (noindex). É a proposta B «Ateliê»
  (linho, logótipo ao centro, capa com o vídeo da máquina a bordar; Mona Sans), a que o Renato escolheu a 29 nov 2026.
  A A «Ponto» e a C «Retalho» saíram do site (estão no histórico do git até ao commit 5cc1dd5); os endereços antigos
  (/propostas/b/… e /propostas/c/…) reencaminham para as páginas da raiz.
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
