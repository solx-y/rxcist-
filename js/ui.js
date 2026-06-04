export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  if (type === 'error') {
    toast.style.background = 'rgba(255,68,68,0.95)';
  }
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}
