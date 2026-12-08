const tabStops = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';
let activeDialogId: string | undefined;
let focusRevision = 0;

function focusElement(element: HTMLElement): void {
  if (element.tabIndex < 0 && !element.hasAttribute?.('tabindex')) element.tabIndex = -1;
  element.focus?.({ preventScroll: true });
}

function focusDialog(dialog: HTMLElement): void {
  const auto = dialog.querySelector?.<HTMLElement>('[data-autofocus], [autofocus]');
  if (auto) {
    auto.focus?.({ preventScroll: true });
    return;
  }
  const titleId = dialog.getAttribute('aria-labelledby');
  const title = titleId ? document.getElementById(titleId) : null;
  focusElement(title ?? dialog);
}

function keepTabInDialog(event: KeyboardEvent): void {
  if (event.key !== 'Tab' || !activeDialogId) return;
  const dialog = document.getElementById(activeDialogId);
  if (!dialog) return;

  const stops = Array.from(dialog.querySelectorAll<HTMLElement>(tabStops)).filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches?.(':disabled') &&
      !element.closest?.('[inert], [aria-hidden="true"]') &&
      (element.getClientRects?.().length ?? 0) > 0 &&
      getComputedStyle(element).visibility === 'visible'
  );
  const index = stops.indexOf(document.activeElement as HTMLElement);
  const wrap = event.shiftKey ? index <= 0 : index < 0 || index === stops.length - 1;
  if (!wrap) return;

  event.preventDefault();
  const next = event.shiftKey ? stops.at(-1) : stops[0];
  if (next) next.focus?.();
  else focusDialog(dialog);
}

export function getFocusTrigger(): HTMLElement | null {
  if (typeof HTMLElement === 'undefined') return null;
  const element = document.activeElement;
  return element instanceof HTMLElement && element !== document.body ? element : null;
}

export function focusPage(pageId: string): void {
  if (typeof requestAnimationFrame === 'undefined') return;
  requestAnimationFrame(() => {
    const page = document.getElementById(pageId);
    if (!page?.classList.contains('active') || page.closest('[inert]') || page.contains(document.activeElement)) return;
    const heading = page.querySelector<HTMLElement>('.top-bar :is(h1, h2, h3, .top-bar-title)');
    focusElement(heading ?? page.querySelector<HTMLElement>('h1, h2') ?? page);
  });
}

export function syncModalFocus(dialogId: string | undefined, returnFocus?: HTMLElement | null): void {
  if (typeof HTMLElement === 'undefined') return;
  const root = document.getElementById('app-modals-root');
  if (!root) return;

  activeDialogId = dialogId;
  if (dialogId) document.addEventListener('keydown', keepTabInDialog);
  else document.removeEventListener('keydown', keepTabInDialog);
  for (const dialog of root.querySelectorAll<HTMLElement>('[role="dialog"]')) {
    dialog.inert = dialog.id !== dialogId;
  }

  const revision = ++focusRevision;
  requestAnimationFrame(() => {
    if (revision !== focusRevision) return;
    const dialog = dialogId ? document.getElementById(dialogId) : null;
    if (
      returnFocus?.isConnected &&
      !returnFocus.closest?.('[inert], .page:not(.active)') &&
      (!dialog || dialog.contains(returnFocus))
    ) {
      returnFocus.focus?.({ preventScroll: true });
    }
    if (dialog && !dialog.contains(document.activeElement)) focusDialog(dialog);
  });
}
