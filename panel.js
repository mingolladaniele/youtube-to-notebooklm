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

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function renderAdd(notebooks, recent, url) {
  const rank = (n) => (recent.includes(n.id) ? recent.indexOf(n.id) : recent.length);
  const sorted = [...notebooks].sort((a, b) => rank(a) - rank(b) || b.updated - a.updated);
  $('#add ul').replaceChildren(...sorted.map((n) => {
    const full = n.sources >= 50;
    const button = el('button', { disabled: full }, el('span', { className: 'name', textContent: n.title }),
      el('span', { className: 'meta', textContent: full ? 'Full (50 sources)' : plural(n.sources, 'source') }));
    button.onclick = async () => {
      status(`Adding to ${n.title}…`);
      try {
        await call({ type: 'add', id: n.id, url });
        await load();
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
  const all = $('#all');
  const boxes = () => [...document.querySelectorAll('#free ul input')];
  const picked = () => boxes().filter((c) => c.checked).map((c) => c.value);
  let last = 0;
  const update = () => {
    const count = picked().length;
    all.checked = count > 0 && count === boxes().length;
    all.indeterminate = count > 0 && !all.checked;
    del.dataset.armed = '';
    del.disabled = !count;
    del.textContent = 'Delete selected';
  };
  $('#count').textContent = `${notebooks.length}/100 notebooks`;
  $('#free ul').replaceChildren(...[...notebooks].sort((a, b) => a.created - b.created).map((n) => {
    const date = new Date(n.created * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return el('li', {}, el('label', {}, el('input', { type: 'checkbox', value: n.id }),
      el('span', { className: 'name' }, n.title, el('span', { className: 'meta', textContent: `${date} · ${plural(n.sources, 'source')}` }))));
  }));
  $('#free ul').onclick = (e) => {
    const list = boxes();
    const i = list.indexOf(e.target);
    if (i < 0) return;
    if (e.shiftKey) list.slice(Math.min(last, i), Math.max(last, i) + 1).forEach((c) => (c.checked = e.target.checked));
    last = i;
    update();
  };
  all.onchange = () => {
    boxes().forEach((c) => (c.checked = all.checked));
    update();
  };
  del.onclick = async () => {
    const ids = picked();
    if (!del.dataset.armed) {
      del.dataset.armed = '1';
      del.textContent = `Delete ${plural(ids.length, 'notebook')}? Click again to confirm`;
      return;
    }
    del.disabled = true;
    status('Deleting…');
    try {
      await call({ type: 'remove', ids });
      await load();
      status(`Deleted ${plural(ids.length, 'notebook')}.`);
    } catch (e) {
      status(e.message);
    }
  };
  update();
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

chrome.storage.local.get(['after', 'custom']).then(({ after = 'Summary', custom = '' }) => {
  $('#prompt').value = after;
  $('#custom').value = custom;
  $('#custom').hidden = after !== 'Custom';
});
$('#prompt').onchange = () => {
  chrome.storage.local.set({ after: $('#prompt').value });
  $('#custom').hidden = $('#prompt').value !== 'Custom';
};
$('#custom').oninput = () => chrome.storage.local.set({ custom: $('#custom').value });
load();
