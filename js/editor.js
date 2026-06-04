import { getSettings } from './settings.js';
import { showToast } from './ui.js';

const FILE_STORAGE_KEY = 've-workspace-files';

export function initEditor() {
  const editor = document.getElementById('code-editor');
  const gutter = document.getElementById('editor-gutter');
  const highlight = document.getElementById('editor-highlight');
  const fileList = document.getElementById('file-list');
  const newFileButton = document.getElementById('new-file');
  const sendToChat = document.createElement('button');

  sendToChat.className = 'pill-btn';
  sendToChat.textContent = 'Send to Chat';
  sendToChat.addEventListener('click', () => {
    window.dispatchEvent(new CustomEvent('ve-send-editor', { detail: editor.value }));
  });

  const editorPanel = document.createElement('div');
  editorPanel.className = 'editor-panel';
  editorPanel.appendChild(sendToChat);
  document.querySelector('.panel-sidebar').appendChild(editorPanel);

  editor.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value = editor.value.substring(0, start) + '  ' + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 2;
      updateEditorPreview();
    }
  });

  editor.addEventListener('input', () => {
    autoResize(editor);
    updateLineNumbers();
    updateEditorPreview();
  });

  editor.addEventListener('scroll', () => {
    highlight.scrollTop = editor.scrollTop;
    gutter.scrollTop = editor.scrollTop;
  });

  newFileButton.addEventListener('click', () => {
    const fileName = prompt('New file name');
    if (!fileName) return;
    const files = loadFiles();
    if (files[fileName]) {
      showToast('File already exists.', 'error');
      return;
    }
    files[fileName] = '';
    saveFiles(files);
    renderFileList(files);
  });

  function loadFiles() {
    return JSON.parse(localStorage.getItem(FILE_STORAGE_KEY) || '{}');
  }

  function saveFiles(files) {
    localStorage.setItem(FILE_STORAGE_KEY, JSON.stringify(files));
  }

  function updateLineNumbers() {
    const lines = editor.value.split('\n').length;
    const numbers = Array.from({ length: Math.max(lines, 1) }, (_, index) => index + 1).join('\n');
    gutter.textContent = numbers;
  }

  function autoResize(element) {
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 220)}px`;
  }

  function syntaxHighlight(code) {
    const escaped = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const patterns = [
      { regex: /(\b(const|let|var|function|return|if|else|for|while|switch|case|break|continue|async|await|try|catch|throw|new|class|extends|constructor|super)\b)/g, cls: 'token-keyword' },
      { regex: /(\b(true|false|null|undefined|NaN|Infinity)\b)/g, cls: 'token-literal' },
      { regex: /(".*?"|'.*?'|`[\s\S]*?`)/g, cls: 'token-string' },
      { regex: /(\/\/.*?$)/gm, cls: 'token-comment' },
      { regex: /(\/\*[\s\S]*?\*\/)/g, cls: 'token-comment' },
      { regex: /(\b[0-9]+\b)/g, cls: 'token-number' }
    ];
    return patterns.reduce((text, pattern) => text.replace(pattern.regex, `<span class="${pattern.cls}">$1</span>`), escaped);
  }

  function updateEditorPreview() {
    if (!highlight) return;
    highlight.innerHTML = syntaxHighlight(editor.value);
  }

  function mapIconForFile(name) {
    const ext = name.split('.').pop().toLowerCase();
    const map = {
      js: '📄', html: '🌐', css: '🎨', json: '🧩', md: '📝', py: '🐍', txt: '📄', default: '📄'
    };
    return map[ext] || map.default;
  }

  function renderFileList(files) {
    fileList.innerHTML = '';
    Object.keys(files).forEach((name) => {
      const li = document.createElement('li');
      const label = document.createElement('div');
      label.className = 'file-label';
      label.innerHTML = `<span class="file-icon">${mapIconForFile(name)}</span><span class="file-name">${name}</span>`;
      li.appendChild(label);
      const actions = document.createElement('div');
      actions.innerHTML = `<button class="link-btn" data-action="rename">✏️</button><button class="link-btn" data-action="delete">🗑️</button>`;
      li.appendChild(actions);
      li.addEventListener('click', (event) => {
        if (event.target.dataset.action) return;
        openFile(name, files[name]);
      });
      actions.addEventListener('click', (event) => {
        event.stopPropagation();
        if (event.target.dataset.action === 'rename') {
          const newName = prompt('Rename file', name);
          if (!newName || files[newName]) return;
          files[newName] = files[name];
          delete files[name];
          saveFiles(files);
          renderFileList(files);
        }
        if (event.target.dataset.action === 'delete') {
          if (confirm('Delete file?')) {
            delete files[name];
            saveFiles(files);
            renderFileList(files);
          }
        }
      });
      fileList.appendChild(li);
    });
  }

  function openFile(name, content) {
    editor.value = content;
    updateLineNumbers();
    updateEditorPreview();
    autoResize(editor);
    showToast(`Opened ${name}`);
  }

  function restoreFiles() {
    const files = loadFiles();
    if (!Object.keys(files).length) {
      files['main.js'] = '// Start your code here';
      saveFiles(files);
    }
    renderFileList(files);
  }

  restoreFiles();
  updateLineNumbers();
  updateEditorPreview();
  autoResize(editor);
}
