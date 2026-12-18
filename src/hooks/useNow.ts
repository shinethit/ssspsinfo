import { useEffect, useState } from 'react';

/**
 * v24.42: the current instant, re-read every second, for the exam
 * countdown. The interval only ever asks Date.now() again — it never
 * adds a second to a remembered value — so a phone that slept, a tab
 * the browser throttled, or a clock the user just corrected all land
 * on the real time at the next tick instead of drifting.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    const onVisible = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  return now;
}
