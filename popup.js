'use strict';

const api = globalThis.browser ?? globalThis.chrome;
const button = document.getElementById('copy');
const statusEl = document.getElementById('status');
const statsEl = document.getElementById('stats');
const fmt = new Intl.NumberFormat();

function say(text, kind) {
  statusEl.textContent = text;
  statusEl.className = kind || '';
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    // Fallback for browsers that block the async clipboard in popups.
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) throw err;
  }
}

button.addEventListener('click', async () => {
  button.disabled = true;
  statsEl.hidden = true;
  say('Reading the page…');
  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id === undefined) throw new Error('no-tab');
    const results = await api.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['lib/md.js', 'content.js']
    });
    const data = results && results[0] && results[0].result;
    if (!data) throw new Error('no-result');
    if (data.empty) {
      say('No readable text found on this page.', 'bad');
      return;
    }
    await copyText(data.markdown);
    document.getElementById('words').textContent = fmt.format(data.words);
    document.getElementById('characters').textContent = fmt.format(data.characters);
    document.getElementById('tokens').textContent = '≈ ' + fmt.format(data.tokens);
    statsEl.hidden = false;
    say(data.scope === 'selection' ? 'Selection copied.' : 'Page copied.', 'ok');
  } catch (err) {
    say('This page can’t be read. Browser pages and store pages are blocked by the browser.', 'bad');
  } finally {
    button.disabled = false;
  }
});
