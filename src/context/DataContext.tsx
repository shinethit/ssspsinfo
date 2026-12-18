import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  setDoc,
  getDoc,
  writeBatch,
  query,
  where,
} from 'firebase/firestore';
import { db, cleanFirestoreData } from '../lib/firebase';
import { recordAuditLog } from '../lib/audit';
import { School, Announcement, Association, DEFAULT_SCHOOL_LEVELS, SchoolLevelItem } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { isEmptyCacheSnapshot, scheduleOfflinePrefetch } from '../lib/offlinePrefetch';
import { toast } from 'sonner';

const CACHE_KEY = 'pss_offline_data_cache_v5';
const CACHE_TIMESTAMP_KEY = 'pss_last_sync_timestamp_v5';
const LEVELS_CACHE_KEY = 'pss_school_levels_cache_v2';

// v24.17: the Offline Cache admin panel + status badge read the same keys
// — export them so the key strings live in exactly one place.
export { CACHE_KEY, CACHE_TIMESTAMP_KEY, LEVELS_CACHE_KEY };

export const getDefaultSchoolLevels = (): SchoolLevelItem[] => {
  return DEFAULT_SCHOOL_LEVELS.map((name, idx) => ({
    id: `default-${idx + 1}`,
    name,
    order: idx + 1,
    description: `အဆင့်သတ်မှတ်ချက် (${name})`,
    createdAt: new Date().toISOString(),
  }));
};

// Helper to get reliable timestamp from Admin Set Date (eventDate) or fallback to publishedAt
export const getAnnouncementTimestamp = (a: { eventDate?: string; publishedAt?: string }): number => {
  if (a.eventDate && typeof a.eventDate === 'string' && a.eventDate.trim()) {
    const raw = a.eventDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const parts = raw.split('-');
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      return new Date(y, m, d, 12, 0, 0).getTime();
    }
    const t = new Date(raw.includes('T') ? raw : `${raw}T12:00:00Z`).getTime();
    if (!isNaN(t)) return t;
  }
  if (a.publishedAt) {
    const t = new Date(a.publishedAt).getTime();
    if (!isNaN(t)) return t;
  }
  return 0;
};

// Helper to sort announcements strictly by Admin Set Date (eventDate) descending
export const sortAnnouncementsByEventDate = (list: Announcement[]): Announcement[] => {
  return [...list].sort((a, b) => {
    const timeA = getAnnouncementTimestamp(a);
    const timeB = getAnnouncementTimestamp(b);
    return timeB - timeA;
  });
};

interface CachePayload {
  schools: School[];
  announcements: Announcement[];
  associations: Association[];
  timestamp: number;
}

// A14: what a school delete cascades to. Returned by deleteSchool /
// getSchoolDeleteImpact so the caller can list the counts in the confirm
// dialog (and in the success message) before anything is deleted.
export interface SchoolDeleteImpact {
  schoolId: string;
  schoolName: string;
  transactionCount: number;
  eventCount: number;
  athleteCount: number;
  registrationCount: number;
  // v24.15 (V31): the school's pending/decided change requests — they used
  // to be left behind as orphans when the school was deleted.
  requestCount: number;
}

interface DataContextType {
  schools: School[];
  announcements: Announcement[];
  associations: Association[];
  schoolLevels: SchoolLevelItem[];
  loading: boolean;
  isSyncing: boolean;
  lastSyncTime: number | null;
  isOffline: boolean;
  // v24.15 (V4): non-null when a Firestore read failed — pages fed by this
  // context (Home, Dashboard, Contacts, Announcements) must show an honest
  // error state instead of confident "0 / no data" empty states. Set by any
  // onSnapshot error handler (or a failed syncData), cleared when that
  // collection delivers a snapshot again. Message: 'ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ'.
  loadError: string | null;
  syncData: (force?: boolean) => Promise<void>;
  getSchoolById: (id: string) => School | undefined;
  // Robust CRUD Operations with instant optimistic update & storage persistence
  addSchool: (schoolData: Omit<School, 'id' | 'createdAt'>) => Promise<string>;
  updateSchool: (id: string, schoolData: Partial<School>) => Promise<void>;
  deleteSchool: (id: string) => Promise<SchoolDeleteImpact>;
  // A14: counts of the records a school delete would cascade to, so the
  // caller (Admin.tsx confirm dialog) can list them before deleting.
  getSchoolDeleteImpact: (id: string) => Promise<SchoolDeleteImpact>;
  addAnnouncement: (data: Omit<Announcement, 'id'>) => Promise<string>;
  updateAnnouncement: (id: string, data: Partial<Announcement>) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  // School Levels Management (Admin-customizable)
  addSchoolLevel: (name: string, description?: string, order?: number) => Promise<string>;
  updateSchoolLevel: (id: string, data: Partial<SchoolLevelItem>) => Promise<void>;
  deleteSchoolLevel: (id: string) => Promise<void>;
  resetSchoolLevelsToDefault: () => Promise<void>;
}

