const screen = document.querySelector('#screen');
const boot = document.querySelector('#boot');
const login = document.querySelector('#login');
const desktop = document.querySelector('#desktop');
const windowLayer = document.querySelector('#window-layer');
const launcher = document.querySelector('#launcher');
const appNames = { files: 'Files', notes: 'Notes', settings: 'Settings', about: 'About PrismOS' };
let zIndex = 3;
let toastTimer;
const userFiles = JSON.parse(localStorage.getItem('prism-files') || '[]');

function tick() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const date = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  document.querySelector('#boot-clock').textContent = time;
  document.querySelector('#desktop-clock').textContent = time;
  document.querySelector('#top-clock').textContent = time;
  document.querySelector('#boot-date').textContent = date;
  document.querySelector('#desktop-date').textContent = date;
  document.querySelector('#login-date').textContent = date;
}
tick(); setInterval(tick, 15000);

function toLogin() { boot.classList.add('hidden'); login.classList.remove('hidden'); setTimeout(() => document.querySelector('#password').focus(), 100); }
function toDesktop() { login.classList.add('hidden'); desktop.classList.remove('hidden'); }
boot.addEventListener('click', toLogin);
document.addEventListener('keydown', (event) => { if (!boot.classList.contains('hidden') && (event.key === 'Control' || event.key === 'Enter' || event.key === ' ')) toLogin(); });
document.querySelector('#login-form').addEventListener('submit', (event) => { event.preventDefault(); if (!document.querySelector('#password').value.trim()) { document.querySelector('#login-error').textContent = 'Type a password, or choose Continue to desktop.'; return; } toDesktop(); });
document.querySelector('#skip-login').addEventListener('click', toDesktop);
document.querySelector('#power-button').addEventListener('click', () => { desktop.classList.add('hidden'); login.classList.remove('hidden'); document.querySelector('#password').value = ''; document.querySelector('#login-error').textContent = ''; });

