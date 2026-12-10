import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * Shared "back" behaviour (v24.15, P15; v24.16, F5).
 * window.history.length counts the WHOLE browser tab session, not in-app
 * navigation — a direct visit from Facebook/Messenger/Google (length > 1)
 * used to exit the app. This hook tracks whether the user has navigated
 * inside the app since this page loaded (location.key changes on in-app
 * navigation, and stays 'default' on a direct load).
 *
 * v24.16 (F5): the history used to live in EACH hook instance (a ref
 * capturing location.key at that page's mount), so a page's own "နောက်သို့"
 * button almost always fell through to navigate('/') — the page had not
 * navigated since IT mounted. The stack now lives at MODULE scope, shared
 * by every instance (Layout's header button + every page's back button):
 * each mount records the current entry, in-app navigation pushes, and a
 * browser back/forward truncates the stack to the revisited entry.
 * Returns a goBack() that goes -1 only when in-app navigation happened,
 * and '/' otherwise. Use it for EVERY back button in the app.
 * The hook's public API is unchanged (it returns a goBack function).
 */

interface HistoryEntry {
  key: string;
  path: string;
}

// Module-level stack — persists across component instances and mounts.
const historyStack: HistoryEntry[] = [];

function recordEntry(key: string, path: string) {
  const idx = historyStack.findIndex((e) => e.key === key);
  if (idx !== -1) {
    // Revisited an entry already in the stack (browser back/forward, or
    // navigate(-1)) — drop everything after it, like a real history stack.
    historyStack.length = idx + 1;
    return;
  }
  historyStack.push({ key, path });
}

export function useInAppBack(): () => void {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    recordEntry(location.key, location.pathname + location.search);
  }, [location.key, location.pathname, location.search]);

  return () => {
    if (historyStack.length > 1) {
      // Drop the current entry now; the location-change effect above
      // truncates the stack to the revisited entry when it lands.
      historyStack.pop();
      navigate(-1);
    } else {
      navigate('/');
    }
  };
}
