const STORAGE_KEY = 've-chat-sessions';
let sessions = [];
let activeSession = null;

export function initHistory() {
  const list = document.getElementById('history-list');
  const exportButton = document.getElementById('export-chat');

  list.addEventListener('scroll', onScroll);
  exportButton.addEventListener('click', exportCurrentSession);
  window.addEventListener('ve-chat-updated', (event) => {
    const session = event.detail;
    activeSession = session;
    saveActiveSession(session);
    syncHistory();
  });

  window.addEventListener('ve-load-session', (event) => {
    loadSession(event.detail);
  });

  loadStoredHistory();
  renderHistory();
}

function loadStoredHistory() {
  sessions = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  const saved = JSON.parse(localStorage.getItem('ve-current-session') || 'null');
  if (saved) {
    activeSession = saved;
  }
}

function saveActiveSession(session) {
  if (!session) return;
  const index = sessions.findIndex((item) => item.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.unshift(session);
  }
  sessions = sessions.slice(0, 50);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  localStorage.setItem('ve-current-session', JSON.stringify(session));
}

function syncHistory() {
  renderHistory();
}

function renderHistory() {
  const list = document.getElementById('history-list');
  list.innerHTML = '';
  if (!sessions.length) {
    list.innerHTML = '<div class="history-empty">No saved sessions yet.</div>';
    return;
  }
  sessions.forEach((session) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `<div><div class="history-title">${escapeHtml(session.title)}</div><div class="history-meta">${new Date(session.createdAt).toLocaleString()}</div></div><div><button title="Delete">🗑️</button></div>`;
    item.addEventListener('click', () => selectSession(session));
    item.querySelector('button').addEventListener('click', (event) => {
      event.stopPropagation();
      if (confirm('Delete this session?')) {
        sessions = sessions.filter((entry) => entry.id !== session.id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
        if (activeSession?.id === session.id) {
          activeSession = null;
          localStorage.removeItem('ve-current-session');
        }
        renderHistory();
      }
    });
    list.appendChild(item);
  });
}

function onScroll() {
  const list = document.getElementById('history-list');
  if (sessions.length <= 20) return;
  const start = Math.floor(list.scrollTop / 72);
  renderVisibleItems(start);
}

function renderVisibleItems(startIndex) {
  const list = document.getElementById('history-list');
  const visible = sessions.slice(startIndex, startIndex + 12);
  list.innerHTML = '';
  visible.forEach((session) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `<div><div class="history-title">${escapeHtml(session.title)}</div><div class="history-meta">${new Date(session.createdAt).toLocaleString()}</div></div><div><button title="Delete">🗑️</button></div>`;
    item.addEventListener('click', () => selectSession(session));
    item.querySelector('button').addEventListener('click', (event) => {
      event.stopPropagation();
      if (confirm('Delete this session?')) {
        sessions = sessions.filter((entry) => entry.id !== session.id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
        renderHistory();
      }
    });
    list.appendChild(item);
  });
}

function selectSession(session) {
  activeSession = session;
  localStorage.setItem('ve-current-session', JSON.stringify(activeSession));
  window.dispatchEvent(new CustomEvent('ve-load-session', { detail: session }));
}

function exportCurrentSession() {
  const session = activeSession || sessions[0];
  if (!session) {
    alert('No active session to export.');
    return;
  }
  const content = session.messages.map((msg) => {
    const author = msg.role === 'user' ? 'User' : 'AI';
    return `### ${author}\n\n${Array.isArray(msg.content) ? msg.content.map(renderContentBlock).join('\n\n') : msg.content}\n`;
  }).join('\n---\n\n');
  const blob = new Blob([`# ${session.title}\n\n${content}`], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${session.title.replace(/[^a-z0-9]/gi, '_').slice(0, 40)}.md`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function renderContentBlock(block) {
  if (block.type === 'image_url') {
    return `![image](${block.image_url})`;
  }
  if (block.type === 'text') {
    return block.text;
  }
  return block.text || JSON.stringify(block);
}

function loadSession(session) {
  window.dispatchEvent(new CustomEvent('ve-load-session-data', { detail: session }));
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