function toast(message) { const element = document.querySelector('#toast'); element.textContent = message; element.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => element.classList.remove('show'), 1900); }
function esc(value) { const node = document.createElement('span'); node.textContent = value; return node.innerHTML; }
function renderFileList(folder = 'Home') {
  const host = document.querySelector('.files-content'); if (!host) return;
  const list = folder === 'Recents' ? [...userFiles].reverse() : userFiles.filter(file => file.folder === folder || folder === 'Home' || folder === 'Library' || folder === 'Search');
  if (!list.length) { host.innerHTML = `<div class="empty-state"><div class="empty-illustration">▱</div><strong>No files yet.</strong><p>Create some and you’ll find them here.</p></div>`; return; }
  host.innerHTML = `<div class="file-list">${list.map((file) => `<div class="file-row"><span class="file-symbol">▤</span><span class="file-name">${esc(file.name)}</span><span>${esc(file.folder)}</span><button aria-label="Delete ${esc(file.name)}" data-delete="${esc(file.id)}">×</button></div>`).join('')}</div>`;
  host.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', () => { const index = userFiles.findIndex((file) => file.id === button.dataset.delete); if (index >= 0) userFiles.splice(index, 1); saveFiles(); renderFileList(folder); }));
}
function saveFiles() { localStorage.setItem('prism-files', JSON.stringify(userFiles)); }
function filesWindow() { return `<div class="files-layout"><aside class="sidebar"><div class="side-label">Locations</div>${[['Library','▦'],['Home','⌂'],['Downloads','↓'],['Documents','▤'],['Pictures','▧'],['Video','▷'],['Audio','♫'],['Desktop','▣'],['Tools','⚙'],['Focus','◉'],['Recents','◷'],['Search','⌕']].map(([name, icon]) => `<button class="side-item ${name === 'Home' ? 'active' : ''}" data-folder="${name}"><span>${icon}</span>${name}</button>`).join('')}</aside><section class="files-main"><div class="files-heading"><h2 class="folder-title">Home</h2><div class="file-actions"><button class="mini-button" data-action="new-folder">New folder</button><button class="mini-button primary" data-action="new-file">+ New file</button></div></div><div class="files-content"></div></section></div>`; }
function appContent(app) {
  if (app === 'files') return filesWindow();
  if (app === 'notes') return `<textarea class="notes-editor" placeholder="Start writing…" aria-label="Notes">${esc(localStorage.getItem('prism-notes') || '')}</textarea>`;
  if (app === 'settings') return `<div class="settings-content"><h2>Settings</h2><div class="setting-row"><div>Appearance<small>Try the Prism lavender color theme</small></div><button class="toggle ${document.body.classList.contains('warm') ? 'on' : ''}" data-action="theme" aria-label="Toggle theme"></button></div><div class="setting-row"><div>About this concept<small>PrismOS browser prototype</small></div><button class="mini-button" data-action="about">Open</button></div></div>`;
  return `<div class="about-content"><div class="about-logo">✦</div><h2>PrismOS</h2><p>I made PrismOS as a desktop concept in Google Slides. This little browser version brings the boot screen, desktop, dock, and file manager to life.</p><p class="version">My concept · Web prototype</p></div>`;
}
function openApp(app) {
  launcher.classList.add('hidden');
  let win = windowLayer.querySelector(`[data-window="${app}"]`);
  if (win) { win.style.zIndex = ++zIndex; win.classList.remove('minimized'); win.style.display = 'flex'; return; }
  win = document.createElement('section'); win.className = `app-window ${app === 'notes' || app === 'about' ? 'small' : ''}`; win.dataset.window = app; win.style.zIndex = ++zIndex;
  win.innerHTML = `<div class="window-titlebar"><span class="window-title">${appNames[app]}</span><div class="window-controls"><button class="minimize" aria-label="Minimize"></button><button class="close" aria-label="Close"></button></div></div><div class="window-body">${appContent(app)}</div>`;
  windowLayer.appendChild(win); document.querySelector('#active-app').textContent = appNames[app];
  win.addEventListener('pointerdown', () => { win.style.zIndex = ++zIndex; document.querySelector('#active-app').textContent = appNames[app]; });
  win.querySelector('.close').addEventListener('click', () => { win.remove(); document.querySelector('#active-app').textContent = 'Desktop'; });
  win.querySelector('.minimize').addEventListener('click', () => { win.classList.add('minimized'); win.style.display = 'none'; });
  const bar = win.querySelector('.window-titlebar'); let drag = null;
  bar.addEventListener('pointerdown', (event) => { if (event.target.closest('button')) return; const rect = win.getBoundingClientRect(); drag = { x: event.clientX - rect.left, y: event.clientY - rect.top }; win.style.transform = 'none'; win.style.left = `${rect.left}px`; win.style.top = `${rect.top}px`; bar.setPointerCapture(event.pointerId); });
  bar.addEventListener('pointermove', (event) => { if (drag) { win.style.left = `${Math.max(0, Math.min(innerWidth - 130, event.clientX - drag.x))}px`; win.style.top = `${Math.max(50, Math.min(innerHeight - 100, event.clientY - drag.y))}px`; } });
  bar.addEventListener('pointerup', () => { drag = null; });
  if (app === 'files') {
    win.querySelectorAll('[data-folder]').forEach((button) => button.addEventListener('click', () => { win.querySelectorAll('[data-folder]').forEach((item) => item.classList.toggle('active', item === button)); win.querySelector('.folder-title').textContent = button.dataset.folder; renderFileList(button.dataset.folder); }));
    win.querySelector('[data-action="new-file"]').addEventListener('click', () => { const name = prompt('Name your file:'); if (!name?.trim()) return; userFiles.push({ id: crypto.randomUUID(), name: name.trim(), folder: win.querySelector('.folder-title').textContent }); saveFiles(); renderFileList(win.querySelector('.folder-title').textContent); toast('File created'); });
    win.querySelector('[data-action="new-folder"]').addEventListener('click', () => toast('Folders are part of the next prototype update'));
    renderFileList();
  }
  if (app === 'notes') win.querySelector('textarea').addEventListener('input', (event) => localStorage.setItem('prism-notes', event.target.value));
  if (app === 'settings') {
    win.querySelector('[data-action="theme"]').addEventListener('click', (event) => { document.body.classList.toggle('warm'); event.currentTarget.classList.toggle('on'); localStorage.setItem('prism-warm', document.body.classList.contains('warm')); });
    win.querySelector('[data-action="about"]').addEventListener('click', () => openApp('about'));
  }
}
if (localStorage.getItem('prism-warm') === 'true') document.body.classList.add('warm');
document.querySelectorAll('[data-app]').forEach((button) => button.addEventListener('click', () => openApp(button.dataset.app)));
document.querySelector('#launcher-button').addEventListener('click', () => launcher.classList.toggle('hidden'));
document.querySelector('#dock-launcher').addEventListener('click', () => launcher.classList.toggle('hidden'));
document.addEventListener('click', (event) => { if (!launcher.contains(event.target) && !event.target.closest('#launcher-button, #dock-launcher')) launcher.classList.add('hidden'); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') launcher.classList.add('hidden'); });
