import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, deleteField, updateDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { School } from '../types';
import { useData } from '../context/DataContext';
import { toast } from 'sonner';
import { cloudinaryThumbUrl } from '../lib/cloudinary';
import { confirmDialog } from '../components/ConfirmModal';
import { ArrowLeft, Phone, Send, School as SchoolIcon, CheckCircle2, XCircle, Edit2, Trash2, MapPin } from 'lucide-react';
import { recordAuditLog } from '../lib/audit';
import { isCurrentYearPaid, hasUnknownFeeYear } from '../lib/academicYear';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { getAdminSession } from '../lib/adminAuth';
import { getCategorizedSchoolPhones, cleanDialNumber } from '../lib/phoneUtils';
import { useInAppBack } from '../hooks/useInAppBack';
import ShareButton from '../components/ShareButton';

export default function SchoolDetail() {
  const { id } = useParams<{ id: string }>();
  const { getSchoolById, syncData, deleteSchool: deleteSchoolFromContext, getSchoolDeleteImpact } = useData();
  const cachedSchool = id ? getSchoolById(id) : undefined;

  const [school, setSchool] = useState<School | null>(cachedSchool || null);
  // v24.15 (P24): start loading=true EVEN when a cached copy exists — a
  // deleted school used to flash its stale copy until the fresh getDoc
  // returned. The cached copy still fills the page only after the fetch
  // confirms the school exists.
  const [loading, setLoading] = useState(true);
  // v24.13: a fetch error is its own state — before, a failed fetch silently
  // kept whatever stale cached copy was on screen.
  const [fetchError, setFetchError] = useState(false);
  const [user] = useAuthState(auth);
  // v24.12: who may touch this school — an admin/moderator session, or the
  // school's own account (linked via school.authUid). Before, ANY logged-in
  // user saw the admin controls, including other schools and plain users.
  const isAdminSession = getAdminSession().isLoggedIn;
  // v24.16 (C-9.2): ONLY ADMIN may delete schools — moderators keep edit /
  // fee controls, but the delete button (and its handler) is admin-only.
  const isAdminRole = getAdminSession().role === 'admin';
  const isOwnSchool = Boolean(user && school && school.authUid && user.uid === school.authUid);
  // v24.15 re-audit (R3 companion): re-render when the admin session
  // resolves — getAdminSession() is read at render, so without this a fresh
  // load could show the page as a non-admin until something else re-rendered.
  const [, setAdminAuthTick] = useState(0);
  useEffect(() => {
    const h = () => setAdminAuthTick((t) => t + 1);
    window.addEventListener('sssps_admin_auth_changed', h);
    return () => window.removeEventListener('sssps_admin_auth_changed', h);
  }, []);
  const canEditSchool = isAdminSession || isOwnSchool;
  const navigate = useNavigate();
  // v24.16 (Track A, D-S1): back goes to the previous page (same hook other
  // pages use) instead of always /contacts, so a search/filter is not lost.
  const goBack = useInAppBack();
  // v24.16 (Track A, D-S3): a broken logo URL falls back to the default icon.
  const [logoBroken, setLogoBroken] = useState(false);

  // v24.37: the latest stored copy, readable from the fetch below after
  // it resolves — on a direct offline open the stored schools arrive a
  // tick after mount, so the mount-time closure has none.
  const cachedSchoolRef = useRef(cachedSchool);
  useEffect(() => {
    cachedSchoolRef.current = cachedSchool;
    if (cachedSchool) {
      setSchool(cachedSchool);
    }
  }, [cachedSchool]);

  useEffect(() => {
    const fetchSchool = async () => {
      if (!id) return;
      try {
        if (!cachedSchool) setLoading(true);
        const docRef = doc(db, 'schools', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setSchool({ id: docSnap.id, ...docSnap.data() } as School);
          setFetchError(false);
        } else if (docSnap.metadata.fromCache && cachedSchoolRef.current) {
          // v24.37: 'not in Firestore's cache' is not 'deleted'. Offline
          // with an evicted IndexedDB this answered not-found for a
          // school sitting in the app's own stored list. Keep the stored
          // copy; the offline indicator says what it is.
          setSchool(cachedSchoolRef.current);
          setFetchError(false);
        } else {
          // v24.13: a deleted school must show not-found even when a stale
          // cached copy exists — before, the cached copy stayed forever.
          // (The server answering is what makes this a deletion.)
          setSchool(null);
        }
      } catch (err) {
        console.error('Error fetching school detail:', err);
        // v24.13: a fetch error must show an error state, not silently keep
        // stale cached data on screen as if it were current.
        // v24.37: with a stored copy, offline-first shows it (the
        // offline indicator is the honesty); the error state is for
        // having nothing to show.
        if (cachedSchoolRef.current) {
          setSchool(cachedSchoolRef.current);
          setFetchError(false);
        } else {
          setFetchError(true);
          setSchool(null);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchSchool();
  }, [id]);

  // v24.15 (V12): the detail-page delete now uses the SAME cascade +
  // impact confirm as the Admin tab (deleteSchoolFromContext). Before, it
  // did a single deleteDoc — orphan transactions kept counting in Finance
  // / Dashboard totals forever.
  const handleDeleteSchool = async () => {
    if (!school) return;
    // v24.16 (C-9.2): defense in depth — the button is admin-only, and the
    // handler itself refuses a moderator too (the rules enforce it as well).
    if (getAdminSession().role !== 'admin') { toast.error('Admin သာ ကျောင်း ဖျက်နိုင်ပါသည်'); return; }
    // Count the cascade impact BEFORE confirming, so the dialog lists
    // exactly what goes with the school (same as Admin.tsx). A failed
    // count read must not block the delete — the dialog then shows no
    // counts, but still warns about the login account.
    let impact: { transactionCount: number; eventCount: number; athleteCount: number; registrationCount: number; requestCount: number } | null = null;
    try {
      impact = await getSchoolDeleteImpact(school.id);
    } catch (e) {
      console.error('Could not load school delete impact:', e);
    }
    const impactText = impact
      ? ` ဤကျောင်းနှင့် ဆက်စပ်နေသော မှတ်တမ်းများလည်း အတူတကွ ဖျက်ပါမည် — ငွေသွင်းမှတ်တမ်း (${impact.transactionCount}) ခု၊ ပွဲစဉ် (${impact.eventCount}) ခု၊ အားကစားသမား (${impact.athleteCount}) ခု၊ စာရင်းသွင်းမှု (${impact.registrationCount}) ခု၊ တောင်းဆိုချက် (${impact.requestCount}) ခု။`
      : '';
    if (!(await confirmDialog(`"${school.name}" ၏ အချက်အလက်များကို အပြီးပိုင် ဖျက်ရန် သေချာပါသလား?${impactText} ကျောင်း၏ Login အကောင့်ကိုတော့ Firebase Console တွင် သီးခြား ဖျက်ရပါမည်။`))) return;
    try {
      await deleteSchoolFromContext(school.id);
      await recordAuditLog({ action: 'delete', entityType: 'school', entityId: school.id, entityName: school.name, details: `ကျောင်း ဖျက်ခြင်း${impact ? ` (ငွေသွင်းမှတ်တမ်း ${impact.transactionCount} ခု၊ ပွဲစဉ် ${impact.eventCount} ခု၊ အားကစားသမား ${impact.athleteCount} ခု၊ စာရင်းသွင်းမှု ${impact.registrationCount} ခု အတူဖျက်ခြင်း)` : ''}` });
      syncData(false);
      toast.success('ကျောင်းအချက်အလက်ကို ဖျက်ပြီးပါပြီ — ကျောင်း၏ Login အကောင့်ကို Firebase Console တွင် သီးခြား ဖျက်ပေးပါ');
      navigate('/contacts');
    } catch (err) {
      toast.error('ဖျက်၍ မရပါ');
    }
  };

  // v24.13 (F1): a paid fee ALWAYS has a matching transaction + voucher,
  // never a bare flag. Toggle-ON goes through the fee modal (see D-S10
  // below); toggle-OFF clears the flag here.
  const handleToggleFeeStatus = async () => {
    if (!school) return;
    try {
      // v24.15 re-audit (G1): the toggle means "paid THIS year" — the branch
      // and the year must both be year-aware. The old branch read the raw
      // flag, so a school that paid LAST year showed "မသွင်းရသေး" while the
      // handler took the un-mark path; and the old year defaulted to the
      // STALE stored year, so marking re-used last year's transaction
      // instead of recording this year's payment.
      const nextStatus = !isCurrentYearPaid(school);
      // v24.16 (D-S10): toggle-ON no longer records instantly with the
      // stored (possibly last year's) amount — navigate to the Admin
      // schools list, which opens the fee modal for this school
      // (amount/date/year editable) via location.state.openFeeModalSchoolId.
      if (nextStatus) {
        navigate('/admin?tab=schools', { state: { openFeeModalSchoolId: school.id } });
        return;
      }
      if (!(await confirmDialog(`"${school.name}" ၏ နှစ်စဉ်ကြေးပေးသွင်းပြီးမှုကို ပယ်ဖျက်မည်လား?`))) return;
      // Un-marking only clears the flag. The transaction record stays in
      // Finance (money history is never silently deleted) — delete it
      // there if the payment was recorded by mistake.
      // v24.15 (V32): also clear the stale fee amount / paid date / year
      // from the school doc, so no stale date feeds a receipt fallback.
      // v24.16 (D-M1): also clear the stored voucher + transaction id —
      // the old toggle-OFF left them, so the portal kept showing the old
      // voucher and the receipt link under "ပေးသွင်းရန် ကျန်ရှိပါသည်".
      await updateDoc(doc(db, 'schools', school.id), {
        isAnnualFeePaid: false,
        feeAmount: deleteField(),
        feePaidDate: deleteField(),
        feeAcademicYear: deleteField(),
        feeVoucherNo: deleteField(),
        feeTransactionId: deleteField(),
        updatedAt: new Date().toISOString(),
      });
      await recordAuditLog({ action: 'update', entityType: 'school', entityId: school.id, entityName: school.name, details: 'နှစ်စဉ်ကြေး ပေးပြီးအမှတ် ပယ်ဖျက်ခြင်း (ငွေသွင်းမှတ်တမ်းကိုတော့ Finance တွင် ဆက်ထားပါသည်)' });
      setSchool({ ...school, isAnnualFeePaid: false, feeAmount: null, feePaidDate: undefined, feeAcademicYear: undefined, feeVoucherNo: undefined, feeTransactionId: undefined });
      toast.success(`"${school.name}" ၏ နှစ်စဉ်ကြေးကို မပေးသွင်းရသေးအဖြစ် ပြောင်းလဲလိုက်ပါပြီ`);
      syncData(false);
    } catch (err) {
      toast.error('ပြောင်းလဲ၍ မရပါ');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-12 text-center animate-pulse space-y-4">
        <div className="h-8 bg-slate-200 rounded-md w-1/3 mx-auto"></div>
        <div className="h-4 bg-slate-100 rounded-md w-1/2 mx-auto"></div>
        <div className="h-40 bg-slate-100 rounded-xl"></div>
      </div>
    );
  }

  if (!school) {
    return (
      <div className="max-w-4xl mx-auto bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-4">
        <SchoolIcon className="w-12 h-12 text-slate-300 mx-auto" />
        {/* v24.13: a fetch error shows an error state, not the not-found text. */}
        <h3 className="text-xl font-bold text-slate-700">{fetchError ? 'အချက်အလက် ဖတ်ယူ၍ မရပါ' : 'ကျောင်းအချက်အလက် ရှာမတွေ့ပါ'}</h3>
        <p className="text-slate-500 text-sm">{fetchError ? 'အင်တာနက်ချိတ်ဆက်မှု စစ်ဆေးပြီး ပြန်လည်ကြိုးစားပါ။' : 'ရှာဖွေနေသော ကျောင်းအချက်အလက် မရှိတော့ပါ သို့မဟုတ် ဖျက်လိုက်ပြီး ဖြစ်နိုင်ပါသည်။'}</p>
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> ရှမ်း (တောင်) ကျောင်းစာရင်းသို့ ပြန်သွားရန်
        </button>
      </div>
    );
  }

  // v24.15 (P24): the categorized phone helper covers every *Phone2 /
  // *Phones field — the old hand-rolled Coordinator lists omitted the
  // second numbers entirely. (getCategorizedSchoolPhones was already
  // imported but unused.)
  const categorizedPhones = getCategorizedSchoolPhones(school);

  return (
    <div className="max-w-4xl mx-auto space-y-6 w-full xl:max-w-6xl">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-sky-800 hover:text-sky-950 transition cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> ရှမ်း (တောင်) ကျောင်းစာရင်းသို့ ပြန်သွားရန်
      </button>

      {/* Admin Quick Control Bar (if signed in) */}
      {canEditSchool && (
        <div className="bg-sky-50 border border-sky-200 p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-bold text-sky-950">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>အက်ဒမင် စီမံခန့်ခွဲမှု:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Quick 1-Click Fee Toggle — admin/moderator only */}
            {isAdminSession && (
            <button
              onClick={handleToggleFeeStatus}
              type="button"
              className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer shadow-2xs ${
                isCurrentYearPaid(school)
                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300 hover:bg-emerald-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
              title="နှစ်စဉ်ကြေး အခြေအနေ ပြောင်းရန်"
            >
              {isCurrentYearPaid(school) ? 'နှစ်စဉ်ကြေး: သွင်းပြီး ✓' : 'နှစ်စဉ်ကြေး: မသွင်းရသေး ✗'}
            </button>
            )}

            {/* Edit School Button — v24.12: opens the edit form directly.
                Before, this was a plain link to /admin?tab=schools, so the
                admin landed on the school list and had to find the school
                and click edit a second time. Now an admin/moderator goes
                to Admin with the school id, and Admin opens the form for
                that school at once; the school's own account goes to its
                School Portal instead (it cannot use the Admin Console). */}
            <button
              onClick={() => {
                if (isAdminSession) navigate('/admin?tab=schools', { state: { editSchoolId: school.id } });
                else navigate('/school-portal');
              }}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 transition shadow-2xs cursor-pointer"
              title="ဤကျောင်းအချက်အလက်ကို ပြင်ဆင်ရန်"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>ပြင်ဆင်ရန်</span>
            </button>

            {/* Delete School Button — ADMIN ONLY (v24.16, C-9.2).
                Moderators keep the edit / fee controls above, but school
                delete is an irreversible cascade. v24.16 (Track A, D-S2):
                separated from the other admin buttons by a divider + gap,
                so it cannot be hit by mistake. */}
            {isAdminRole && (
            <>
            <span className="hidden sm:block w-px self-stretch bg-sky-300/70 mx-1" aria-hidden="true" />
            <button
              onClick={handleDeleteSchool}
              type="button"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition shadow-2xs cursor-pointer"
              title="ဤကျောင်းကို အပြီးပိုင် ဖျက်ရန်"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>ဖျက်ရန်</span>
            </button>
            </>
            )}
          </div>
        </div>
      )}

      <div className="bg-white p-6 sm:p-10 rounded-2xl border border-slate-200 shadow-xs space-y-8 w-full overflow-hidden">
        {/* Header Profile */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 border-b border-slate-100 pb-6 min-w-0">
          {school.logoUrl && !logoBroken ? (
            <img
              src={cloudinaryThumbUrl(school.logoUrl, 192)}
              alt={school.name}
              width={96}
              height={96}
              decoding="async"
              onError={() => setLogoBroken(true)}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-slate-200 bg-white p-1 shrink-0"
            />
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-sky-900 text-white flex items-center justify-center shrink-0">
              <SchoolIcon className="w-10 h-10" />
            </div>
          )}
          <div className="space-y-2 min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-sky-950 break-words">
              {school.name}
            </h1>
            {/* v24.16 (Track A, D-N2): share this school's page. */}
            <div className="pt-0.5">
              <ShareButton
                title={school.name}
                text={`${school.name} ၏ အချက်အလက်`}
                variant="secondary"
                label="မျှဝေရန်"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {school.level && (
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                  {school.level}
                </span>
              )}

              {/* School Status Indicator Badge */}
              {school.status === 'under_review' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>စိစစ်ဆဲ</span>
                </span>
              ) : school.status === 'inactive' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
                  <span className="w-2 h-2 rounded-full bg-slate-400" />
                  <span>ယာယီရပ်နား</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>လည်ပတ်ဆဲ</span>
                </span>
              )}
              {isCurrentYearPaid(school) ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>နှစ်စဉ်ကြေး သွင်းပြီး{hasUnknownFeeYear(school) ? ' (ပညာသင်နှစ် မသိ)' : ''}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                  <XCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>နှစ်စဉ်ကြေး မသွင်းရသေး</span>
                </span>
              )}
            </div>
            {(() => {
              const allSchoolPhones = [
                school.schoolPhone,
                school.schoolPhone2,
                ...(Array.isArray(school.schoolPhones) ? school.schoolPhones : []),
              ].filter(Boolean);
              if (allSchoolPhones.length === 0) return null;
              return (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-sm text-slate-600">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <Phone className="w-4 h-4 text-sky-600 shrink-0" />
                    ကျောင်းဖုန်း:
                  </span>
                  {allSchoolPhones.map((ph, idx) => (
                    <a
                      key={idx}
                      href={`tel:${cleanDialNumber(ph)}`}
                      className="text-sky-700 font-bold hover:underline bg-sky-50 px-2.5 py-1.5 rounded-lg border border-sky-200 break-all"
                    >
                      {ph}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Annual Fee Status & Student Count Range Section */}
        <div
          className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
            isCurrentYearPaid(school)
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  isCurrentYearPaid(school)
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                {isCurrentYearPaid(school) ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">နှစ်စဉ်ကြေး ပေးသွင်းမှု အခြေအနေ</p>
                <h3 className="font-extrabold text-base sm:text-lg">
                  {isCurrentYearPaid(school) ? 'နှစ်စဉ်ကြေး ပေးသွင်းပြီးဖြစ်ပါသည်' : 'နှစ်စဉ်ကြေး မသွင်းရသေးပါ'}
                </h3>
              </div>
            </div>
            <div className="sm:text-right text-xs font-medium text-slate-500 pl-11 sm:pl-0">
              {isCurrentYearPaid(school) ? (
                <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-300">
                  အသင်းဝင် အခွင့်အရေး အပြည့်အဝရရှိထားသည်
                </span>
              ) : (
                <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold border border-amber-300">
                  နှစ်စဉ်ကြေး မသွင်းရသေးပါ (ပေးသွင်းရန် ဆိုင်းငံ့ဆဲ)
                </span>
              )}
            </div>
          </div>

          {/* Student Range & Fee Amount Details Sub-card */}
          <div className="pt-3 border-t border-slate-200/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/80 p-2.5 rounded-xl border border-slate-200/60">
              <span className="text-xs text-slate-500 block">ကျောင်းသားဦးရေ Range</span>
              <strong className="text-slate-900 font-bold text-xs sm:text-sm">
                {school.studentRange ? `${school.studentRange} ဦး` : 'မဖော်ပြထားပါ'}
              </strong>
            </div>

            <div className="bg-white/80 p-2.5 rounded-xl border border-slate-200/60">
              <span className="text-xs text-slate-500 block">တိကျသော ကျောင်းသားဦးရေ</span>
              <strong className="text-slate-900 font-bold text-xs sm:text-sm">
                {school.studentCount ? `${toMyanmarDigits(Number(school.studentCount).toLocaleString('en-US'))} ဦး` : 'မဖော်ပြထားပါ'}
              </strong>
            </div>

            <div className="bg-white/80 p-2.5 rounded-xl border border-slate-200/60">
              <span className="text-xs text-slate-500 block">နှစ်စဉ်ကြေး ပမာဏ</span>
              <strong className="text-sky-950 font-extrabold text-xs sm:text-sm">
                {/* v24.6: never invent a fee — a missing amount used to show 50,000 ကျပ် as fact */}
                {school.feeAmount ? `${toMyanmarDigits(Number(school.feeAmount).toLocaleString('en-US'))} ကျပ်` : 'မဖော်ပြထားပါ'}
              </strong>
            </div>

            <div className="bg-white/80 p-2.5 rounded-xl border border-slate-200/60">
              <span className="text-xs text-slate-500 block">ပညာသင်နှစ်</span>
              <strong className="text-slate-800 font-bold text-xs sm:text-sm">
                {/* v24.16 (Track A, D-S5): when this year is unpaid, say so
                    and name the last year paid — the raw stored year alone
                    looked like a paid year next to the unpaid badge. */}
                {isCurrentYearPaid(school)
                  ? (school.feeAcademicYear || 'ပညာသင်နှစ် မသိ')
                  : school.feeAcademicYear
                    ? `မသွင်းရသေးပါ (နောက်ဆုံး ပေးခဲ့သည်မှာ ${school.feeAcademicYear})`
                    : 'မဖော်ပြထားပါ'}
              </strong>
            </div>
          </div>
        </div>

        {/* Location & Address Section (ကျောင်းလိပ်စာ၊ မြို့နယ်၊ မြို့၊ ဇုန်) —
            v24.16 (Track A, D-S4): always shown; "မဖော်ပြထားပါ" when empty,
            so an empty address no longer looks like a missing section. */}
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-sky-950 border-b border-slate-100 pb-2">
              <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
              <span>ကျောင်းတည်နေရာနှင့် လိပ်စာ အချက်အလက်များ</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              {!(school.address || school.township || school.city || school.zone) && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-sm text-slate-500 font-medium block">ကျောင်းလိပ်စာ</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">မဖော်ပြထားပါ</span>
                </div>
              )}
              {school.address && (
                <div className="sm:col-span-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-sm text-slate-500 font-medium block">ကျောင်းလိပ်စာ</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">{school.address}</span>
                </div>
              )}
              {school.township && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-sm text-slate-500 font-medium block">မြို့နယ်</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">{school.township}</span>
                </div>
              )}
              {school.city && (
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-sm text-slate-500 font-medium block">မြို့</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">{school.city}</span>
                </div>
              )}
              {school.zone && (
                <div className="bg-sky-50 p-3 rounded-xl border border-sky-100">
                  <span className="text-sm text-sky-800 font-medium block">ဇုန်</span>
                  <span className="font-extrabold text-sky-950 text-sm mt-0.5 block">{school.zone}</span>
                </div>
              )}
            </div>
          </div>

        
        {/* Contact Roles Grid (Founder, Admin, Coordinator 1, Coordinator 2) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Founder */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sky-900 border-b border-slate-100 pb-2 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span> တည်ထောင်သူ
            </h3>
            <p className="text-base font-semibold text-slate-900">{school.founderName || 'မဖော်ပြထားပါ'}</p>
            {(() => {
              const phones = categorizedPhones.filter(p => p.category === 'founder');
              if (phones.length === 0) return null;
              return (
                <div className="space-y-1.5">
                  {phones.map((p) => (
                    <a key={p.key} href={`tel:${p.cleanDial}`} className="flex items-center gap-2 text-sm text-sky-700 hover:text-sky-900 font-medium">
                      <Phone className="w-4 h-4 text-sky-500 shrink-0" /> {p.number}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Administrator / Principal */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sky-900 border-b border-slate-100 pb-2 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-500"></span> စီမံအုပ်ချုပ်သူ
            </h3>
            <p className="text-base font-semibold text-slate-900">{school.adminName || 'မဖော်ပြထားပါ'}</p>
            {(() => {
              const phones = categorizedPhones.filter(p => p.category === 'admin');
              if (phones.length === 0) return null;
              return (
                <div className="space-y-1.5">
                  {phones.map((p) => (
                    <a key={p.key} href={`tel:${p.cleanDial}`} className="flex items-center gap-2 text-sm text-sky-700 hover:text-sky-900 font-medium">
                      <Phone className="w-4 h-4 text-sky-500 shrink-0" /> {p.number}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Coordinator 1 */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sky-900 border-b border-slate-100 pb-2 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span> တာဝန်ခံ (၁)
            </h3>
            <p className="text-base font-semibold text-slate-900">{school.responsiblePerson1Name || school.contactName || 'မဖော်ပြထားပါ'}</p>
            {(() => {
              const phones = categorizedPhones.filter(p => p.category === 'contact1');
              if (phones.length === 0) return null;
              return (
                <div className="space-y-1.5">
                  {phones.map((p) => (
                    <a key={p.key} href={`tel:${p.cleanDial}`} className="flex items-center gap-2 text-sm text-sky-700 hover:text-sky-900 font-medium">
                      <Phone className="w-4 h-4 text-sky-500 shrink-0" /> {p.number}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* Coordinator 2 */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sky-900 border-b border-slate-100 pb-2 text-sm flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span> တာဝန်ခံ (၂)
            </h3>
            <p className="text-base font-semibold text-slate-900">{school.responsiblePerson2Name || school.contact2Name || 'မဖော်ပြထားပါ'}</p>
            {(() => {
              const phones = categorizedPhones.filter(p => p.category === 'contact2');
              if (phones.length === 0) return null;
              return (
                <div className="space-y-1.5">
                  {phones.map((p) => (
                    <a key={p.key} href={`tel:${p.cleanDial}`} className="flex items-center gap-2 text-sm text-sky-700 hover:text-sky-900 font-medium">
                      <Phone className="w-4 h-4 text-sky-500 shrink-0" /> {p.number}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
    {/* Notes */}
        {(school.schoolNote || school.note) && (
          <div className="border-t border-slate-100 pt-6 space-y-4">
            {school.schoolNote && (
              <div>
                <h3 className="font-bold text-sm text-sky-900 mb-1">ကျောင်းဘက်မှ မှတ်ချက်</h3>
                <p className="text-slate-700 text-sm whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {school.schoolNote}
                </p>
              </div>
            )}
            {school.note && (
              <div>
                <h3 className="font-bold text-sm text-sky-900 mb-1">မှတ်စုတို</h3>
                <p className="text-slate-700 text-sm whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-200">
                  {school.note}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
