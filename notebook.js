(async () => {
  const id = location.pathname.split('/')[2];
  const { pending = {} } = await chrome.storage.local.get('pending');
  const prompt = pending[id];
  if (!prompt) return;
  delete pending[id];
  await chrome.storage.local.set({ pending });
  for (let i = 0; i < 120; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const box = document.querySelector('textarea.query-box-input');
    const submit = [...(box?.form?.elements ?? [])].find((e) => e.type === 'submit');
    if (!box) continue;
    if (box.value !== prompt) {
      box.value = prompt;
      box.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (submit && !submit.disabled) {
      return submit.click();
    }
  }
})();
