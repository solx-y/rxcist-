import { prepareAttachment } from './upload.js';
import { sendChatRequest } from './api.js';
import { showToast } from './ui.js';

let messages = [];
let pendingAttachments = [];
let activeSession = null;
let currentAbortController = null;
let lastUserMessage = null;
let lastAiMessageId = null;

export function initChat() {
  const chatContainer = document.getElementById('chat-container');
  const input = document.getElementById('chat-input');
  const attachmentButton = document.getElementById('attachment-button');
  const sendButton = document.getElementById('send-message');
  const clearButton = document.getElementById('clear-chat');
  const attachmentChips = document.getElementById('attachment-chips');

  const hiddenInput = document.createElement('input');
  hiddenInput.type = 'file';
  hiddenInput.multiple = true;
  hiddenInput.accept = 'image/*,.txt,.js,.html,.css,.json,.py,.md';
  hiddenInput.style.display = 'none';
  document.body.appendChild(hiddenInput);

  loadSavedSession();
  renderMessages();
  updateTokenCounter();

  attachmentButton.addEventListener('click', () => hiddenInput.click());
  hiddenInput.addEventListener('change', handleFileSelect);
  sendButton.addEventListener('click', () => submitMessage());
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitMessage();
    }
  });
  input.addEventListener('input', () => {
    autoResize(input);
  });
  clearButton.addEventListener('click', clearChat);

  window.addEventListener('ve-send-editor', (event) => {
    submitMessage(event.detail);
  });
  window.addEventListener('ve-load-session-data', (event) => {
    activeSession = event.detail;
    messages = event.detail.messages || [];
    renderMessages();
    updateTokenCounter();
  });
  window.addEventListener('ve-clear-chat', clearChat);
}

function loadSavedSession() {
  const saved = JSON.parse(localStorage.getItem('ve-current-session') || 'null');
  if (saved) {
    activeSession = saved;
    messages = saved.messages || [];
  } else {
    messages = [];
  }
}

function autoResize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
}

function handleFileSelect(event) {
  const files = Array.from(event.target.files || []);
  files.forEach(async (file) => {
    try {
      const attachment = await prepareAttachment(file);
      pendingAttachments.push(attachment);
      renderAttachmentChips();
    } catch (error) {
      console.error('Attachment read error', error);
      showToast('Failed to read attachment', 'error');
    }
  });
  event.target.value = '';
}

function renderAttachmentChips() {
  const container = document.getElementById('attachment-chips');
  container.innerHTML = '';
  pendingAttachments.forEach((attachment) => {
    const chip = document.createElement('div');
    chip.className = 'attachment-chip';
    chip.innerHTML = `<span>${attachment.name}</span><button aria-label="Remove attachment">✖️</button>`;
    chip.querySelector('button').addEventListener('click', () => {
      pendingAttachments = pendingAttachments.filter((item) => item.id !== attachment.id);
      renderAttachmentChips();
    });
    container.appendChild(chip);
  });
}

function submitMessage(optionalText) {
  const input = document.getElementById('chat-input');
  const text = optionalText !== undefined ? optionalText : input.value.trim();
  if (!text && !pendingAttachments.length) {
    showToast('Enter text or attach a file.', 'error');
    return;
  }
  const message = buildUserMessage(text, pendingAttachments);
  messages.push(message);
  lastUserMessage = text;
  appendMessage(message);
  pendingAttachments = [];
  renderAttachmentChips();
  input.value = '';
  autoResize(input);
  updateTokenCounter();
  saveSessionState();
  requestAiResponse();
}

function buildUserMessage(text, attachments) {
  const content = [];
  if (text) {
    content.push({ type: 'text', text });
  }
  attachments.forEach((attachment) => {
    if (attachment.kind === 'image') {
      content.push({ type: 'image_url', image_url: attachment.base64, name: attachment.name });
    } else {
      content.push({ type: 'text', text: `File: ${attachment.name}\n${attachment.text}` });
    }
  });
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content,
    createdAt: new Date().toISOString(),
  };
}

function appendMessage(message) {
  const container = document.getElementById('chat-container');
  const item = document.createElement('div');
  item.className = `chat-bubble ${message.role}`;
  item.dataset.messageId = message.id;
  const messageHtml = renderMessageContent(message);
  item.innerHTML = `<div class="chat-message">${messageHtml}</div>`;
  if (message.role === 'ai') {
    const actions = document.createElement('div');
    actions.className = 'message-actions';
    actions.innerHTML = `<button type="button" class="copy-btn">Copy</button><button type="button" class="run-btn">Run</button><button type="button" class="regenerate-btn">Regenerate</button>`;
    actions.querySelector('.copy-btn').addEventListener('click', () => copyAiResponse(message));
    actions.querySelector('.run-btn').addEventListener('click', () => triggerRunPreview(message));
    actions.querySelector('.regenerate-btn').addEventListener('click', () => regenerateLastMessage());
    item.appendChild(actions);
  }
  container.appendChild(item);
  container.scrollTop = container.scrollHeight;
  if (message.role === 'ai') {
    lazyLoadHighlighter();
  }
}

function renderMessages() {
  const container = document.getElementById('chat-container');
  container.innerHTML = '';
  messages.forEach((message) => appendMessage(message));
}

