import { initSettingsModal, getSettings } from './settings.js';
import { initTheme } from './theme.js';
import { initEditor } from './editor.js';
import { initChat } from './chat.js';
import { initPreview } from './preview.js';
import { initHistory } from './history.js';
import { initUpload } from './upload.js';

window.VE = window.VE || {};

function bindPanelTabs() {
  const tabs = document.querySelectorAll('[id^="tab-"]');
  const grid = document.getElementById('app-grid');
  tabs.forEach((button) => {
    button.addEventListener('click', () => {
      tabs.forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      grid.dataset.panel = button.dataset.panel;
    });
  });
}

function bindShortcuts() {
  const overlay = document.getElementById('shortcut-overlay');
  document.addEventListener('keydown', (event) => {
    if (event.key === '?') {
      event.preventDefault();
      overlay.classList.toggle('active');
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.getElementById('chat-input').focus();
    }
    if (event.key === 'Escape') {
      overlay.classList.remove('active');
    }
  });
}

function applyFontSize() {
  const config = getSettings();
  document.body.dataset.fontSize = config.fontSize;
}

function bindSessionReset() {
  const button = document.getElementById('new-session');
  if (button) {
    button.addEventListener('click', () => window.dispatchEvent(new Event('ve-clear-chat')));
  }
}

async function initApp() {
  initSettingsModal();
  initTheme();
  initEditor();
  initHistory();
  initPreview();
  initUpload();
  initChat();
  bindPanelTabs();
  bindShortcuts();
  bindSessionReset();
  applyFontSize();

  window.addEventListener('ve-settings-updated', (event) => {
    const config = event.detail;
    document.documentElement.dataset.theme = config.theme === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : config.theme;
    document.body.dataset.fontSize = config.fontSize;
  });
}

window.addEventListener('DOMContentLoaded', initApp);
