let links = [];
let dragIndex = null;

const editorEl = document.getElementById('link-editor');
const previewListEl = document.getElementById('preview-list');
const rowTemplate = document.getElementById('link-row-template');
const statusBadge = document.getElementById('status-badge');
const logEl = document.getElementById('log');

function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function setStatusBadge(texto, classe) {
  statusBadge.textContent = texto;
  statusBadge.className = 'status-badge' + (classe ? ' ' + classe : '');
}

function showLog(texto) {
  logEl.hidden = false;
  logEl.textContent = texto;
}

async function carregarStatus() {
  try {
    const resp = await fetch('/api/status');
    const data = await resp.json();
    if (data.pendente) {
      setStatusBadge('⚠️ alterações não publicadas', 'pendente');
    } else {
      setStatusBadge('✅ tudo publicado', 'publicado');
    }
  } catch (_) {
    setStatusBadge('sem info de status', '');
  }
}

async function carregarLinks() {
  const resp = await fetch('/api/links');
  const data = await resp.json();
  if (!data.ok) {
    showLog('Erro ao carregar links.json: ' + data.error);
    return;
  }
  links = data.links.map((l) => ({ icone: l.icone || '', titulo: l.titulo || '', url: l.url || '' }));
  render();
}

function render() {
  renderEditor();
  renderPreview();
}

function renderEditor() {
  editorEl.innerHTML = '';
  links.forEach((link, index) => {
    const node = rowTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.index = String(index);

    const icone = node.querySelector('.field-icone');
    const titulo = node.querySelector('.field-titulo');
    const url = node.querySelector('.field-url');

    icone.value = link.icone;
    titulo.value = link.titulo;
    url.value = link.url;

    icone.addEventListener('input', () => { links[index].icone = icone.value; renderPreview(); });
    titulo.addEventListener('input', () => { links[index].titulo = titulo.value; renderPreview(); });
    url.addEventListener('input', () => {
      links[index].url = url.value;
      url.classList.toggle('invalid', url.value.trim().length > 0 && !/^https?:\/\/|^mailto:|^tel:|^\//i.test(url.value.trim()));
      renderPreview();
    });

    node.querySelector('.move-up').addEventListener('click', () => moveLink(index, -1));
    node.querySelector('.move-down').addEventListener('click', () => moveLink(index, 1));
    node.querySelector('.remove').addEventListener('click', () => removeLink(index));

    node.querySelector('.move-up').disabled = index === 0;
    node.querySelector('.move-down').disabled = index === links.length - 1;

    node.addEventListener('dragstart', () => {
      dragIndex = index;
      node.classList.add('dragging');
    });
    node.addEventListener('dragend', () => {
      node.classList.remove('dragging');
    });
    node.addEventListener('dragover', (e) => {
      e.preventDefault();
      node.classList.add('drag-over');
    });
    node.addEventListener('dragleave', () => node.classList.remove('drag-over'));
    node.addEventListener('drop', (e) => {
      e.preventDefault();
      node.classList.remove('drag-over');
      if (dragIndex === null || dragIndex === index) return;
      const [moved] = links.splice(dragIndex, 1);
      links.splice(index, 0, moved);
      dragIndex = null;
      render();
    });

    editorEl.appendChild(node);
  });
}

function renderPreview() {
  if (links.length === 0) {
    previewListEl.innerHTML = '<li class="link-list__empty--preview">Nenhum link ainda. Adicione um ao lado.</li>';
    return;
  }
  previewListEl.innerHTML = links.map(({ titulo, url, icone }) => `
    <li>
      <a class="link-button" href="${escapeHtml(url || '#')}" target="_blank" rel="noopener noreferrer" onclick="return false">
        ${icone ? escapeHtml(icone) + ' ' : ''}${escapeHtml(titulo || 'Sem título')}
      </a>
    </li>
  `).join('');
}

function moveLink(index, delta) {
  const novoIndex = index + delta;
  if (novoIndex < 0 || novoIndex >= links.length) return;
  const [item] = links.splice(index, 1);
  links.splice(novoIndex, 0, item);
  render();
}

function removeLink(index) {
  links.splice(index, 1);
  render();
}

document.getElementById('add-link').addEventListener('click', () => {
  links.push({ icone: '', titulo: '', url: '' });
  render();
  const rows = editorEl.querySelectorAll('.link-row');
  const last = rows[rows.length - 1];
  if (last) last.querySelector('.field-icone').focus();
});

async function salvar() {
  const resp = await fetch('/api/links', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(links),
  });
  const data = await resp.json();
  if (!data.ok) {
    throw new Error(data.error || 'Erro desconhecido ao salvar.');
  }
}

document.getElementById('save-local').addEventListener('click', async () => {
  const btn = document.getElementById('save-local');
  btn.disabled = true;
  try {
    await salvar();
    showLog('Links salvos em links.json (ainda não publicados).');
    carregarStatus();
  } catch (erro) {
    showLog('Erro ao salvar: ' + erro.message);
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('publish').addEventListener('click', async () => {
  const btnPublish = document.getElementById('publish');
  const btnSave = document.getElementById('save-local');
  btnPublish.disabled = true;
  btnSave.disabled = true;
  try {
    await salvar();
    const mensagem = document.getElementById('commit-message').value.trim();
    const resp = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensagem }),
    });
    const data = await resp.json();

    if (data.semAlteracoes) {
      showLog('Nada para publicar — o links.json já está igual ao do repositório.');
      setStatusBadge('✅ tudo publicado', 'publicado');
      return;
    }

    const linhas = (data.logs || []).map((l) => `$ git ${l.passo.replace(/^git /, '')}\n${l.stdout}${l.stderr ? '\n' + l.stderr : ''}`);
    showLog(linhas.join('\n\n'));

    if (data.ok) {
      setStatusBadge('✅ publicado — Cloudflare vai fazer o deploy', 'publicado');
    } else {
      setStatusBadge('❌ erro ao publicar', 'erro');
      showLog((linhas.join('\n\n') + '\n\n' + (data.error || '')).trim());
    }
  } catch (erro) {
    showLog('Erro ao publicar: ' + erro.message);
    setStatusBadge('❌ erro ao publicar', 'erro');
  } finally {
    btnPublish.disabled = false;
    btnSave.disabled = false;
  }
});

carregarLinks();
carregarStatus();