function renderMessageContent(message) {
  if (Array.isArray(message.content)) {
    return message.content.map((block) => {
      if (block.type === 'image_url') {
        return `<div class="chat-attachment"><img src="${escapeHtml(block.image_url)}" alt="${escapeHtml(block.name)}" loading="lazy"></div>`;
      }
      if (block.type === 'text') {
        return renderMarkdown(block.text);
      }
      return renderMarkdown(String(block.text || ''));
    }).join('');
  }
  return renderMarkdown(String(message.content || ''));
}

function renderMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/```([\w-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const content = escapeHtml(code);
    return `<pre><code class="language-${lang || 'plaintext'}">${content}</code></pre>`;
  });
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  html = html.replace(/\n/g, '<br>');
  return html;
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function updateTokenCounter() {
  const count = Math.ceil(messages.reduce((sum, msg) => {
    const text = Array.isArray(msg.content) ? msg.content.map((block) => block.text || '').join(' ') : String(msg.content || '');
    return sum + Math.max(1, Math.ceil(text.length / 4));
  }, 0));
  document.getElementById('token-count').textContent = `Tokens ~${count}`;
}

function saveSessionState() {
  const title = lastUserMessage ? lastUserMessage.slice(0, 40) : 'New session';
  const session = {
    id: activeSession?.id || crypto.randomUUID(),
    title,
    createdAt: activeSession?.createdAt || new Date().toISOString(),
    messages,
  };
  activeSession = session;
  window.dispatchEvent(new CustomEvent('ve-chat-updated', { detail: session }));
}

function clearChat() {
  if (!confirm('Clear current chat?')) return;
  messages = [];
  activeSession = null;
  document.getElementById('chat-container').innerHTML = '';
  localStorage.removeItem('ve-current-session');
  saveSessionState();
}

async function requestAiResponse() {
  if (currentAbortController) {
    currentAbortController.abort();
  }
  currentAbortController = new AbortController();
  const aiMessage = { id: crypto.randomUUID(), role: 'ai', content: [{ type: 'text', text: '' }], createdAt: new Date().toISOString() };
  messages.push(aiMessage);
  appendMessage(aiMessage);
  lastAiMessageId = aiMessage.id;
  try {
    await sendChatRequest(transformMessagesForApi(), (delta, done) => {
      if (delta !== null) {
        aiMessage.content[0].text += delta;
        refreshAiBubble(aiMessage);
      }
      if (done) {
        saveSessionState();
      }
    }, currentAbortController.signal);
  } catch (error) {
    renderInlineError(error.message);
    console.error('Chat request failed', error);
  }
}

function transformMessagesForApi() {
  return messages.map((msg) => {
    if (Array.isArray(msg.content)) {
      const content = msg.content.map((block) => {
        if (block.type === 'image_url') {
          return { type: 'image_url', image_url: block.image_url };
        }
        return { type: 'text', text: block.text || '' };
      });
      return { role: msg.role, content };
    }
    return { role: msg.role, content: [{ type: 'text', text: String(msg.content || '') }] };
  });
}

function refreshAiBubble(message) {
  const container = document.getElementById('chat-container');
  const bubble = container.querySelector(`.chat-bubble.ai[data-message-id="${message.id}"]`);
  if (!bubble) return;
  bubble.querySelector('.chat-message').innerHTML = renderMessageContent(message);
  container.scrollTop = container.scrollHeight;
  lazyLoadHighlighter();
}

function lazyLoadHighlighter() {
  if (window.hljs) {
    highlightCodeBlocks();
    return;
  }
  if (document.getElementById('hljs-script')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/github-dark.min.css';
  document.head.appendChild(link);
  const script = document.createElement('script');
  script.id = 'hljs-script';
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/highlight.min.js';
  script.onload = highlightCodeBlocks;
  document.body.appendChild(script);
}

function highlightCodeBlocks() {
  document.querySelectorAll('pre code').forEach((block) => {
    if (window.hljs) {
      window.hljs.highlightElement(block);
    }
  });
}

function renderInlineError(message) {
  const container = document.getElementById('chat-container');
  const errorBubble = document.createElement('div');
  errorBubble.className = 'chat-bubble ai';
  errorBubble.innerHTML = `<div class="chat-message"><strong>Error:</strong> ${escapeHtml(message)}</div><div class="message-actions"><button class="retry-btn">Retry</button></div>`;
  errorBubble.querySelector('.retry-btn').addEventListener('click', regenerateLastMessage);
  container.appendChild(errorBubble);
  container.scrollTop = container.scrollHeight;
}

function regenerateLastMessage() {
  if (!lastUserMessage) return;
  messages = messages.filter((msg) => msg.role !== 'ai');
  appendMessage({ id: crypto.randomUUID(), role: 'user', content: [{ type: 'text', text: lastUserMessage }], createdAt: new Date().toISOString() });
  requestAiResponse();
}

function copyAiResponse(message) {
  const text = Array.isArray(message.content) ? message.content.map((block) => block.text || '').join('\n') : String(message.content || '');
  navigator.clipboard.writeText(text).then(() => showToast('Response copied')); 
}

function triggerRunPreview(message) {
  const event = new CustomEvent('ve-run-preview', { detail: message });
  window.dispatchEvent(event);
}
