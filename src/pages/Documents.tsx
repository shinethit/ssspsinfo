import { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DocumentItem } from '../types';
import { toast } from 'sonner';
import { FileText, Download, Search, FolderOpen, ArrowLeft, File, FileImage, FileSpreadsheet, ExternalLink, Loader2 } from 'lucide-react';
import { formatAnnouncementDate } from '../lib/myanmarDate';
import { useInAppBack } from '../hooks/useInAppBack';
import { sameOriginPdfReaderPath } from '../lib/linkTargets';
import { documentSearchFields, matchesUniversalQuery } from '../lib/universalSearch';

export default function Documents() {
  const goBack = useInAppBack();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || ''); // v24.38: header search lands here
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // v24.16 (E-D6): live listener — a document uploaded by an admin appears
  // without reloading the page.
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'documents'), (snapshot) => {
      // v24.6: no orderBy — orderBy('uploadedAt') silently dropped every
      // record missing uploadedAt. Sort in code, missing dates last.
      const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as DocumentItem));
      items.sort((a, b) => {
        const ta = a.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
        const tb = b.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
        return tb - ta;
      });
      setDocs(items);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoadError(true);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // v24.16 (E-D3): category filter chips, like the Gallery album filter.
  const categories = useMemo(() => {
    const set = new Set<string>();
    docs.forEach(d => {
      if (d.category && d.category.trim()) set.add(d.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'my'));
  }, [docs]);

  // v24.19 (F14): filter on the deferred query so typing stays
  // responsive; the input itself stays bound to the raw query.
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // v24.13: search matches the displayed category too, not just the title.
  const filteredDocs = useMemo(() => {
    return docs.filter(d => {
      const matchCategory = selectedCategory === 'all' || d.category === selectedCategory;
      // v24.38 universal: file type, size and date count too.
      return matchCategory && matchesUniversalQuery(documentSearchFields(d), deferredSearchQuery);
    });
  }, [docs, selectedCategory, deferredSearchQuery]);

  // v24.19: per-category counts memoised (the chips used to rescan all
  // docs once per category on every render).
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    docs.forEach(d => {
      if (d.category) counts.set(d.category, (counts.get(d.category) ?? 0) + 1);
    });
    return counts;
  }, [docs]);

  // v24.16 (E-D5): icon by fileType / URL extension instead of <File> always.
  const getFileIcon = (doc: DocumentItem) => {
    const type = (doc.fileType || '').toLowerCase();
    const extMatch = doc.fileUrl.match(/\.([a-zA-Z0-9]{2,5})(?:[?#]|$)/);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';
    if (type.includes('pdf') || ext === 'pdf') {
      return { Icon: FileText, className: 'bg-red-50 text-red-600 group-hover:bg-red-100 group-hover:text-red-700' };
    }
    if (type.includes('image') || type.includes('img') || ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
      return { Icon: FileImage, className: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 group-hover:text-emerald-700' };
    }
    if (type.includes('excel') || type.includes('sheet') || ['xls', 'xlsx', 'csv'].includes(ext)) {
      return { Icon: FileSpreadsheet, className: 'bg-green-50 text-green-700 group-hover:bg-green-100 group-hover:text-green-800' };
    }
    return { Icon: File, className: 'bg-slate-100 text-slate-500 group-hover:bg-sky-100 group-hover:text-sky-700' };
  };

  // v24.15 P16: keep the Drive viewer-link behaviour (open in a new tab).
  // For other URLs: derive the downloaded filename from the file URL's
  // extension and KEEP the Burmese title (never strip non-ASCII — the old
  // regex stripped a Burmese title to nothing and the file downloaded
  // extension-less as "document"). Browsers ignore <a download> for
  // cross-origin URLs and would navigate the current tab away, so
  // cross-origin files open in a new tab instead.
  const isDriveViewerLink = (url: string) =>
    url.includes('drive.google.com') || url.includes('docs.google.com');
  const isCrossOrigin = (url: string) => {
    try {
      return new URL(url, window.location.href).origin !== window.location.origin;
    } catch {
      return true;
    }
  };
  const handleDownload = (doc: DocumentItem) => {
    if (!doc.fileUrl) { toast.error('ဤစာရွက်စာတမ်းတွင် ဖိုင် လင့်ခ် မရှိပါ'); return; }
    // v24.36 (audit R2): a PDF this app serves — typed root-relative or
    // as an absolute own-host URL — is read in the in-app reader, never
    // an <a download> navigation: in the installed app that can replace
    // the app with the phone's bare PDF view and no way back. Other
    // sites (Drive included) and other same-origin files are unchanged.
    const readerPath = sameOriginPdfReaderPath(doc.fileUrl, undefined, doc.title);
    if (readerPath) { navigate(readerPath); return; }
    if (isDriveViewerLink(doc.fileUrl) || isCrossOrigin(doc.fileUrl)) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const extMatch = doc.fileUrl.match(/\.([a-zA-Z0-9]{2,5})(?:[?#]|$)/);
    const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : '';
    const base = (doc.title || 'document').trim() || 'document';
    const filename = base.toLowerCase().endsWith(ext) || !ext ? base : `${base}${ext}`;
    const a = document.createElement('a');
    a.href = doc.fileUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10 xl:max-w-none">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button onClick={goBack} className="inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sky-950 font-bold text-xs sm:text-sm transition cursor-pointer shadow-2xs">
          <ArrowLeft className="w-4 h-4 text-sky-800" /> နောက်သို့
        </button>
        <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-sky-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition">ပင်မစာမျက်နှာ ➔</Link>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl">
            <FolderOpen className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900">စာရွက်စာတမ်း စင်တာ</h1>
            <p className="text-sm text-slate-500">အသင်းနှင့် သက်ဆိုင်သော ဖိုင်များကို ဒေါင်းလုဒ်ဆွဲနိုင်ပါသည်</p>
          </div>
        </div>

        {/* v24.36: one row — search + category dropdown (was a label
            line, search, then wrapped category chips). */}
        <div className="flex items-center gap-2 mb-3">
          <label htmlFor="doc-search" className="sr-only">ဖိုင်အမည် ရှာဖွေရန်</label>
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="doc-search"
              type="text"
              placeholder="ဖိုင်အမည် ရှာဖွေရန်..."
              aria-label="ဖိုင်အမည် ရှာဖွေရန်"
              className="w-full pl-9 pr-3 min-h-[42px] bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-sky-500 outline-none transition text-xs sm:text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {categories.length > 0 && (
            <div className="shrink-0">
              <label htmlFor="doc-category" className="sr-only">ကဏ္ဍ</label>
              <select id="doc-category" aria-label="ကဏ္ဍ" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="min-w-0 min-h-[42px] px-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:border-sky-500 outline-hidden text-xs sm:text-sm font-bold text-slate-800 cursor-pointer w-[136px] sm:w-48">
                <option value="all">ကဏ္ဍအားလုံး ({docs.length})</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat} ({categoryCounts.get(cat) ?? 0})</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
          </div>
        ) : loadError ? (
          <div className="p-12 text-center text-slate-500">
            <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="font-semibold text-sm">စာရွက်စာတမ်းများ ဖတ်မရပါ။ အင်တာနက် စစ်ပြီး စာမျက်နှာကို ပြန်ဖွင့်ပါ။</p>
          </div>
        ) : docs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="font-semibold text-sm">စာရွက်စာတမ်း မရှိသေးပါ</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-semibold text-sm">ရှာဖွေမှုနှင့် ကိုက်ညီသော စာရွက်စာတမ်း မရှိပါ</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDocs.map(doc => {
              const { Icon, className } = getFileIcon(doc);
              return (
              <div key={doc.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-2xl hover:bg-sky-50/50 transition group">
                <div className="flex items-center gap-4 min-w-0">
                  <div className={`p-2.5 rounded-xl transition shrink-0 ${className}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">{doc.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
                      <span className="bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">{doc.category}</span>
                      {doc.uploadedAt && (
                        // v24.15 P16: guarded Myanmar date — never literal
                        // 'Invalid Date' for a malformed stored date.
                        <span>{formatAnnouncementDate(doc.uploadedAt)}</span>
                      )}
                      {doc.fileSize && <span>{doc.fileSize}</span>}
                      {isDriveViewerLink(doc.fileUrl) && (
                        <span className="inline-flex items-center gap-1 text-sky-700 font-semibold">
                          <ExternalLink className="w-3.5 h-3.5" /> Google Drive တွင် ဖွင့်မည်
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDownload(doc)}
                  title={sameOriginPdfReaderPath(doc.fileUrl) ? 'App ထဲတွင် ဖတ်ရန်' : 'ဒေါင်းလုဒ်ဆွဲရန်'}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-xl transition shadow-sm border border-sky-100 cursor-pointer shrink-0"
                >
                  {sameOriginPdfReaderPath(doc.fileUrl) ? <FileText className="w-5 h-5" /> : <Download className="w-5 h-5" />}
                  <span className="text-sm font-bold">{sameOriginPdfReaderPath(doc.fileUrl) ? 'ဖတ်ရန်' : 'ဒေါင်းလုဒ်'}</span>
                </button>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
