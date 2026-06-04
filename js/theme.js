import { getSettings } from './settings.js';

export function initTheme() {
  const config = getSettings();
  const theme = config.theme === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : config.theme;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.selectedTheme = config.theme;
  applyFontSize(config.fontSize);
}

export function applyFontSize(size) {
  document.body.style.fontSize = size === 'large' ? '1.05rem' : size === 'small' ? '0.9rem' : '1rem';
}
