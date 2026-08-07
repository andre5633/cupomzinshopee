function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

async function carregarLinks() {
  const lista = document.getElementById('link-list');

  try {
    const resposta = await fetch('links.json', { cache: 'no-store' });
    const links = await resposta.json();

    if (!Array.isArray(links) || links.length === 0) {
      lista.innerHTML = '<li class="link-list__empty">Nenhum link cadastrado ainda.</li>';
      return;
    }

    lista.innerHTML = links.map(({ titulo, url, icone }) => `
      <li>
        <a class="link-button" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
          ${icone ? escapeHtml(icone) + ' ' : ''}${escapeHtml(titulo)}
        </a>
      </li>
    `).join('');
  } catch (erro) {
    lista.innerHTML = '<li class="link-list__empty">Não foi possível carregar os links agora.</li>';
    console.error('Erro ao carregar links.json:', erro);
  }
}

carregarLinks();
