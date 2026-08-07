/*
 * Painel local do Cupomzin Shopee.
 * Servidor sem dependencias externas (so Node built-ins) para:
 *  - ler/gravar o links.json do site
 *  - publicar (git add + commit + push) com um clique
 *
 * Uso: node admin/server.js   (abre http://localhost:5757)
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { exec } = require('child_process');

const PORT = 5757;
const ROOT = path.join(__dirname, '..');
const LINKS_PATH = path.join(ROOT, 'links.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const STYLE_PATH = path.join(ROOT, 'style.css');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

function git(args) {
  return new Promise((resolve) => {
    execFile('git', args, { cwd: ROOT }, (error, stdout, stderr) => {
      resolve({ ok: !error, code: error ? error.code : 0, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('Corpo da requisição muito grande'));
        req.destroy();
        return;
      }
      data += chunk;
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function validarLinks(data) {
  if (!Array.isArray(data)) return 'O conteúdo precisa ser uma lista de links.';
  for (const [i, item] of data.entries()) {
    if (typeof item !== 'object' || item === null) return `Item ${i + 1} inválido.`;
    if (typeof item.titulo !== 'string' || !item.titulo.trim()) return `Item ${i + 1} está sem título.`;
    if (typeof item.url !== 'string' || !item.url.trim()) return `Item ${i + 1} está sem URL.`;
    if (item.icone !== undefined && typeof item.icone !== 'string') return `Item ${i + 1} tem ícone inválido.`;
  }
  return null;
}

async function handleGetLinks(res) {
  try {
    const raw = fs.readFileSync(LINKS_PATH, 'utf8');
    const data = JSON.parse(raw);
    sendJson(res, 200, { ok: true, links: data });
  } catch (erro) {
    sendJson(res, 500, { ok: false, error: 'Não foi possível ler o links.json: ' + erro.message });
  }
}

async function handleSaveLinks(req, res) {
  try {
    const body = await readBody(req);
    const data = JSON.parse(body);
    const erro = validarLinks(data);
    if (erro) {
      sendJson(res, 400, { ok: false, error: erro });
      return;
    }
    fs.writeFileSync(LINKS_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
    sendJson(res, 200, { ok: true });
  } catch (erro) {
    sendJson(res, 400, { ok: false, error: 'JSON inválido: ' + erro.message });
  }
}

async function handleStatus(res) {
  const status = await git(['status', '--porcelain', '--', 'links.json']);
  sendJson(res, 200, { ok: status.ok, pendente: status.stdout.length > 0, detalhe: status.stdout });
}

async function handlePublish(req, res) {
  const body = await readBody(req).catch(() => '{}');
  let mensagem = 'Atualiza links da bio';
  try {
    const parsed = JSON.parse(body || '{}');
    if (parsed.mensagem && String(parsed.mensagem).trim()) {
      mensagem = String(parsed.mensagem).trim();
    }
  } catch (_) {}

  const logs = [];

  const add = await git(['add', 'links.json']);
  logs.push({ passo: 'git add links.json', ...add });
  if (!add.ok) {
    sendJson(res, 500, { ok: false, logs, error: 'Falha no git add.' });
    return;
  }

  const staged = await git(['diff', '--cached', '--name-only']);
  if (!staged.stdout) {
    sendJson(res, 200, { ok: true, logs, semAlteracoes: true });
    return;
  }

  const commit = await git(['commit', '-m', mensagem]);
  logs.push({ passo: 'git commit', ...commit });
  if (!commit.ok) {
    sendJson(res, 500, { ok: false, logs, error: 'Falha no git commit.' });
    return;
  }

  let push = await git(['push']);
  logs.push({ passo: 'git push', ...push });

  if (!push.ok && /no upstream branch/i.test(push.stderr)) {
    const branch = await git(['rev-parse', '--abbrev-ref', 'HEAD']);
    const branchName = branch.stdout || 'main';
    const retry = await git(['push', '--set-upstream', 'origin', branchName]);
    logs.push({ passo: `git push --set-upstream origin ${branchName}`, ...retry });
    push = retry;
  }

  if (!push.ok) {
    sendJson(res, 500, {
      ok: false,
      logs,
      error: 'O commit foi feito, mas o push falhou. Rode "git push" manualmente no terminal do projeto para ver o motivo (login do GitHub, etc).',
    });
    return;
  }

  sendJson(res, 200, { ok: true, logs });
}

function serveStatic(req, res, urlPath) {
  let filePath;
  if (urlPath === '/site-style.css') {
    filePath = STYLE_PATH;
  } else {
    const safePath = path.normalize(urlPath).replace(/^([./\\])+/, '');
    filePath = path.join(PUBLIC_DIR, safePath === '' || safePath === '.' ? 'index.html' : safePath);
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Proibido');
      return;
    }
  }

  fs.readFile(filePath, (erro, conteudo) => {
    if (erro) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Não encontrado');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(conteudo);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (url.pathname === '/api/links' && req.method === 'GET') {
      await handleGetLinks(res);
    } else if (url.pathname === '/api/links' && req.method === 'PUT') {
      await handleSaveLinks(req, res);
    } else if (url.pathname === '/api/status' && req.method === 'GET') {
      await handleStatus(res);
    } else if (url.pathname === '/api/publish' && req.method === 'POST') {
      await handlePublish(req, res);
    } else if (req.method === 'GET') {
      serveStatic(req, res, url.pathname);
    } else {
      res.writeHead(404);
      res.end();
    }
  } catch (erro) {
    sendJson(res, 500, { ok: false, error: 'Erro interno: ' + erro.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\nPainel do Cupomzin Shopee rodando em ${url}\n`);
  if (process.platform === 'win32') {
    exec(`start "" "${url}"`);
  }
});
