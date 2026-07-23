/** DOM helpers — XSS-safe text rendering */

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function setTextContent(el, text) {
  if (el) el.textContent = text == null ? '' : String(text);
}

function appendParagraphs(container, text) {
  if (!container) return;
  container.replaceChildren();
  String(text || '').split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const p = document.createElement('p');
    p.textContent = trimmed;
    container.appendChild(p);
  });
}

function appendFallbackNote(container, meta = {}) {
  const p = document.createElement('p');
  p.className = 'analysis-fallback-note';

  let prefix = '基于牌义数据库生成';
  if (meta.noConfig) {
    p.append(document.createTextNode(`${prefix} · `));
    const link = document.createElement('a');
    link.href = '#';
    link.className = 'inline-link';
    link.id = 'result-link-ai';
    link.textContent = '连接豆包 AI';
    link.addEventListener('click', e => {
      e.preventDefault();
      AISettings.open(false);
    });
    p.append(link, document.createTextNode(' 可获得深度解读'));
  } else if (meta.error) {
    p.textContent = `${prefix}（${meta.error}）`;
  } else {
    p.textContent = `${prefix}，AI 解读暂不可用`;
  }

  container.appendChild(p);
}