const DataContext = createContext<DataContextType | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [schools, setSchools] = useState<School[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [associations, setAssociations] = useState<Association[]>([]);
  const [schoolLevels, setSchoolLevels] = useState<SchoolLevelItem[]>(() => {
    try {
      const cached = localStorage.getItem(LEVELS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse cached school levels:', e);
    }
    return getDefaultSchoolLevels();
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  // v24.15 (V4): which collections are currently in a failed-read state.
  // A single flag would flap (one listener's success clearing another's
  // error), so the error stays until EVERY failed collection recovers.
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadErrorSourcesRef = React.useRef<Set<string>>(new Set());
  const reportLoadError = useCallback((source: string, failed: boolean) => {
    if (failed) loadErrorSourcesRef.current.add(source);
    else loadErrorSourcesRef.current.delete(source);
    setLoadError(
      loadErrorSourcesRef.current.size > 0 ? 'ဒေတာ ဖတ်မရပါ — ပြန်စမ်းကြည့်ပါ' : null
    );
  }, []);

  // v24.19 (F1): the latest committed triple, mirrored synchronously so
  // snapshot handlers and optimistic mutations can schedule a cache
  // write from the effect/callback body WITHOUT reading state inside a
  // setState updater (the v24.15 R-16 pattern). The sync effect below
  // keeps the ref aligned after every render; handlers/mutations assign
  // it at the same moment they queue their own setState, so two rapid
  // calls before a re-render still build on each other's value.
  const cacheStateRef = React.useRef<{
    schools: School[];
    announcements: Announcement[];
    associations: Association[];
  }>({ schools, announcements, associations });
  useEffect(() => {
    cacheStateRef.current = { schools, announcements, associations };
  });

  // v24.19 (F1): debounced + deduped offline-cache writer. persistCache
  // only STASHES the latest triple and (re)arms a ~1s trailing timer;
  // the timer's flush does the one JSON.stringify + the localStorage
  // writes, and skips them entirely when the data is unchanged since
  // the last successful write. The comparison string covers ONLY the
  // three collections: the payload's `timestamp` changes on every
  // write by construction, so including it would make the dedup
  // vacuous. Consequence, kept deliberately: when a snapshot carries
  // identical data, lastSyncTime stays at the last real cache write
  // (the badge/panel read that timestamp as the cache's age). Cache
  // keys, payload shape, and the initial-load read path are unchanged.
  // A pending write is flushed synchronously on pagehide so an
  // optimistic edit made <1s before the tab closes is not lost to the
  // debounce.
  const lastWrittenCacheDataRef = React.useRef<string | null>(null);
  const pendingCacheRef = React.useRef<{
    schools: School[];
    announcements: Announcement[];
    associations: Association[];
  } | null>(null);
  const persistTimerRef = React.useRef<number | undefined>(undefined);

  const flushPersistCache = useCallback(() => {
    if (persistTimerRef.current !== undefined) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = undefined;
    }
    const pending = pendingCacheRef.current;
    pendingCacheRef.current = null;
    if (!pending) return;
    // Same never-throw guarantee as the old synchronous writer: a
    // payload that cannot be stringified is warned and dropped, never
    // thrown out of the timer callback.
    let dataString: string;
    try {
      dataString = JSON.stringify(pending);
    } catch (err) {
      console.warn('Failed to serialize cache to localStorage:', err);
      return;
    }
    if (dataString === lastWrittenCacheDataRef.current) return;
    const now = Date.now();
    const payload: CachePayload = { ...pending, timestamp: now };
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      localStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());
    } catch (err) {
      console.warn('Failed to persist cache to localStorage:', err);
      return;
    }
    lastWrittenCacheDataRef.current = dataString;
    setLastSyncTime(now);
  }, []);

  // Helper to persist current state to localStorage safely (debounced —
  // see flushPersistCache above; callers schedule, they never write).
  const persistCache = useCallback(
    (newSchools: School[], newAnnouncements: Announcement[], newAssociations: Association[]) => {
      pendingCacheRef.current = {
        schools: newSchools,
        announcements: newAnnouncements,
        associations: newAssociations,
      };
      if (persistTimerRef.current !== undefined) {
        window.clearTimeout(persistTimerRef.current);
      }
      persistTimerRef.current = window.setTimeout(flushPersistCache, 1000);
    },
    [flushPersistCache]
  );

  // Flush a pending debounced write before the page goes away, and on
  // unmount (the provider lives at the app root and is not expected to
  // unmount; the cleanup is belt-and-braces only).
  useEffect(() => {
    const flush = () => flushPersistCache();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flushPersistCache();
    };
  }, [flushPersistCache]);

  // 1. Initial Load: Read from LocalStorage immediately (0ms delay)
  useEffect(() => {
    try {
      // Note: Do NOT delete v2 or prior caches, as they might hold the user's authentic offline data!
      // Only remove the temporary v3/v4 dummy caches if needed
      localStorage.removeItem('pss_offline_data_cache_v3');
      localStorage.removeItem('pss_offline_data_cache_v4');

      const cachedRaw = localStorage.getItem(CACHE_KEY);
      const cachedTime = localStorage.getItem(CACHE_TIMESTAMP_KEY);

      if (cachedRaw) {
        const parsed: CachePayload = JSON.parse(cachedRaw);
        if (Array.isArray(parsed.schools)) {
          setSchools(parsed.schools);
          cacheStateRef.current = { ...cacheStateRef.current, schools: parsed.schools };
        }
        if (Array.isArray(parsed.announcements)) {
          const sortedCached = sortAnnouncementsByEventDate(parsed.announcements);
          setAnnouncements(sortedCached);
          cacheStateRef.current = { ...cacheStateRef.current, announcements: sortedCached };
        }
        if (Array.isArray(parsed.associations)) {
          setAssociations(parsed.associations);
          cacheStateRef.current = { ...cacheStateRef.current, associations: parsed.associations };
        }
        // v24.19 (F1): seed the dedup baseline with exactly what was read
        // from disk, so the first snapshot carrying identical data skips
        // the rewrite instead of re-stringifying the whole payload.
        lastWrittenCacheDataRef.current = JSON.stringify(cacheStateRef.current);

        if (cachedTime) {
          setLastSyncTime(parseInt(cachedTime, 10));
        }
        setLoading(false);
      }
    } catch (e) {
      console.warn('Failed to read from offline cache:', e);
    }
  }, []);

  // v24.17: safety net — with no cache, `loading` clears only when the
  // schools listener fires or errors. On a stalled long-polling connection
  // (slow mobile data) it may do neither, leaving every page on a spinner
  // forever (the Directory app-switch bug, same class). After 10s — the
  // same budget as the service worker's network timeout — stop waiting and
  // render the honest error state instead; the listener clears it when its
  // snapshot eventually arrives. A corrupt cache (JSON.parse throws above)
  // lands here too instead of spinning forever.
  useEffect(() => {
    if (!loading) return;
    const t = window.setTimeout(() => {
      setLoading(false);
      reportLoadError('schools', true);
    }, 10000);
    return () => window.clearTimeout(t);
  }, [loading, reportLoadError]);

  // 2. Real-Time Snapshot Listeners: Listen for changes across Firestore collections
  useEffect(() => {
    let unsubSchools: (() => void) | undefined;
    let unsubAnnouncements: (() => void) | undefined;
    let unsubAssociations: (() => void) | undefined;
    let unsubLevels: (() => void) | undefined;

    try {
      // Schools real-time listener
      unsubSchools = onSnapshot(
        collection(db, 'schools'),
        (snapshot) => {
          const updatedSchools = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })) as School[];
          // v24.37: never let an empty cache erase stored schools.
          if (isEmptyCacheSnapshot(snapshot.metadata.fromCache, updatedSchools.length, cacheStateRef.current.schools.length)) {
            setLoading(false);
            return;
          }

          cacheStateRef.current = { ...cacheStateRef.current, schools: updatedSchools };
          setSchools(updatedSchools);
          setLoading(false);
          reportLoadError('schools', false);
          // v24.17: a live snapshot proves the read path works — clear a
          // stale 'sync' error left by an earlier failed syncData, so the
          // error banner does not stick while data is flowing.
          reportLoadError('sync', false);
          // v24.19 (F1): schedule the cache write from the effect body —
          // no setState / localStorage side effects inside a state
          // updater. Debounced + deduped inside persistCache.
          persistCache(updatedSchools, cacheStateRef.current.announcements, cacheStateRef.current.associations);
        },
        (error) => {
          console.warn('Realtime schools listener error (offline or rules fallback):', error);
          setLoading(false);
          reportLoadError('schools', true);
        }
      );

      // Announcements real-time listener
      unsubAnnouncements = onSnapshot(
        collection(db, 'announcements'),
        (snapshot) => {
          const updated = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })) as Announcement[];
          if (isEmptyCacheSnapshot(snapshot.metadata.fromCache, updated.length, cacheStateRef.current.announcements.length)) return;
          const sortedUpdated = sortAnnouncementsByEventDate(updated);
          cacheStateRef.current = { ...cacheStateRef.current, announcements: sortedUpdated };
          setAnnouncements(sortedUpdated);
          reportLoadError('announcements', false);
          reportLoadError('sync', false);
          // v24.17: persist here too — before, only the schools listener
          // wrote the offline cache, so an announcement-only change never
          // reached localStorage and the next offline open showed the old
          // announcements. v24.19 (F1): scheduled from the effect body,
          // not inside a nested state updater; debounced + deduped.
          persistCache(cacheStateRef.current.schools, sortedUpdated, cacheStateRef.current.associations);
        },
        (error) => {
          console.warn('Realtime announcements listener error:', error);
          reportLoadError('announcements', true);
        }
      );

      // Associations real-time listener
      unsubAssociations = onSnapshot(
        collection(db, 'associations'),
        (snapshot) => {
          const updated = snapshot.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })) as Association[];
          if (isEmptyCacheSnapshot(snapshot.metadata.fromCache, updated.length, cacheStateRef.current.associations.length)) return;
          cacheStateRef.current = { ...cacheStateRef.current, associations: updated };
          setAssociations(updated);
          reportLoadError('associations', false);
          reportLoadError('sync', false);
          // v24.17: persist here too — see the announcements handler above;
          // an association-only change used to never reach the offline cache.
          // v24.19 (F1): scheduled from the effect body, not inside a
          // nested state updater; debounced + deduped.
          persistCache(cacheStateRef.current.schools, cacheStateRef.current.announcements, updated);
        },
        (error) => {
          console.warn('Realtime associations listener error:', error);
          reportLoadError('associations', true);
        }
      );

      // School Levels real-time listener
      unsubLevels = onSnapshot(
        collection(db, 'school_levels'),
        (snapshot) => {
          if (!snapshot.empty) {
            const updated = snapshot.docs.map((docSnap) => ({
              id: docSnap.id,
              ...docSnap.data(),
            })) as SchoolLevelItem[];
            updated.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
            setSchoolLevels(updated);
            reportLoadError('school_levels', false);
            try {
              localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(updated));
            } catch (e) {}
          }
        },
        (error) => {
          console.warn('Realtime school_levels listener error:', error);
          reportLoadError('school_levels', true);
        }
      );
    } catch (err) {
      console.warn('Error setting up onSnapshot listeners:', err);
      setLoading(false);
    }

    return () => {
      if (unsubSchools) unsubSchools();
      if (unsubAnnouncements) unsubAnnouncements();
      if (unsubAssociations) unsubAssociations();
      if (unsubLevels) unsubLevels();
    };
  }, [persistCache, reportLoadError]);

  // 3. Manual / Background Sync function (forces fresh fetch)
  // v24.19 (F12): in-flight guard — a second syncData call while one is
  // running returns immediately instead of re-downloading all four
  // collections on top of the live listeners. The isSyncing flag is
  // owned by the running call only; the early return touches no state.
  // (A ref, not the isSyncing state, because a concurrent caller must
  // see the in-flight call synchronously, before any re-render.)
  const syncInFlightRef = React.useRef(false);
  const syncData = useCallback(
    async (force: boolean = false) => {
      if (syncInFlightRef.current) return;
      // v24.37: offline, getDocs answers happily from the persistent
      // cache — a forced sync then announced 'Sync အောင်မြင်ပါသည်' for
      // data that never touched the server. Say what is true instead.
      if (!navigator.onLine) {
        setLoading(false);
        if (force) toast.error('အင်တာနက် မရှိပါ — သိမ်းထားသော ဒေတာ ပြနေပါသည်');
        return;
      }

      syncInFlightRef.current = true;
      setIsSyncing(true);

      try {
        const [schoolsSnap, announcementsSnap, associationsSnap, levelsSnap] = await Promise.all([
          getDocs(collection(db, 'schools')),
          // v24.6: no orderBy('publishedAt') — it silently dropped every
          // announcement missing publishedAt, then replaced state with the
          // subset. sortAnnouncementsByEventDate handles missing dates below.
          getDocs(collection(db, 'announcements')),
          getDocs(collection(db, 'associations')),
          getDocs(collection(db, 'school_levels')),
        ]);

        const fetchedSchools = schoolsSnap.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        })) as School[];

        const fetchedAnnouncements = announcementsSnap.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        })) as Announcement[];

        const fetchedAssociations = associationsSnap.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        })) as Association[];

        // v24.37: same rule as the listeners — a cache-empty collection
        // keeps what is already stored (see isEmptyCacheSnapshot).
        const keepSchools = isEmptyCacheSnapshot(schoolsSnap.metadata.fromCache, fetchedSchools.length, cacheStateRef.current.schools.length)
          ? cacheStateRef.current.schools : fetchedSchools;
        const keepAnnouncements = isEmptyCacheSnapshot(announcementsSnap.metadata.fromCache, fetchedAnnouncements.length, cacheStateRef.current.announcements.length)
          ? cacheStateRef.current.announcements : fetchedAnnouncements;
        const keepAssociations = isEmptyCacheSnapshot(associationsSnap.metadata.fromCache, fetchedAssociations.length, cacheStateRef.current.associations.length)
          ? cacheStateRef.current.associations : fetchedAssociations;
        setSchools(keepSchools);
        setAnnouncements(sortAnnouncementsByEventDate(keepAnnouncements));
        setAssociations(keepAssociations);
        // v24.19 (F1): mirror the fetched triple synchronously, so a
        // mutation scheduled before the next render builds on it.
        cacheStateRef.current = {
          schools: keepSchools,
          announcements: sortAnnouncementsByEventDate(keepAnnouncements),
          associations: keepAssociations,
        };
        persistCache(keepSchools, sortAnnouncementsByEventDate(keepAnnouncements), keepAssociations);
        reportLoadError('sync', false);

        if (!levelsSnap.empty) {
          const fetchedLevels = levelsSnap.docs.map((docSnap) => ({
            id: docSnap.id,
            ...docSnap.data(),
          })) as SchoolLevelItem[];
          fetchedLevels.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
          setSchoolLevels(fetchedLevels);
          try {
            localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(fetchedLevels));
          } catch (e) {}
        }

        if (force) {
          // v24.37: getDocs resolves from the persistent cache when the
          // server cannot be reached, even with navigator.onLine true
          // (a dead router, a captive line). Success only when the
          // server really answered at least one collection.
          const fromServer = [schoolsSnap, announcementsSnap, associationsSnap, levelsSnap]
            .some((snap) => !snap.metadata.fromCache);
          if (fromServer) toast.success('Sync အောင်မြင်ပါသည်');
          else toast.error('ဆာဗာကို မရောက်ပါ — သိမ်းထားသော ဒေတာ ပြနေပါသည်');
        }
      } catch (err) {
        console.error('Offline Sync background error:', err);
        reportLoadError('sync', true);
        if (force) {
          toast.error('Offline ဒေတာ အသုံးပြုနေပါသည်');
        }
      } finally {
        syncInFlightRef.current = false;
        setIsSyncing(false);
        setLoading(false);
      }
    },
    [persistCache, reportLoadError]
  );

  // 4. Auto-sync on connection online
  useEffect(() => {
    const handleOnline = () => {
      syncData(false);
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [syncData]);

  // v24.37 (offline-first): warm events/documents/gallery/sports into
  // Firestore's persistent cache in the background (throttled, public
  // collections only — see src/lib/offlinePrefetch.ts), so those pages
  // work offline even if they were never opened while online. Re-armed
  // when the line comes back; the module guard keeps it to one schedule.
  useEffect(() => {
    if (isOnline) scheduleOfflinePrefetch();
  }, [isOnline]);

  // 5. Direct Mutation Helpers (Optimistic Update + Firestore Persistence + LocalStorage)
  const addSchool = useCallback(
    async (schoolData: Omit<School, 'id' | 'createdAt'>): Promise<string> => {
      const now = new Date().toISOString();
      const payload = {
        ...schoolData,
        createdAt: now,
      };

      // 1. Write to Firestore
      const cleanPayload = cleanFirestoreData(payload);
      const docRef = await addDoc(collection(db, 'schools'), cleanPayload);
      const newSchool: School = {
        id: docRef.id,
        ...payload,
      };

      // 2. Optimistic UI update immediately (v24.19 F1: `next` is built
      // from the mirrored ref and the cache write is scheduled from the
      // callback body, not inside a state updater).
      const next = [newSchool, ...cacheStateRef.current.schools.filter((s) => s.id !== docRef.id)];
      cacheStateRef.current = { ...cacheStateRef.current, schools: next };
      setSchools(next);
      persistCache(next, cacheStateRef.current.announcements, cacheStateRef.current.associations);

      return docRef.id;
    },
    [persistCache]
  );

  const updateSchool = useCallback(
    async (id: string, schoolData: Partial<School>): Promise<void> => {
      const payload = {
        ...schoolData,
        updatedAt: new Date().toISOString(),
      };

      // 1. Optimistic UI update immediately (v24.19 F1: built from the
      // mirrored ref; the cache write is scheduled from the callback
      // body, not inside a state updater).
      const prevSchools = cacheStateRef.current.schools;
      const next = prevSchools.map((s) => (s.id === id ? { ...s, ...payload } : s));
      cacheStateRef.current = { ...cacheStateRef.current, schools: next };
      setSchools(next);
      persistCache(next, cacheStateRef.current.announcements, cacheStateRef.current.associations);

      // 2. Write to Firestore — v24.7: on a denied/failed write, roll the
      // UI and the offline cache back. Before, the edit looked saved (and
      // stayed in the cache) even though Firestore rejected it.
      const cleanPayload = cleanFirestoreData(payload);
      try {
        await updateDoc(doc(db, 'schools', id), cleanPayload);
      } catch (err) {
        cacheStateRef.current = { ...cacheStateRef.current, schools: prevSchools };
        setSchools(prevSchools);
        persistCache(prevSchools, cacheStateRef.current.announcements, cacheStateRef.current.associations);
        throw err;
      }
    },
    [persistCache]
  );

  // A14: everything that belongs to a school and must go with it when the
  // school is deleted. Key fields verified in code:
  // - fee transactions: transactions.schoolId (src/lib/finance.ts:35;
  //   rules allow moderator delete)
  // - school activities: events.schoolId (src/pages/SchoolPortal.tsx:84)
  // - athletes: athletes.schoolId since v24.7; older records only carry
  //   the free-text school name, so match by name too (same fallback the
  //   portal uses) — deduped by doc id
  // - registrations of the school's own events: event_registrations.eventId
  // The login (Auth) account is NOT touched here — it cannot be deleted
  // client-side; it must be removed in Firebase Console (the confirm
  // dialog and success toast in Admin.tsx must say so).
  const collectSchoolDeleteImpact = useCallback(
    async (id: string): Promise<{ impact: SchoolDeleteImpact; refs: Array<ReturnType<typeof doc>> }> => {
      const school = schools.find((s) => s.id === id);
      let schoolName = school?.name || '';
      if (!schoolName) {
        try {
          const snap = await getDoc(doc(db, 'schools', id));
          if (snap.exists()) schoolName = (snap.data() as School).name || '';
        } catch (e) {
          // Name is only used for the legacy athlete name-match and the
          // dialog text; the schoolId-keyed cascade still runs without it.
        }
      }

      const txSnap = await getDocs(query(collection(db, 'transactions'), where('schoolId', '==', id)));
      const evSnap = await getDocs(query(collection(db, 'events'), where('schoolId', '==', id)));
      const athByIdSnap = await getDocs(query(collection(db, 'athletes'), where('schoolId', '==', id)));
      // v24.15 (V31): the school's update requests (pending or decided) go
      // with the school — without them the requests list keeps pointing at
      // a deleted school.
      const reqSnap = await getDocs(query(collection(db, 'school_update_requests'), where('schoolId', '==', id)));

      const athleteRefs = new Map<string, ReturnType<typeof doc>>();
      athByIdSnap.docs.forEach((d) => athleteRefs.set(d.id, d.ref));
      if (schoolName) {
        const athByNameSnap = await getDocs(query(collection(db, 'athletes'), where('school', '==', schoolName)));
        athByNameSnap.docs.forEach((d) => {
          if (!athleteRefs.has(d.id)) athleteRefs.set(d.id, d.ref);
        });
      }

      // Registrations belong to the school's events; without their event
      // they would be orphaned and invisible, so they go with the events.
      // v24.19 (F13): one parallel batch instead of a sequential getDocs
      // per event (the only true N+1 in the delete path). Order is
      // preserved — events in evSnap order, registrations in query order
      // within each event — so impact.registrationCount is unchanged.
      const regSnaps = await Promise.all(
        evSnap.docs.map((evDoc) =>
          getDocs(query(collection(db, 'event_registrations'), where('eventId', '==', evDoc.id)))
        )
      );
      const regRefs: Array<ReturnType<typeof doc>> = regSnaps.flatMap((regSnap) =>
        regSnap.docs.map((d) => d.ref)
      );

      const refs: Array<ReturnType<typeof doc>> = [
        doc(db, 'schools', id),
        ...txSnap.docs.map((d) => d.ref),
        ...evSnap.docs.map((d) => d.ref),
        ...Array.from(athleteRefs.values()),
        ...regRefs,
        ...reqSnap.docs.map((d) => d.ref),
      ];
      return {
        impact: {
          schoolId: id,
          schoolName,
          transactionCount: txSnap.size,
          eventCount: evSnap.size,
          athleteCount: athleteRefs.size,
          registrationCount: regRefs.length,
          requestCount: reqSnap.size,
        },
        refs,
      };
    },
    [schools]
  );

  const getSchoolDeleteImpact = useCallback(
    async (id: string): Promise<SchoolDeleteImpact> => {
      const { impact } = await collectSchoolDeleteImpact(id);
      return impact;
    },
    [collectSchoolDeleteImpact]
  );

  const deleteSchool = useCallback(
    async (id: string): Promise<SchoolDeleteImpact> => {
      // Count + collect everything first, so a failure to read the related
      // records aborts before the school doc itself is touched.
      const { impact, refs } = await collectSchoolDeleteImpact(id);

      // 1. Optimistic UI update immediately (v24.19 F1: built from the
      // mirrored ref; the cache write is scheduled from the callback
      // body, not inside a state updater).
      const prevSchools = cacheStateRef.current.schools;
      const next = prevSchools.filter((s) => s.id !== id);
      cacheStateRef.current = { ...cacheStateRef.current, schools: next };
      setSchools(next);
      persistCache(next, cacheStateRef.current.announcements, cacheStateRef.current.associations);

      // 2. Cascade delete from Firestore (v24.7: roll back on failure, as
      // above). writeBatch caps at 500 ops, so chunk large cascades.
      // NOTE: batches commit one by one — a failure mid-cascade can leave
      // an earlier batch deleted while later ones remain; the UI rolls
      // back and the error is rethrown so the caller toasts it instead
      // of reporting success.
      try {
        for (let i = 0; i < refs.length; i += 500) {
          const batch = writeBatch(db);
          refs.slice(i, i + 500).forEach((ref) => batch.delete(ref));
          await batch.commit();
        }
      } catch (err) {
        cacheStateRef.current = { ...cacheStateRef.current, schools: prevSchools };
        setSchools(prevSchools);
        persistCache(prevSchools, cacheStateRef.current.announcements, cacheStateRef.current.associations);
        throw err;
      }
      return impact;
    },
    [persistCache, collectSchoolDeleteImpact]
  );

  const addAnnouncement = useCallback(
    async (data: Omit<Announcement, 'id'>): Promise<string> => {
      const cleanData = cleanFirestoreData(data);
      const docRef = await addDoc(collection(db, 'announcements'), cleanData);
      const newAnnouncement: Announcement = {
        id: docRef.id,
        ...data,
      };

      // v24.19 (F1): built from the mirrored ref; cache write scheduled
      // from the callback body, not inside a state updater.
      const next = sortAnnouncementsByEventDate([
        newAnnouncement,
        ...cacheStateRef.current.announcements.filter((a) => a.id !== docRef.id),
      ]);
      cacheStateRef.current = { ...cacheStateRef.current, announcements: next };
      setAnnouncements(next);
      persistCache(cacheStateRef.current.schools, next, cacheStateRef.current.associations);

      return docRef.id;
    },
    [persistCache]
  );

  const updateAnnouncement = useCallback(
    async (id: string, data: Partial<Announcement>): Promise<void> => {
      // v24.19 (F1): built from the mirrored ref; cache write scheduled
      // from the callback body, not inside a state updater.
      const prevAnnouncements = cacheStateRef.current.announcements;
      const next = sortAnnouncementsByEventDate(
        prevAnnouncements.map((a) => (a.id === id ? { ...a, ...data } : a))
      );
      cacheStateRef.current = { ...cacheStateRef.current, announcements: next };
      setAnnouncements(next);
      persistCache(cacheStateRef.current.schools, next, cacheStateRef.current.associations);

      const cleanData = cleanFirestoreData(data);
      try {
        await updateDoc(doc(db, 'announcements', id), cleanData);
      } catch (err) {
        // v24.7: roll back on failure (see updateSchool)
        cacheStateRef.current = { ...cacheStateRef.current, announcements: prevAnnouncements };
        setAnnouncements(prevAnnouncements);
        persistCache(cacheStateRef.current.schools, prevAnnouncements, cacheStateRef.current.associations);
        throw err;
      }
    },
    [persistCache]
  );

  const deleteAnnouncement = useCallback(
    async (id: string): Promise<void> => {
      // v24.19 (F1): built from the mirrored ref; cache write scheduled
      // from the callback body, not inside a state updater.
      const prevAnnouncements = cacheStateRef.current.announcements;
      const next = prevAnnouncements.filter((a) => a.id !== id);
      cacheStateRef.current = { ...cacheStateRef.current, announcements: next };
      setAnnouncements(next);
      persistCache(cacheStateRef.current.schools, next, cacheStateRef.current.associations);

      try {
        await deleteDoc(doc(db, 'announcements', id));
      } catch (err) {
        // v24.7: roll back on failure (see updateSchool)
        cacheStateRef.current = { ...cacheStateRef.current, announcements: prevAnnouncements };
        setAnnouncements(prevAnnouncements);
        persistCache(cacheStateRef.current.schools, prevAnnouncements, cacheStateRef.current.associations);
        throw err;
      }
    },
    [persistCache]
  );

  // School Level Mutation Helpers
  const addSchoolLevel = useCallback(
    async (name: string, description?: string, order?: number): Promise<string> => {
      const cleanName = name.trim();
      if (!cleanName) throw new Error('ကျောင်းအဆင့် အမည် လိုအပ်ပါသည်');
      const newOrder =
        order !== undefined
          ? order
          : schoolLevels.length > 0
          ? Math.max(...schoolLevels.map((l) => l.order ?? 0)) + 1
          : 1;

      const hasDefaultIds = schoolLevels.some((l) => l.id.startsWith('default-'));

      if (hasDefaultIds) {
        // Persist all existing default items + new item in an atomic batch
        const batch = writeBatch(db);
        const newDocRef = doc(collection(db, 'school_levels'));
        const nextLevels: SchoolLevelItem[] = [];

        schoolLevels.forEach((l) => {
          const docRef = l.id.startsWith('default-') ? doc(collection(db, 'school_levels')) : doc(db, 'school_levels', l.id);
          const item: SchoolLevelItem = {
            id: docRef.id,
            name: l.name,
            order: l.order,
            description: l.description,
            createdAt: l.createdAt || new Date().toISOString(),
          };
          batch.set(docRef, {
            name: item.name,
            order: item.order,
            description: item.description,
            createdAt: item.createdAt,
          });
          nextLevels.push(item);
        });

        const newItem: SchoolLevelItem = {
          id: newDocRef.id,
          name: cleanName,
          description: description?.trim() || '',
          order: newOrder,
          createdAt: new Date().toISOString(),
        };
        batch.set(newDocRef, {
          name: newItem.name,
          order: newItem.order,
          description: newItem.description,
          createdAt: newItem.createdAt,
        });
        nextLevels.push(newItem);

        await batch.commit();
        setSchoolLevels(nextLevels.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)));
        try {
          localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(nextLevels));
        } catch (e) {}
        // v24.16 (C-6.1): level adds had no audit log.
        await recordAuditLog({ action: 'create', entityType: 'school_level', entityId: newDocRef.id, entityName: cleanName, details: 'ကျောင်းအဆင့်အသစ် ထည့်သွင်းခြင်း' });
        return newDocRef.id;
      } else {
        const payload = {
          name: cleanName,
          description: description?.trim() || '',
          order: newOrder,
          createdAt: new Date().toISOString(),
        };
        const docRef = await addDoc(collection(db, 'school_levels'), payload);
        const newItem: SchoolLevelItem = { id: docRef.id, ...payload };
        setSchoolLevels((prev) => {
          const next = [...prev.filter((l) => l.id !== docRef.id), newItem].sort(
            (a, b) => (a.order ?? 999) - (b.order ?? 999)
          );
          try {
            localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(next));
          } catch (e) {}
          return next;
        });
        // v24.16 (C-6.1): level adds had no audit log.
        await recordAuditLog({ action: 'create', entityType: 'school_level', entityId: docRef.id, entityName: cleanName, details: 'ကျောင်းအဆင့်အသစ် ထည့်သွင်းခြင်း' });
        return docRef.id;
      }
    },
    [schoolLevels]
  );

  const updateSchoolLevel = useCallback(
    async (id: string, data: Partial<SchoolLevelItem>): Promise<void> => {
      const existing = schoolLevels.find((l) => l.id === id);
      const oldName = existing?.name?.trim();
      const newName = data.name !== undefined ? data.name.trim() : oldName;

      const hasDefaultIds = schoolLevels.some((l) => l.id.startsWith('default-'));

      // v24.15 (V6): snapshot BOTH lists before any optimistic change, so a
      // failed write rolls the UI and the offline cache back — same pattern
      // as updateSchool / updateAnnouncement (v24.7).
      const prevLevels = schoolLevels;
      const prevSchools = schools;
      const rollbackLevels = () => {
        setSchoolLevels(prevLevels);
        try {
          localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(prevLevels));
        } catch (e) {}
      };
      const rollbackSchools = () => {
        setSchools(prevSchools);
        persistCache(prevSchools, announcements, associations);
      };

      if (hasDefaultIds) {
        // Persist all current levels to Firestore in an atomic batch, updating ONLY target item
        const batch = writeBatch(db);
        const nextLevels: SchoolLevelItem[] = [];

        schoolLevels.forEach((l) => {
          if (l.id === id) {
            const docRef = doc(collection(db, 'school_levels'));
            const updatedItem: SchoolLevelItem = {
              id: docRef.id,
              name: newName ?? l.name,
              order: data.order !== undefined ? data.order : l.order,
              description: data.description !== undefined ? data.description : l.description,
              createdAt: l.createdAt || new Date().toISOString(),
            };
            batch.set(docRef, {
              name: updatedItem.name,
              order: updatedItem.order,
              description: updatedItem.description,
              createdAt: updatedItem.createdAt,
            });
            nextLevels.push(updatedItem);
          } else {
            const docRef = l.id.startsWith('default-') ? doc(collection(db, 'school_levels')) : doc(db, 'school_levels', l.id);
            const item: SchoolLevelItem = {
              id: docRef.id,
              name: l.name,
              order: l.order,
              description: l.description,
              createdAt: l.createdAt || new Date().toISOString(),
            };
            batch.set(docRef, {
              name: item.name,
              order: item.order,
              description: item.description,
              createdAt: item.createdAt,
            });
            nextLevels.push(item);
          }
        });

        try {
          await batch.commit();
        } catch (err) {
          rollbackLevels();
          throw err;
        }
        setSchoolLevels(nextLevels.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)));
        try {
          localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(nextLevels));
        } catch (e) {}
      } else {
        // Normal update: only update this single document in Firestore
        setSchoolLevels((prev) => {
          const next = prev
            .map((l) => (l.id === id ? { ...l, ...data, name: newName ?? l.name } : l))
            .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
          try {
            localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(next));
          } catch (e) {}
          return next;
        });

        const updatePayload: Record<string, any> = {};
        if (data.name !== undefined) updatePayload.name = newName;
        if (data.order !== undefined) updatePayload.order = data.order;
        if (data.description !== undefined) updatePayload.description = data.description;

        try {
          await updateDoc(doc(db, 'school_levels', id), updatePayload);
        } catch (err) {
          rollbackLevels();
          throw err;
        }
      }

      // If level name changed, automatically migrate ONLY schools that EXACTLY have oldName
      if (oldName && newName && oldName.toLowerCase() !== newName.toLowerCase()) {
        const affectedSchools = schools.filter(
          (s) => (s.level || s.category || '').trim().toLowerCase() === oldName.toLowerCase()
        );
        if (affectedSchools.length > 0) {
          setSchools((prev) =>
            prev.map((s) =>
              (s.level || s.category || '').trim().toLowerCase() === oldName.toLowerCase()
                ? { ...s, level: newName }
                : s
            )
          );
          try {
            const batch = writeBatch(db);
            affectedSchools.forEach((s) => {
              batch.update(doc(db, 'schools', s.id), { level: newName });
            });
            await batch.commit();
          } catch (e) {
            // v24.15 (V6): a failed migration used to only console.warn
            // while the screen kept showing the renamed level on the
            // schools — roll the schools back and let the caller toast.
            rollbackSchools();
            throw e;
          }
        }
      }
      // v24.16 (C-6.1): level edits had no audit log.
      await recordAuditLog({ action: 'update', entityType: 'school_level', entityId: id, entityName: newName || oldName, details: oldName && newName && oldName !== newName ? `ကျောင်းအဆင့် ပြင်ဆင်ခြင်း — "${oldName}" → "${newName}"` : 'ကျောင်းအဆင့် ပြင်ဆင်ခြင်း' });
    },
    [schoolLevels, schools, announcements, associations, persistCache]
  );

  const deleteSchoolLevel = useCallback(
    async (id: string): Promise<void> => {
      const existing = schoolLevels.find((l) => l.id === id);
      const oldName = existing?.name?.trim();

      const hasDefaultIds = schoolLevels.some((l) => l.id.startsWith('default-'));

      // v24.15 (V6): same snapshot + rollback as updateSchoolLevel.
      const prevLevels = schoolLevels;
      const prevSchools = schools;
      const rollbackLevels = () => {
        setSchoolLevels(prevLevels);
        try {
          localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(prevLevels));
        } catch (e) {}
      };
      const rollbackSchools = () => {
        setSchools(prevSchools);
        persistCache(prevSchools, announcements, associations);
      };

      if (hasDefaultIds) {
        const batch = writeBatch(db);
        const nextLevels: SchoolLevelItem[] = [];

        schoolLevels.forEach((l) => {
          if (l.id !== id) {
            const docRef = l.id.startsWith('default-') ? doc(collection(db, 'school_levels')) : doc(db, 'school_levels', l.id);
            const item: SchoolLevelItem = {
              id: docRef.id,
              name: l.name,
              order: l.order,
              description: l.description,
              createdAt: l.createdAt || new Date().toISOString(),
            };
            batch.set(docRef, {
              name: item.name,
              order: item.order,
              description: item.description,
              createdAt: item.createdAt,
            });
            nextLevels.push(item);
          }
        });

        try {
          await batch.commit();
        } catch (err) {
          rollbackLevels();
          throw err;
        }
        setSchoolLevels(nextLevels.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)));
        try {
          localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(nextLevels));
        } catch (e) {}
      } else {
        setSchoolLevels((prev) => {
          const next = prev.filter((l) => l.id !== id);
          try {
            localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(next));
          } catch (e) {}
          return next;
        });

        try {
          await deleteDoc(doc(db, 'school_levels', id));
        } catch (err) {
          rollbackLevels();
          throw err;
        }
      }

      // If deleted level had schools, update local schools to unassigned so data is preserved
      if (oldName) {
        const affectedSchools = schools.filter(
          (s) => (s.level || s.category || '').trim().toLowerCase() === oldName.toLowerCase()
        );
        if (affectedSchools.length > 0) {
          setSchools((prev) =>
            prev.map((s) =>
              (s.level || s.category || '').trim().toLowerCase() === oldName.toLowerCase()
                ? { ...s, level: 'အဆင့် သတ်မှတ်ရန်လို' }
                : s
            )
          );
          try {
            const batch = writeBatch(db);
            affectedSchools.forEach((s) => {
              batch.update(doc(db, 'schools', s.id), { level: 'အဆင့် သတ်မှတ်ရန်လို' });
            });
            await batch.commit();
          } catch (e) {
            // v24.15 (V6): roll the schools back and surface the error —
            // before, this only console.warned while the screen kept
            // showing the schools as unassigned.
            rollbackSchools();
            throw e;
          }
        }
      }
      // v24.16 (C-6.1): level deletes had no audit log.
      await recordAuditLog({ action: 'delete', entityType: 'school_level', entityId: id, entityName: oldName, details: 'ကျောင်းအဆင့် ဖျက်ခြင်း' });
    },
    [schoolLevels, schools, announcements, associations, persistCache]
  );

  const resetSchoolLevelsToDefault = useCallback(async (): Promise<void> => {
    const defaults = getDefaultSchoolLevels();

    try {
      const snap = await getDocs(collection(db, 'school_levels'));
      const batch = writeBatch(db);

      snap.docs.forEach((d) => {
        batch.delete(doc(db, 'school_levels', d.id));
      });

      const nextLevels: SchoolLevelItem[] = [];
      defaults.forEach((item) => {
        const docRef = doc(collection(db, 'school_levels'));
        const docItem: SchoolLevelItem = {
          id: docRef.id,
          name: item.name,
          order: item.order,
          description: item.description,
          createdAt: item.createdAt,
        };
        batch.set(docRef, {
          name: docItem.name,
          order: docItem.order,
          description: docItem.description,
          createdAt: docItem.createdAt,
        });
        nextLevels.push(docItem);
      });

      await batch.commit();
      setSchoolLevels(nextLevels.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)));
      try {
        localStorage.setItem(LEVELS_CACHE_KEY, JSON.stringify(nextLevels));
      } catch (e) {}
      // v24.16 (C-6.1): the levels reset had no audit log.
      await recordAuditLog({ action: 'update', entityType: 'school_level', details: 'ကျောင်းအဆင့်များ မူလအတိုင်း ပြန်ထားခြင်း' });
      toast.success('ကျောင်းအဆင့်များ မူလအတိုင်း ပြန်ထားပါပြီ');
    } catch (e) {
      console.warn('Reset school levels error in Firestore:', e);
      toast.error('Reset မအောင်မြင်ပါ');
    }
  }, []);

  const getSchoolById = useCallback(
    (id: string) => {
      return schools.find((s) => s.id === id);
    },
    [schools]
  );

  const value = useMemo(
    () => ({
      schools,
      announcements,
      associations,
      schoolLevels,
      loading,
      isSyncing,
      lastSyncTime,
      isOffline: !isOnline,
      loadError,
      syncData,
      getSchoolById,
      addSchool,
      updateSchool,
      deleteSchool,
      getSchoolDeleteImpact,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      addSchoolLevel,
      updateSchoolLevel,
      deleteSchoolLevel,
      resetSchoolLevelsToDefault,
    }),
    [
      schools,
      announcements,
      associations,
      schoolLevels,
      loading,
      isSyncing,
      lastSyncTime,
      isOnline,
      loadError,
      syncData,
      getSchoolById,
      addSchool,
      updateSchool,
      deleteSchool,
      getSchoolDeleteImpact,
      addAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      addSchoolLevel,
      updateSchoolLevel,
      deleteSchoolLevel,
      resetSchoolLevelsToDefault,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
