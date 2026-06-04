const STORAGE_KEY = 've-settings';
const defaultSettings = {
  apiKey: '',
  baseUrl: 'https://integrate.api.nvidia.com/v1',
  model: 'nvidia/llm-instant-1',
  maxTokens: 4096,
  temperature: 0.7,
  theme: 'dark',
  fontSize: 'medium',
};

export function getSettings() {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  return { ...defaultSettings, ...stored };
}

export function saveSettings(settings) {
  const merged = { ...getSettings(), ...settings };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  localStorage.setItem('ve-theme', merged.theme);
  localStorage.setItem('ve-font-size', merged.fontSize);
  return merged;
}

export function initSettingsModal() {
  const modal = document.getElementById('settings-modal');
  const apiKeyInput = document.getElementById('api-key');
  const baseUrlInput = document.getElementById('base-url');
  const modelSelect = document.getElementById('model-select');
  const maxTokens = document.getElementById('max-tokens');
  const maxTokensLabel = document.getElementById('max-tokens-label');
  const temperature = document.getElementById('temperature');
  const temperatureLabel = document.getElementById('temperature-label');
  const themeSelect = document.getElementById('theme-select');
  const fontSize = document.getElementById('font-size');
  const testButton = document.getElementById('test-connection');
  const saveButton = document.getElementById('save-settings');
  const closeButton = document.getElementById('close-settings');

  function populateFields() {
    const config = getSettings();
    apiKeyInput.value = config.apiKey;
    baseUrlInput.value = config.baseUrl;
    themeSelect.value = config.theme;
    fontSize.value = config.fontSize;
    maxTokens.value = config.maxTokens;
    temperature.value = config.temperature;
    maxTokensLabel.textContent = config.maxTokens;
    temperatureLabel.textContent = config.temperature;
    if (!modelSelect.value) {
      const option = document.createElement('option');
      option.textContent = config.model;
      option.value = config.model;
      option.selected = true;
      modelSelect.appendChild(option);
    }
  }

  function openModal() {
    populateFields();
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    loadModels();
  }

  function closeModal() {
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
  }

  async function loadModels() {
    try {
      modelSelect.innerHTML = '<option value="">Loading…</option>';
      const event = new CustomEvent('ve-models-loading');
      window.dispatchEvent(event);
      const { default: api } = await import('./api.js');
      const models = await api.fetchModelsCached();
      modelSelect.innerHTML = '';
      models.forEach((name) => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        modelSelect.appendChild(option);
      });
      const config = getSettings();
      if (!models.includes(config.model)) {
        const custom = document.createElement('option');
        custom.value = config.model;
        custom.textContent = config.model;
        custom.selected = true;
        modelSelect.appendChild(custom);
      } else {
        modelSelect.value = config.model;
      }
    } catch (error) {
      modelSelect.innerHTML = '<option value="">Failed to load models</option>';
      console.error('Failed loading models', error);
    }
  }

  maxTokens.addEventListener('input', () => {
    maxTokensLabel.textContent = maxTokens.value;
  });

  temperature.addEventListener('input', () => {
    temperatureLabel.textContent = temperature.value;
  });

  saveButton.addEventListener('click', () => {
    const updated = saveSettings({
      apiKey: apiKeyInput.value.trim(),
      baseUrl: baseUrlInput.value.trim() || defaultSettings.baseUrl,
      model: modelSelect.value || defaultSettings.model,
      maxTokens: Number(maxTokens.value),
      temperature: Number(temperature.value),
      theme: themeSelect.value,
      fontSize: fontSize.value,
    });
    window.dispatchEvent(new CustomEvent('ve-settings-updated', { detail: updated }));
    closeModal();
  });

  closeButton.addEventListener('click', closeModal);
  document.getElementById('open-settings').addEventListener('click', openModal);

  testButton.addEventListener('click', async () => {
    const status = document.createElement('span');
    status.textContent = 'Testing…';
    status.style.marginLeft = '8px';
    testButton.parentElement.appendChild(status);
    try {
      const { testConnection } = await import('./api.js');
      await testConnection();
      status.textContent = '✅ Connected';
    } catch (error) {
      status.textContent = '❌ Failed';
      console.error('Connection test failed', error);
    }
    setTimeout(() => status.remove(), 2500);
  });
}
