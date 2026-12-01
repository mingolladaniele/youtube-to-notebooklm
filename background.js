const BASE = 'https://notebook.google.com';
const ERR = {
  auth: 'Sign in to notebook.google.com first.',
  api: 'Google changed the NotebookLM API. This extension needs an update.',
  video: 'NotebookLM rejected this video: no captions, private, or uploaded less than 72h ago.',
  full: 'This notebook is full (50 sources).',
  limit: 'You have 100 notebooks. Free up space first.',
};

const PROMPTS = {
  Summary: 'Summarize this video: the main idea in one sentence, then the 5 most important points.',
  Study: 'Teach me the content of this video. Explain the core concepts simply, with one concrete example each, then ask me 3 questions to check my understanding, one at a time.',
  'Worth watching?': 'Is this video worth watching in full? Tell me what it covers, what is new versus common knowledge, and which parts are worth watching.',
  Takeaways: 'List the practical takeaways from this video as concrete actions I can apply.',
};

async function tokens() {
  const html = await fetch(`${BASE}/`, { credentials: 'include' }).then((r) => r.text(), () => '');
  const get = (key) => html.match(new RegExp(`"${key}":"([^"]+)"`))?.[1];
  const bl = get('cfb2h');
  const at = get('SNlM0e');
  if (!bl || !at) throw new Error(ERR.auth);
  return { bl, at };
}

async function rpc({ bl, at }, id, args, path = '/') {
  const query = new URLSearchParams({ rpcids: id, 'source-path': path, bl, _reqid: String(1e5 + Math.floor(Math.random() * 9e5)), rt: 'c' });
  const body = new URLSearchParams({ 'f.req': JSON.stringify([[[id, JSON.stringify(args), null, 'generic']]]), at });
  const res = await fetch(`${BASE}/_/LabsTailwindUi/data/batchexecute?${query}`, { method: 'POST', credentials: 'include', body });
  if (!res.ok) throw new Error(ERR.api);
  for (const line of (await res.text()).split('\n')) {
    if (!line.startsWith('[')) continue;
    const hit = JSON.parse(line).find((e) => e[0] === 'wrb.fr' && e[1] === id);
    if (hit) return hit[2] && JSON.parse(hit[2]);
  }
  throw new Error(ERR.api);
}

async function notebooks(t) {
  const data = await rpc(t, 'wXbhsf', [null, 1, null, [2]]);
  return (data?.[0] ?? []).map((n) => ({
    id: n[2],
    title: n[0]?.trim() || 'Untitled notebook',
    sources: n[1]?.length ?? 0,
    videos: (n[1] ?? []).map((source) => source[2]?.[5]?.[1]),
    created: n[5]?.[8]?.[0] ?? 0,
    updated: n[5]?.[5]?.[0] ?? 0,
  }));
}

async function addSource(t, id, url) {
  const added = await rpc(t, 'izAoDd', [[[null, null, null, null, null, null, null, [url]]], id], `/notebook/${id}`);
  if (!added) throw new Error(ERR.video);
  const { recent = [] } = await chrome.storage.local.get('recent');
  await chrome.storage.local.set({ recent: [id, ...recent.filter((r) => r !== id)].slice(0, 50) });
}

const handlers = {
  async send({ url, title }) {
    const t = await tokens();
    const list = await notebooks(t);
    const found = list.find((n) => n.videos.includes(new URL(url).searchParams.get('v')));
    if (found) {
      chrome.tabs.create({ url: `${BASE}/notebook/${found.id}` });
      return 'existing';
    }
    if (list.length >= 100) throw new Error(ERR.limit);
    const id = (await rpc(t, 'CCqFvf', [title]))?.[2];
    if (!id) throw new Error(ERR.api);
    try {
      await addSource(t, id, url);
    } catch (e) {
      await rpc(t, 'WWINqb', [[id], [2]]).catch(() => {});
      throw e;
    }
    const { after = 'Summary', custom = '', pending = {} } = await chrome.storage.local.get(['after', 'custom', 'pending']);
    const prompt = after === 'Custom' ? custom.trim() : PROMPTS[after];
    if (prompt) await chrome.storage.local.set({ pending: { ...pending, [id]: prompt } });
    chrome.tabs.create({ url: `${BASE}/notebook/${id}` });
  },
  async add({ id, url }) {
    const t = await tokens();
    const nb = (await notebooks(t)).find((n) => n.id === id);
    if (nb?.sources >= 50) throw new Error(ERR.full);
    await addSource(t, id, url);
  },
  async list() {
    const { recent = [] } = await chrome.storage.local.get('recent');
    return { notebooks: await notebooks(await tokens()), recent };
  },
  async remove({ ids }) {
    const t = await tokens();
    for (const id of ids) await rpc(t, 'WWINqb', [[id], [2]]);
  },
  panel: () => chrome.action.openPopup(),
};

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  handlers[msg.type](msg).then(
    (data) => reply({ data }),
    (e) => reply({ error: Object.values(ERR).includes(e.message) ? e.message : ERR.api }),
  );
  return true;
});
