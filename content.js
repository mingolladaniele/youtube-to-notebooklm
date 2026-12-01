const ICON = 'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5zM3 7c1.1-.35 2.3-.5 3.5-.5 1.7 0 4.15.65 5.5 1.5v11.5c-1.35-.85-3.8-1.5-5.5-1.5-1.2 0-2.4.15-3.5.5z';

function show(button, text, ms) {
  const label = button.querySelector(':scope > span');
  label.textContent = text;
  label.style.marginLeft = text ? '6px' : '';
  button.style.width = text ? 'auto' : '';
  if (ms) setTimeout(() => show(button, ''), ms);
}

async function send(button) {
  const v = new URLSearchParams(location.search).get('v');
  const title = document.querySelector('ytd-watch-metadata h1')?.textContent.trim() || document.title.replace(/ - YouTube$/, '');
  button.disabled = true;
  show(button, 'Sending…');
  const res = await chrome.runtime.sendMessage({ type: 'send', url: `https://www.youtube.com/watch?v=${v}`, title });
  button.disabled = false;
  show(button, res.error ?? (res.data === 'existing' ? 'Opened existing' : 'Done'), res.error ? 8000 : 3000);
}

function inject() {
  if (location.pathname !== '/watch' || document.getElementById('nlm-send')) return;
  const bar = document.querySelector('ytd-watch-metadata #top-level-buttons-computed');
  const share = bar?.querySelector('yt-button-view-model button');
  if (!share) return;
  const button = share.cloneNode(true);
  button.id = 'nlm-send';
  button.title = 'Send to NotebookLM';
  button.setAttribute('aria-label', 'Send to NotebookLM');
  button.style.marginLeft = '8px';
  const svg = button.querySelector('svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = svg.querySelector('path');
  path.setAttribute('d', ICON);
  path.setAttribute('fill-rule', 'evenodd');
  button.querySelector('div').after(document.createElement('span'));
  button.addEventListener('click', () => send(button));
  button.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    chrome.runtime.sendMessage({ type: 'panel' });
  });
  bar.append(button);
}

new MutationObserver(inject).observe(document.documentElement, { childList: true, subtree: true });
