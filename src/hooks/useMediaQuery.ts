import { useEffect, useState } from 'react';

// Big-screen layout build: true while the viewport matches the query.
// Used to gate work that must exist ONLY at big widths (e.g. the Home
// medal rail's Firestore listener subscribes at xl+ and never on a
// phone, so phone behaviour — including network reads — is unchanged).
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);

  return matches;
}
