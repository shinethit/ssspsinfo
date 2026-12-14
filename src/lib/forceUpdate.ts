/**
 * v24.23 (K3): the one Force Update action, shared by the site sidebar
 * footer (Layout.tsx) and the admin navigation (AdminNavigation.tsx).
 * The site sidebar is suppressed on /admin since the v24.22 docking, so
 * Force Update was unreachable there; both places now call this.
 *
 * Real SW update check first, then always open the version modal — the
 * modal shows the current state + its own buttons even when there is no
 * registration (e.g. the SW failed to register).
 */
export async function openForceUpdate(): Promise<void> {
  const reg = (window as any).__swReg as ServiceWorkerRegistration | undefined;
  if (reg) {
    try {
      await reg.update();
    } catch {}
  }
  window.dispatchEvent(new CustomEvent('sssps_open_version_modal'));
}
