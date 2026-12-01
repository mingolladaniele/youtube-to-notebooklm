const $ = (s) => document.querySelector(s);
const status = (text) => ($('#status').textContent = text);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function call(msg) {
  const res = await chrome.runtime.sendMessage(msg);
  if (res.error) throw new Error(res.error);
  return res.data;
}

async function videoUrl() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url && new URL(tab.url);
  const v = url?.hostname === 'www.youtube.com' && url.pathname === '/watch' && url.searchParams.get('v');
  return v && `https://www.youtube.com/watch?v=${v}`;
}

function renderAdd(notebooks, recent, url) {
  const rank = (n) => (recent.includes(n.id) ? recent.indexOf(n.id) : recent.length);
  const sorted = [...notebooks].sort((a, b) => rank(a) - rank(b) || b.updated - a.updated);
  $('#add ul').replaceChildren(...sorted.map((n) => {
    const full = n.sources >= 50;
    const button = el('button', { disabled: full }, el('span', { className: 'name', textContent: n.title }),
      el('span', { className: 'meta', textContent: full ? 'Full (50 sources)' : `${n.sources} sources` }));
    button.onclick = async () => {
      status(`Adding to ${n.title}…`);
      try {
        await call({ type: 'add', id: n.id, url });
        status(`Added to ${n.title}.`);
      } catch (e) {
        status(e.message);
      }
    };
    return el('li', {}, button);
  }));
  $('#add').hidden = false;
}

function renderFree(notebooks) {
  const del = $('#delete');
  const picked = () => [...document.querySelectorAll('#free input:checked')].map((c) => c.value);
  const reset = () => {
    del.dataset.armed = '';
    del.disabled = !picked().length;
    del.textContent = 'Delete selected';
  };
  $('#count').textContent = `${notebooks.length}/100 notebooks`;
  $('#free ul').replaceChildren(...[...notebooks].sort((a, b) => a.created - b.created).map((n) => {
    const date = new Date(n.created * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return el('li', {}, el('label', {}, el('input', { type: 'checkbox', value: n.id, onchange: reset }),
      el('span', { className: 'name', textContent: n.title }), el('span', { className: 'meta', textContent: `${date} · ${n.sources} sources` })));
  }));
  del.onclick = async () => {
    const ids = picked();
    if (!del.dataset.armed) {
      del.dataset.armed = '1';
      del.textContent = `Delete ${ids.length} notebook${ids.length > 1 ? 's' : ''} for good? Click to confirm`;
      return;
    }
    del.disabled = true;
    status('Deleting…');
    try {
      await call({ type: 'remove', ids });
      await load();
      status(`Deleted ${ids.length}.`);
    } catch (e) {
      status(e.message);
    }
  };
  reset();
  $('#free').hidden = false;
}

async function load() {
  try {
    const [{ notebooks, recent }, url] = await Promise.all([call({ type: 'list' }), videoUrl()]);
    status('');
    if (url) renderAdd(notebooks, recent, url);
    renderFree(notebooks);
  } catch (e) {
    status(e.message);
  }
}

load();
