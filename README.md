# Cupomzin Shopee — Página de Links

Página estilo Linktree do Cupomzin Shopee, feita em HTML/CSS/JS puro (sem build, sem frameworks) para publicar direto no Cloudflare (Workers/Pages).

## Estrutura

```
index.html    → estrutura da página
style.css     → estilos (cores, fontes, layout)
script.js     → lê o links.json e monta os botões na tela
links.json    → a lista de links
assets/       → favicon e imagem de compartilhamento (Open Graph)
wrangler.toml → configuração de deploy do Cloudflare (site estático)
admin/        → painel local para editar os links (não é publicado no site)
```

## Painel local (jeito mais fácil de editar)

Em vez de mexer no `links.json` na mão, rode o painel:

```
node admin/server.js
```

Ele abre sozinho em `http://localhost:5757`. Lá dá pra:

- editar o ícone (emoji), título e URL de cada link;
- reordenar com as setas ▲▼ (ou arrastando pelo `⠿`);
- adicionar ou remover links;
- ver uma prévia ao vivo de como fica na bio;
- clicar em **"🚀 Salvar e publicar"**, que salva o `links.json`, faz `git add` + `commit` + `push` automaticamente — o Cloudflare detecta o push e refaz o deploy sozinho.

O botão **"💾 Salvar"** só grava o arquivo local, sem publicar (bom pra ir ajustando antes de mandar pro ar).

Se o `git push` falhar (ex: nunca fez login do git nessa máquina), o painel avisa e o commit já fica feito — é só rodar `git push` manualmente no terminal uma vez.

## Editar o links.json na mão (alternativa)

Cada link é um item assim:

```json
{ "icone": "🛍️", "titulo": "Cupom da Semana", "url": "https://shopee.com.br/..." }
```

- `icone` é opcional (pode remover o campo ou deixar vazio `""`).
- Para **adicionar** um link novo, copie um bloco, cole abaixo e mude os valores (não esqueça da vírgula entre os itens).
- Para **remover**, apague o bloco `{ ... }` inteiro (e a vírgula sobrando, se for o último item).

Depois de editar na mão, salve o arquivo e rode `git add links.json`, `git commit -m "..."`, `git push` você mesmo.

⚠️ Atenção ao formato: cada item fica entre `{ }`, os itens ficam dentro de colchetes `[ ]`, e é preciso vírgula entre um item e outro (menos depois do último). Se a página parar de mostrar os links, o motivo mais comum é uma vírgula faltando ou sobrando no JSON.

## Rodar o site localmente (opcional)

Como o `script.js` usa `fetch()` para ler o `links.json`, abrir o `index.html` direto no navegador (`file://`) pode não carregar os links por causa de restrições do navegador. Para testar localmente, suba um servidor simples na pasta do projeto:

```
python -m http.server 8080
```

e acesse `http://localhost:8080`.

## Deploy

O deploy é feito pelo Cloudflare (Workers/Pages) conectado a este repositório do GitHub. O `wrangler.toml` já diz pra publicar a pasta raiz como site estático — não é necessário nenhum build. Cada `git push` na branch `main` (feito manualmente ou pelo painel local) dispara um novo deploy automaticamente.
