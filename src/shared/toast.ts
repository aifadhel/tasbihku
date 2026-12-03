let toastTimeoutId: ReturnType<typeof setTimeout> | null = null;

export function showToast(
  message: string,
  actionText: string | null = null,
  onAction: (() => void) | null = null,
  duration = 4000
): void {
  if (typeof document === 'undefined') return;
  let container = document.getElementById('m3-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'm3-toast-container';
    container.className = 'm3-toast-container';
    document.body.appendChild(container);
  }

  if (toastTimeoutId !== null) {
    clearTimeout(toastTimeoutId);
    toastTimeoutId = null;
  }

  if (typeof container.replaceChildren === 'function') container.replaceChildren();
  else container.textContent = '';

  const toast = document.createElement('div');
  toast.className = 'm3-toast';

  const label = document.createElement('span');
  label.className = 'm3-toast-label';
  label.textContent = message;
  toast.appendChild(label);

  if (actionText && typeof onAction === 'function') {
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'm3-toast-action';
    actionBtn.textContent = actionText;
    actionBtn.addEventListener('click', () => {
      onAction();
      hideToast();
    });
    toast.appendChild(actionBtn);
  }

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('active'));
  toastTimeoutId = setTimeout(() => hideToast(), duration);
}

export function hideToast(): void {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('m3-toast-container');
  if (!container) return;
  const toast = container.querySelector('.m3-toast');
  if (toast) {
    toast.classList.remove('active');
    setTimeout(() => {
      if (container.parentNode) {
        if (typeof container.replaceChildren === 'function') container.replaceChildren();
        else container.textContent = '';
      }
    }, 300);
  }
}
