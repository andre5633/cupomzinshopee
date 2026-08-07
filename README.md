# Cupomzin Shopee — Página de Links

Página estilo Linktree do Cupomzin Shopee, feita em HTML/CSS/JS puro (sem build, sem frameworks) para publicar direto no Cloudflare Pages.

## Estrutura

```
index.html    → estrutura da página
style.css     → estilos (cores, fontes, layout)
script.js     → lê o links.json e monta os botões na tela
links.json    → a lista de links (o único arquivo que você precisa editar)
assets/       → favicon e imagem de compartilhamento (Open Graph)
```

## Como adicionar, editar ou remover um link

Abra o arquivo **`links.json`**. Cada link é um item assim:

```json
{ "titulo": "🛍️ Cupom da Semana", "url": "https://shopee.com.br/..." }
```

- Para **adicionar** um link novo, copie uma linha, cole abaixo e mude o título e a URL (não esqueça da vírgula entre os itens).
- Para **editar**, só troque o texto do `"titulo"` ou o endereço do `"url"`.
- Para **remover**, apague o bloco `{ ... }` inteiro (e a vírgula sobrando, se for o último item).
- O emoji no início do título é só decoração — pode trocar por outro ou tirar.

Depois de editar, salve o arquivo, dê commit e push — não precisa mexer em nenhum outro arquivo.

⚠️ Atenção ao formato: cada item fica entre `{ }`, os itens ficam dentro de colchetes `[ ]`, e é preciso vírgula entre um item e outro (menos depois do último). Se a página parar de mostrar os links, o motivo mais comum é uma vírgula faltando ou sobrando no JSON.

## Rodar localmente (opcional)

Como o `script.js` usa `fetch()` para ler o `links.json`, abrir o `index.html` direto no navegador (`file://`) pode não carregar os links por causa de restrições do navegador. Para testar localmente, suba um servidor simples na pasta do projeto, por exemplo:

```
python -m http.server 8080
```

e acesse `http://localhost:8080`.

## Deploy

O deploy no Cloudflare Pages é feito manualmente pelo dashboard, conectando este repositório do GitHub. Não é necessário nenhum comando de build — pode deixar o campo de build vazio (site estático).
