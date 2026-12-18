import { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Gallery as GalleryItem } from '../types';
import { Images, ArrowLeft, Loader2, X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { formatAnnouncementDate, parseStoredDate, MYANMAR_MONTHS_SHORT } from '../lib/myanmarDate';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { useInAppBack } from '../hooks/useInAppBack';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import { CherryCluster } from '../components/Cherry';
import UniversalSearchInput from '../components/ui/UniversalSearchInput';
import { gallerySearchFields, matchesUniversalQuery } from '../lib/universalSearch';

// v24.16 (E-GL4): sentinel for photos with no album — they get their own
// "အယ်လ်ဘမ် မသတ်မှတ်ရသေး" filter instead of being dropped.
const NO_ALBUM = '__no_album__';

export default function Gallery() {
  const goBack = useInAppBack();
  const [photos, setPhotos] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState('all');
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || ''); // v24.38: no search before
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem | null>(null);
  // v24.13: images that fail to load become a 'ပုံဖွင့်မရပါ' tile and never
  // open a blank lightbox (the old onError just hid the <img>).
  const [brokenIds, setBrokenIds] = useState<Set<string>>(new Set());
  const markBroken = (id: string) => setBrokenIds(prev => new Set(prev).add(id));

  // v24.16 (E-GL3): live listener — a newly uploaded photo appears without
  // reloading the page.
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'gallery'), (snapshot) => {
      // v24.6: no orderBy — orderBy('createdAt') silently dropped every
      // record missing createdAt. Sort in code, missing dates last.
      const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as GalleryItem));
      items.sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      });
      setPhotos(items);
      setLoading(false);
    }, (err) => {
      console.error(err);
      setLoadError(true);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const albums = useMemo(() => {
    const unique = Array.from(new Set(photos.map(p => p.album).filter(Boolean)));
    const sorted = unique.sort();
    // v24.16 (E-GL4): photos with no album get their own filter.
    if (photos.some(p => !p.album)) sorted.push(NO_ALBUM);
    return sorted;
  }, [photos]);

  const filteredPhotos = (selectedAlbum === 'all'
    ? photos
    : selectedAlbum === NO_ALBUM
      ? photos.filter(p => !p.album)
      : photos.filter(p => p.album === selectedAlbum)
  ).filter(p => matchesUniversalQuery(gallerySearchFields(p), deferredSearchQuery));

  // v24.16 (E-GL2): compact Myanmar date for the tile, e.g. "၃ နိုဝင် ၂၀၂၆".
  // v24.16 follow-up (P-DATE-1): no new Date(raw) fallback — a malformed
  // stored date ('2026-02-30') used to roll over to Mar 2 and display a
  // wrong date. Unparseable -> null (tile shows no date).
  const shortMyanmarDate = (raw: string | undefined | null): string | null => {
    const d = parseStoredDate(raw);
    if (!d || isNaN(d.getTime())) return null;
    return `${toMyanmarDigits(String(d.getDate()))} ${MYANMAR_MONTHS_SHORT[d.getMonth()]} ${toMyanmarDigits(String(d.getFullYear()))}`;
  };

  // v24.16 (E-GL1): lightbox navigation — Esc closes, ‹ › move, and the
  // current photo can be downloaded.
  const selectedIndex = selectedPhoto ? filteredPhotos.findIndex(p => p.id === selectedPhoto.id) : -1;
  const goPrevPhoto = () => {
    if (selectedIndex > 0) setSelectedPhoto(filteredPhotos[selectedIndex - 1]);
  };
  const goNextPhoto = () => {
    if (selectedIndex >= 0 && selectedIndex < filteredPhotos.length - 1) setSelectedPhoto(filteredPhotos[selectedIndex + 1]);
  };
  useEffect(() => {
    if (!selectedPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedPhoto(null);
      if (e.key === 'ArrowLeft') goPrevPhoto();
      if (e.key === 'ArrowRight') goNextPhoto();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPhoto, filteredPhotos]);

  const downloadPhoto = (photo: GalleryItem) => {
    const a = document.createElement('a');
    a.href = photo.imageUrl;
    a.download = (photo.title || 'photo').trim() || 'photo';
    // Cross-origin hosts ignore <a download> — target _blank keeps the app
    // open and still lets the user save the image from the new tab.
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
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

      <div className="relative overflow-hidden bg-gradient-to-r from-sky-900 to-indigo-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        {/* v24.34: cherry corner (top-right only — the title sits left). */}
        <CherryCluster className="absolute -top-2 -right-2 w-24 sm:w-36 -scale-x-100" />
        <div className="flex items-center gap-3 mb-2">
          <Images className="w-8 h-8 text-amber-400" />
          <h1 className="text-2xl sm:text-3xl font-black">ဓာတ်ပုံများ</h1>
        </div>
        <p className="text-sky-100 text-sm">အသင်း၏ လှုပ်ရှားမှုများနှင့် အခမ်းအနားများမှ ဓာတ်ပုံများ</p>
      </div>

      <UniversalSearchInput value={searchQuery} onChange={setSearchQuery} label="ဓာတ်ပုံ ရှာဖွေရန်" placeholder="ဓာတ်ပုံအမည်၊ အယ်လ်ဘမ်၊ ရက်စွဲ — ဘာရိုက်ရိုက် ရှာဖွေပါ..." />

      {/* v24.36: album dropdown in one row (chips wrapped a row per
          few albums, pushing the photos down). */}
      {albums.length > 0 && (
        <div className="min-w-0">
          <label htmlFor="gallery-album" className="sr-only">အယ်လ်ဘမ်</label>
          <select id="gallery-album" aria-label="အယ်လ်ဘမ်" value={selectedAlbum} onChange={(e) => setSelectedAlbum(e.target.value)} className="min-w-0 min-h-[42px] px-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:border-sky-500 outline-hidden text-xs sm:text-sm font-bold text-slate-800 cursor-pointer w-full sm:w-80 bg-white">
            <option value="all">အယ်လ်ဘမ်အားလုံး ({photos.length})</option>
            {albums.map(album => (
              <option key={album} value={album}>
                {album === NO_ALBUM
                  ? `အယ်လ်ဘမ် မသတ်မှတ်ရသေး (${photos.filter(p => !p.album).length})`
                  : `${album} (${photos.filter(p => p.album === album).length})`}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center p-12">
          <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
        </div>
      ) : loadError ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          <Images className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="font-semibold text-sm">ဓာတ်ပုံများ ဖတ်မရပါ။ အင်တာနက် စစ်ပြီး စာမျက်နှာကို ပြန်ဖွင့်ပါ။</p>
        </div>
      ) : photos.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          <Images className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="font-semibold text-sm">ဓာတ်ပုံ မရှိသေးပါ</p>
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500">
          <p className="font-semibold text-sm">ဤအယ်လ်ဘမ်တွင် ဓာတ်ပုံ မရှိသေးပါ</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
          {filteredPhotos.map(photo => {
            const tileDate = shortMyanmarDate(photo.createdAt);
            return (
            <button
              key={photo.id}
              onClick={() => { if (!brokenIds.has(photo.id)) setSelectedPhoto(photo); }}
              disabled={brokenIds.has(photo.id)}
              className={`group bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-left transition ${brokenIds.has(photo.id) ? 'cursor-not-allowed' : 'hover:border-sky-300 cursor-pointer'}`}
            >
              <div className="aspect-square overflow-hidden bg-slate-100 flex items-center justify-center">
                {brokenIds.has(photo.id) ? (
                  <div className="text-center p-3">
                    <Images className="w-8 h-8 mx-auto text-slate-300" />
                    <p className="text-xs text-slate-500 font-semibold mt-1">ပုံဖွင့်မရပါ</p>
                  </div>
                ) : (
                  <img
                    src={cloudinaryThumbUrl(photo.imageUrl, 600)}
                    alt={photo.title}
                    loading="lazy"
                    decoding="async"
                    onError={() => markBroken(photo.id)}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                )}
              </div>
              <div className="p-3">
                <h3 className="font-bold text-slate-900 text-xs sm:text-sm truncate">{photo.title}</h3>
                {photo.album && (
                  <span className="inline-block mt-1 bg-sky-50 text-sky-800 px-2 py-0.5 rounded-md border border-sky-100 text-sm font-semibold">
                    {photo.album}
                  </span>
                )}
                {tileDate && (
                  <p className="text-xs text-slate-500 mt-1">{tileDate}</p>
                )}
              </div>
            </button>
            );
          })}
        </div>
      )}

      {/* Full-size photo modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl relative"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">{selectedPhoto.title}</h3>
                {selectedPhoto.album && (
                  <span className="text-xs text-sky-700 font-semibold">{selectedPhoto.album}</span>
                )}
                {selectedPhoto.createdAt && (
                  <span className="block text-xs text-slate-500 font-semibold mt-0.5">{formatAnnouncementDate(selectedPhoto.createdAt)}</span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => downloadPhoto(selectedPhoto)}
                  title="ဒေါင်းလုဒ်ဆွဲရန်"
                  aria-label="ဓာတ်ပုံ ဒေါင်းလုဒ်ဆွဲရန်"
                  className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  title="ပိတ်ရန်"
                  aria-label="ပိတ်ရန်"
                  className="p-3 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {brokenIds.has(selectedPhoto.id) ? (
              <div className="w-full max-h-[75vh] min-h-[200px] flex flex-col items-center justify-center bg-slate-900 text-slate-400 gap-2 p-8">
                <Images className="w-10 h-10 text-slate-500" />
                <p className="text-sm font-semibold">ပုံဖွင့်မရပါ</p>
              </div>
            ) : (
              <div className="relative">
                <img
                  src={selectedPhoto.imageUrl}
                  alt={selectedPhoto.title}
                  decoding="async"
                  onError={() => markBroken(selectedPhoto.id)}
                  className="w-full max-h-[75vh] object-contain bg-slate-900"
                />
                {filteredPhotos.length > 1 && (
                  <>
                    <button
                      onClick={goPrevPhoto}
                      disabled={selectedIndex <= 0}
                      title="ရှေ့ပုံ"
                      aria-label="ရှေ့ပုံ"
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-3 bg-white/90 hover:bg-white rounded-full text-slate-700 shadow-lg transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={goNextPhoto}
                      disabled={selectedIndex < 0 || selectedIndex >= filteredPhotos.length - 1}
                      title="နောက်ပုံ"
                      aria-label="နောက်ပုံ"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-white/90 hover:bg-white rounded-full text-slate-700 shadow-lg transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
