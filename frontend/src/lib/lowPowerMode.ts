export const LOW_POWER_STORAGE_KEY = 'gmni_low_power_safe_mode_v1';

export function detectLowPowerDefault(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
  } catch {
    // ignore media query errors
  }
  const ua = (navigator.userAgent || '').toLowerCase();
  const isWin = ua.includes('windows') || ua.includes('win32') || ua.includes('win64');
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as { deviceMemory?: number }).deviceMemory || 8;
  // Auto-enable Safe Mode on older/modest Windows PCs so 2015 GPUs never spike or drop signal
  return isWin && (cores <= 6 || mem <= 8);
}

export function loadSafeMode(): boolean {
  try {
    const saved = localStorage.getItem(LOW_POWER_STORAGE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch {
    // ignore storage errors
  }
  return detectLowPowerDefault();
}

export function saveSafeMode(enabled: boolean): void {
  try {
    localStorage.setItem(LOW_POWER_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function applySafeModeToDom(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.safeMode = enabled ? 'true' : 'false';
}
