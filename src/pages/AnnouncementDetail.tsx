import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Announcement } from '../types';
import { getCategoryBadge } from './Announcements';
import { Calendar, ArrowLeft, Paperclip, FileText } from 'lucide-react';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import { sameOriginPdfReaderPath } from '../lib/linkTargets';
import { useData } from '../context/DataContext';

export default function AnnouncementDetail() {
  const { id } = useParams<{ id: string }>();
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  // v24.16 (AD1): a failed read is NOT "not found" — keep them separate.
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  // v24.37: the stored copy from the app's own list. Offline with an
  // evicted Firestore cache, getDoc answers 'not in cache', which this
  // page used to show as ရှာမတွေ့ပါ for an announcement on screen a tap
  // earlier. Same rule as SchoolDetail: only the server can delete.
  const { announcements } = useData();
  const storedRef = useRef<Announcement | undefined>(undefined);
  storedRef.current = announcements.find((a) => a.id === id);

  useEffect(() => {
    const fetchAnnouncement = async () => {
      // v24.16 (AD2): without setLoading(false) a missing id spun forever.
      if (!id) { setLoading(false); return; }
      try {
        setLoading(true);
        setLoadError(false);
        const docRef = doc(db, 'announcements', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setAnnouncement({ id: docSnap.id, ...docSnap.data() } as Announcement);
        } else if (docSnap.metadata.fromCache && storedRef.current) {
          setAnnouncement(storedRef.current);
        } else {
          setAnnouncement(null);
        }
      } catch (err) {
        console.error('Error fetching announcement detail:', err);
        if (storedRef.current) {
          setAnnouncement(storedRef.current);
        } else {
          setLoadError(true);
          setAnnouncement(null);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncement();
  }, [id, retryKey]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto p-12 text-center">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded-md w-3/4 mx-auto"></div>
          <div className="h-4 bg-slate-100 rounded-md w-1/2 mx-auto"></div>
          <div className="h-32 bg-slate-100 rounded-md w-full"></div>
        </div>
      </div>
    );
  }

  if (!announcement) {
    return (
      <div className="max-w-3xl mx-auto bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-4">
        <FileText className="w-12 h-12 text-slate-300 mx-auto" />
        {/* v24.16 (AD1): a read failure shows a retry, not "ရှာမတွေ့ပါ". */}
        {loadError ? (
          <>
            <h3 className="text-xl font-bold text-rose-700">ဒေတာ ဖတ်မရပါ</h3>
            <p className="text-slate-500 text-sm">အင်တာနက် စစ်ပြီး ပြန်စမ်းပါ</p>
            <button
              type="button"
              onClick={() => { setLoadError(false); setLoading(true); setRetryKey(k => k + 1); }}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
            >
              ပြန်စမ်းမည်
            </button>
          </>
        ) : (
          <>
            <h3 className="text-xl font-bold text-slate-700">ကြေညာချက် ရှာမတွေ့ပါ</h3>
            <p className="text-slate-500 text-sm">ရှာဖွေနေသော ကြေညာချက် မရှိတော့ပါ သို့မဟုတ် ဖျက်လိုက်ပြီး ဖြစ်နိုင်ပါသည်။</p>
          </>
        )}
        <Link
          to="/announcements"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900"
        >
          <ArrowLeft className="w-4 h-4" /> ကြေညာချက်များသို့ ပြန်သွားရန်
        </Link>
      </div>
    );
  }

  const badge = getCategoryBadge(announcement.category);
  // v24.15 P31: one shared formatter — missing/malformed dates get the
  // guarded label, never a raw echo.
  const dateFormatted = formatAnnouncementDate(announcement.eventDate || announcement.publishedAt);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/announcements"
        className="inline-flex items-center gap-2 text-sm font-medium text-sky-800 hover:text-sky-950 transition"
      >
        <ArrowLeft className="w-4 h-4" /> ကြေညာချက်များသို့ ပြန်သွားရန်
      </Link>

      <article className="bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${badge.className}`}>
            {badge.label}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar className="w-4 h-4" />
            <span>{dateFormatted}</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-sky-950 leading-snug">
          {announcement.title}
        </h1>

        <div className="text-slate-700 text-base sm:text-lg leading-relaxed whitespace-pre-line border-t border-slate-100 pt-6">
          {announcement.body}
        </div>

        {/* Attachments if any */}
        {announcement.attachments && announcement.attachments.length > 0 && (
          <div className="border-t border-slate-100 pt-6 space-y-3">
            <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Paperclip className="w-4 h-4 text-sky-600" /> ပူးတွဲဖိုင်များ
            </h4>
            <div className="space-y-2">
              {/* v24.16 (AD4): show the real file name (last URL segment,
                  decoded) instead of "ပူးတွဲဖိုင် #၁"; one full-width row
                  per file. */}
              {announcement.attachments.map((url, idx) => {
                const fileName = (() => {
                  try {
                    const decoded = decodeURIComponent(url.split('?')[0]);
                    const last = decoded.split('/').filter(Boolean).pop();
                    return last || `ပူးတွဲဖိုင် #${idx + 1}`;
                  } catch {
                    return `ပူးတွဲဖိုင် #${idx + 1}`;
                  }
                })();
                // v24.36 (audit R2): an attachment PDF this app serves, in
                // any spelling, opens in the in-app reader — a _blank
                // anchor to an in-scope .pdf traps the installed app.
                const readerPath = sameOriginPdfReaderPath(url, undefined, fileName);
                const className = "flex w-full items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-sky-700 hover:bg-sky-50 transition";
                const inner = (<><Paperclip className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{fileName}</span></>);
                return readerPath ? (
                  <Link key={idx} to={readerPath} title={fileName} className={className}>{inner}</Link>
                ) : (
                  <a key={idx} href={url} target="_blank" rel="noopener noreferrer" title={fileName} className={className}>{inner}</a>
                );
              })}
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
