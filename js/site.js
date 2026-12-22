// Copy buttons: put the install line on the clipboard and say so.
document.querySelectorAll('[data-cmd]').forEach((box) => {
  const input = box.querySelector('.cmd-text');
  const btn = box.querySelector('.cmd-copy');
  const live = document.createElement('span');
  live.className = 'visually-hidden';
  live.setAttribute('aria-live', 'polite');
  box.appendChild(live);
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(input.textContent);
    } catch {
      // fallback for browsers without the async clipboard (plain http, old Safari)
      const r = document.createRange(); r.selectNodeContents(input);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      document.execCommand('copy');
    }
    btn.textContent = 'Copied';
    btn.dataset.done = '';
    live.textContent = 'Install command copied';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { btn.textContent = 'Copy'; delete btn.dataset.done; live.textContent = ''; }, 2000);
  });
});

// Alert picker: a tablist that swaps the screenshot. Arrow keys move between tabs.
const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
const img = document.getElementById('alert-img');
const panel = document.getElementById('alert-panel');
const caption = document.getElementById('alert-caption');
if (tabs.length && img && panel && caption) {
  tabs.forEach((t) => { new Image().src = t.dataset.src; });
  const select = (t, focus) => {
    tabs.forEach((o) => { const on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; });
    img.src = t.dataset.src;
    caption.textContent = 'Mixy says: ' + t.dataset.alt;
    panel.setAttribute('aria-labelledby', t.id);
    if (focus) t.focus();
  };
  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
}
