export function initPreview() {
  const runButton = document.getElementById('run-preview');
  const reloadButton = document.getElementById('reload-preview');
  const deviceButton = document.getElementById('preview-device');
  const previewLabel = document.getElementById('preview-label');
  const frame = document.getElementById('preview-frame');
  let viewMode = 'mobile';
  let currentSrcdoc = '';

  runButton.addEventListener('click', async () => {
    const html = getPreviewContent();
    currentSrcdoc = html;
    frame.srcdoc = html;
  });

  window.addEventListener('ve-run-preview', (event) => {
    const html = getPreviewContent(event.detail);
    currentSrcdoc = html;
    frame.srcdoc = html;
  });

  reloadButton.addEventListener('click', () => {
    if (currentSrcdoc) {
      frame.srcdoc = currentSrcdoc;
    }
  });

  deviceButton.addEventListener('click', () => {
    if (viewMode === 'mobile') {
      viewMode = 'tablet';
      previewLabel.textContent = 'Tablet';
      frame.style.width = '768px';
    } else if (viewMode === 'tablet') {
      viewMode = 'desktop';
      previewLabel.textContent = 'Desktop';
      frame.style.width = '100%';
    } else {
      viewMode = 'mobile';
      previewLabel.textContent = 'Mobile';
      frame.style.width = '360px';
    }
  });
}

function getPreviewContent(sourceMessage) {
  const messageContent = sourceMessage ? extractMessageCode(sourceMessage) : null;
  const lastCode = messageContent || extractLastCodeBlock() || document.getElementById('code-editor').value;
  const sanitized = lastCode.trim();
  const body = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>body{margin:0;padding:18px;background:#fff;color:#111;font-family:ui-sans-serif,system-ui,sans-serif;}pre{white-space:pre-wrap;word-break:break-word;}#error-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.85);color:#fff;padding:24px;overflow:auto;z-index:9999;font-family:ui-monospace,monospace;display:none;}#error-overlay.active{display:block;}</style>
</head>
<body>
<div id="error-overlay"></div>
<script>
window.onerror = function(message, source, lineno, colno, error) {
  const overlay = document.getElementById('error-overlay');
  overlay.textContent = message + ' at ' + source + ':' + lineno + ':' + colno;
  overlay.classList.add('active');
  return true;
};
try {
${sanitized}
} catch (err) {
  const overlay = document.getElementById('error-overlay');
  overlay.textContent = err.message || 'Render error';
  overlay.classList.add('active');
}
</script>
</body>
</html>`;
  return body;
}

function extractLastCodeBlock() {
  const codeBlocks = Array.from(document.querySelectorAll('.chat-container pre code'));
  if (!codeBlocks.length) return null;
  return codeBlocks[codeBlocks.length - 1].textContent;

function extractMessageCode(message) {
  if (!Array.isArray(message.content)) return null;
  const textBlock = message.content.find((block) => block.type === 'text' && block.text);
  if (!textBlock) return null;
  const match = textBlock.text.match(/```[\s\S]*?```/g);
  if (match) {
    return match[match.length - 1].replace(/```[\w-]*\n?|```/g, '');
  }
  return message.content.map((block) => block.text || '').join('\n');
}
}
