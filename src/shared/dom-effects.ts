export function triggerCelebration(): void {
  if (typeof document === 'undefined') return;
  const progressEl = document.getElementById('player-progress');
  if (progressEl) {
    progressEl.classList.remove('progress-complete-glow');
    void progressEl.offsetWidth;
    progressEl.classList.add('progress-complete-glow');
    setTimeout(() => {
      progressEl.classList.remove('progress-complete-glow');
    }, 350);
    return;
  }
  const playerPage = document.getElementById('page-player');
  if (playerPage) {
    playerPage.classList.remove('celebrate-heartbeat');
  }
}
