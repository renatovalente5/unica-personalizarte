# ÚNICA Personalizarte — site

Site da **ÚNICA Personalizarte** (@unica_personalizarte, Vila do Conde): bordados, estampados DTF, personalização
UV e retratos 3D feitos a partir das fotografias dos clientes («Transformo fotografias em lembranças únicas»).
Escolhe-se a peça e a personalização (o que bordar, tipo de bordado, tamanho, nome…), junta-se ao pedido e o pedido
segue pelo WhatsApp da marca, já escrito; a marca responde com o preço, o prazo e o desenho para aprovar.

- No ar em https://unicapersonalizarte.pt/ desde 30 nov 2026 (desde 14 dez 2026 num Worker da Cloudflare só de
  ficheiros, `unica-personalizarte-site`, na rota `unicapersonalizarte.pt/*`; antes o GitHub Pages), ainda
  com noindex: a identificação de quem vende já cá está (22 dez 2026), vai para o Google em janeiro de 2027, quando
  abrirem atividade (`--final=sim` no `.github/workflows/publicar.yml` e `SITE_PRODUCAO = "1"` no painel). É a proposta
  B «Ateliê» (linho, logótipo ao centro, as fotografias das peças na capa; Mona Sans), a que o Renato escolheu a 29 nov 2026.
  A A «Ponto» e a C «Retalho» saíram do site (estão no histórico do git até ao commit 5cc1dd5); os endereços antigos
  (/propostas/b/… e /propostas/c/…) reencaminham para as páginas da raiz.
- **O conteúdo é o que o painel edita** (renatovalente5/unica-painel; as regras são as de `src/lib/regras.mjs`, que o
  painel tem copiadas byte a byte):
  - `content/produtos/<peça>.json` — uma peça por ficheiro (o nome do ficheiro é o fim do endereço,
    /pecas/<tipo>/<peça>/, e nunca muda): nome, fotografias, frase, preço («desde», «Sob orçamento»), as escolhas
    (listas e campos para escrever), a composição do tecido, o tipo, publicada e a posição;
  - `content/categorias.json` (os quatro tipos), `content/inicio.json` (a capa, as mais pedidas e «Quem faz»),
    `content/site.json` (contactos, entregas, prazo, pagamento e os dados legais);
  - `content/paginas/sobre.md` e `como-encomendar.md` (a cabeça «chave: valor», `---` e o texto);
  - `media/fotos/<nome>.jpg` + `content/fotos.json` (a descrição e o ponto de foco de cada uma).
  O que a marca ainda não disse (preços, email, portes, prazo, pagamentos, identificação) aparece «[por confirmar: …]»
  e o `testar.mjs --final` não deixa ir para o ar assim.
- Imagens: `scripts/imagens.py` faz as versões web (e as miniaturas do painel) em `.cache/imagens/`; o workflow
  corre-o com o Pillow e guarda a cache entre publicações. As fotografias de partida são recortes das publicações e
  dos reels da marca (`_cliente/ferramentas/exportar-biblioteca.py`, 29 nov 2026). O vídeo da capa é um reel deles
  (`assets/video/maquina.mp4`).
- Marca: `assets/marca/` — o logótipo deles sem redesenhar (o creme tirado do ficheiro de 1080 px).

```sh
sh scripts/construir.sh                # as versões web das fotografias e o _site/ (local: node scripts/servir.mjs → http://127.0.0.1:8998)
node scripts/testar.mjs                # páginas, ligações, imagens, WhatsApp, Livro de Reclamações, frases proibidas
```
(No Mac, o Pillow está no `python3` do sistema, nas bibliotecas do utilizador: `PYTHON=/usr/bin/python3`.)
