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

let video;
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
}

async function load() {
  try {
    const { notebooks, recent } = await call({ type: 'list' });
    status('');
    if (video) renderAdd(notebooks, recent, video);
    renderFree(notebooks);
  } catch (e) {
    status(e.message);
  }
}

function show(tab) {
  if (tab === 'add' && !video) tab = 'free';
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('section').forEach((s) => (s.hidden = s.id !== tab));
}

const SEED = [
  { name: 'Summary', text: 'Summarize this video: the main idea in one sentence, then the 5 most important points.' },
  { name: 'Study', text: 'Teach me the content of this video. Explain the core concepts simply, with one concrete example each, then ask me 3 questions to check my understanding, one at a time.' },
  { name: 'Worth watching?', text: 'Is this video worth watching in full? Tell me what it covers, what is new versus common knowledge, and which parts are worth watching.' },
  { name: 'Takeaways', text: 'List the practical takeaways from this video as concrete actions I can apply.' },
];
let prompts = [];
const save = () => {
  $('#active').textContent = `After import: ${prompts.find((p) => p.on)?.name || 'Off'}`;
  chrome.storage.local.set({ prompts });
};

function renderPrompts(open) {
  const pick = (p) => () => {
    prompts.forEach((q) => (q.on = q === p));
    save();
  };
  const radio = (checked, p) => el('input', { type: 'radio', name: 'prompt', checked, onchange: pick(p) });
  $('#prompts').replaceChildren(
    el('li', {}, el('label', {}, radio(!prompts.some((p) => p.on)), 'Off')),
    ...prompts.map((p, i) => {
      const name = el('button', { textContent: p.name, onclick: () => renderPrompts(open === i ? -1 : i) });
      const remove = el('button', { className: 'meta', textContent: '×', title: 'Delete', onclick: () => {
        prompts.splice(i, 1);
        save();
        renderPrompts();
      } });
      const edit = open === i && el('div', { className: 'edit' },
        el('input', { value: p.name, oninput: (e) => save((name.textContent = p.name = e.target.value)) }),
        el('textarea', { rows: 4, value: p.text, oninput: (e) => save((p.text = e.target.value)) }));
      return el('li', {}, el('div', { className: 'row' }, radio(!!p.on, p), name, remove), ...(edit ? [edit] : []));
    }),
  );
}

$('#new').onclick = () => {
  prompts.push({ name: 'New prompt', text: '' });
  save();
  renderPrompts(prompts.length - 1);
};
chrome.storage.local.get('prompts').then((data) => {
  prompts = data.prompts ?? SEED;
  save();
  renderPrompts();
});
document.querySelector('nav').onclick = ({ target: { dataset: { tab } } }) => {
  if (!tab) return;
  chrome.storage.local.set({ tab });
  show(tab);
};
$('#active').onclick = () => show('prompt');
Promise.all([videoUrl(), chrome.storage.local.get('tab')]).then(([url, { tab = 'add' }]) => {
  video = url;
  $('[data-tab=add]').hidden = !url;
  show(tab);
  load();
});
