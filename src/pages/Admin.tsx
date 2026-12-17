import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { collection, getDocs, doc, updateDoc, deleteField, query, orderBy } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { toast } from 'sonner';
import { confirmDialog } from '../components/ConfirmModal';
import { Association, NewsTicker, AdminUser, School } from '../types';
import { useData, sortAnnouncementsByEventDate } from '../context/DataContext';
import { getUnifiedSchoolLevels } from '../lib/schoolLevels';
import {
  FileText, School as SchoolIcon, Building2,
  Megaphone, Calendar, Layers, History, Mail,
  HardDriveDownload, XCircle, Trophy,
  FolderOpen, Coins, UserCog, LayoutDashboard, Images, Eye, EyeOff, BarChart3
} from 'lucide-react';
import { createSchoolAccount } from '../lib/schoolAuth';
import { getAdminSession, clearAdminSession, changeAdminPassword, sendAdminPasswordReset, mapFirebaseAuthError } from '../lib/adminAuth';
import { getGlobalAcademicYear, normalizeAcademicYear, isCurrentYearPaid } from '../lib/academicYear';
import { toLatinDigits, toMyanmarDigits } from '../lib/myanmarDigits';
import { parseStoredDate } from '../lib/myanmarDate';
import { recordAnnualFeePayment } from '../lib/finance';
import { recordAuditLog } from '../lib/audit';
import { canAccessTab } from '../lib/roles';
import { normalizeSchoolRow, exportSchoolsToExcel } from '../lib/excel';
import { planExcelMerge, applyExcelMergeUpdate, type ExcelMergePlan } from '../lib/excelMerge';
import SchoolForm from '../components/admin/SchoolForm';
import AdminSchoolManager from '../components/admin/AdminSchoolManager';
import ExcelMergePreview from '../components/admin/ExcelMergePreview';
import AddressUpdatePreview from '../components/admin/AddressUpdatePreview';
import type { AddressUpdatePlan } from '../lib/addressUpdate';
import AdminEventManager from '../components/admin/AdminEventManager';
import AdminFinanceManager from '../components/admin/AdminFinanceManager';
import AdminSportsManager from '../components/admin/AdminSportsManager';
import AdminDocumentManager from '../components/admin/AdminDocumentManager';
import AdminGalleryManager from '../components/admin/AdminGalleryManager';
import AdminRequestsManager from '../components/admin/AdminRequestsManager';
import AdminNavigation, { AdminNavItem } from '../components/admin/AdminNavigation';
import AdminDashboardTab from '../components/admin/AdminDashboardTab';
import AdminAnnouncementsTab from '../components/admin/AdminAnnouncementsTab';
import AdminAssociationsTab from '../components/admin/AdminAssociationsTab';
import AdminLevelsTab from '../components/admin/AdminLevelsTab';
import AdminTickersTab from '../components/admin/AdminTickersTab';
import AdminAccountsTab from '../components/admin/AdminAccountsTab';
import AdminAuditLogsTab from '../components/admin/AdminAuditLogsTab';
import AdminBackupTab from '../components/admin/AdminBackupTab';
import AdminDataTab from '../components/admin/AdminDataTab';

export default function Admin() {
  // v24.7: the session is re-read whenever admin auth changes (login,
  // logout, role change). Before, it was read once at mount and fell back
  // to 'moderator', so a refreshed admin page could hide the admin-only
  // tabs until logout/login.
  const [, setAdminSessionTick] = useState(0);
  useEffect(() => {
    const handler = () => setAdminSessionTick((t) => t + 1);
    window.addEventListener('sssps_admin_auth_changed', handler);
    return () => window.removeEventListener('sssps_admin_auth_changed', handler);
  }, []);
  const adminSession = getAdminSession();
  const {
    schools: globalSchools, announcements: globalAnnouncements, schoolLevels,
    addSchool, updateSchool, deleteSchool: deleteSchoolFromContext, getSchoolDeleteImpact,
  } = useData();

  // v24.7: honour ?tab=finance (and friends) so links like the Receipt
  // "back to Finance" button land on the right tab instead of Dashboard.
  const [activeTab, setActiveTab] = useState<'dashboard' | 'announcements' | 'associations' | 'schools' | 'tickers' | 'audit_logs' | 'accounts' | 'levels' | 'backup' | 'data' | 'events' | 'sports' | 'documents' | 'gallery' | 'finance' | 'requests'>(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    const validTabs = ['dashboard', 'announcements', 'associations', 'schools', 'tickers', 'audit_logs', 'accounts', 'levels', 'backup', 'data', 'events', 'sports', 'documents', 'gallery', 'finance', 'requests'];
    return (validTabs.includes(t || '') ? t : 'dashboard') as any;
  });

  // Only two roles: 'admin' (full access) and 'moderator'.
  // Legacy roles are already normalized to these two in adminAuth.normalizeRole().
  const role = adminSession?.role || 'moderator';
  // v24.15 (P12): the role is only trustworthy once the cached session was
  // computed FOR the currently signed-in user. On a fresh load the cache
  // still says 'moderator' until the async admins-doc read lands — acting
  // on that placeholder redirected a true admin off a deep link and showed
  // a moderator the admin-only tabs for one paint. The cache is resolved
  // when its uid matches the current user (the listener always stamps the
  // uid, even for non-admins); with no signed-in user there is nothing to
  // resolve (ProtectedRoute handles that case).
  const sessionResolved = !auth.currentUser || adminSession.uid === auth.currentUser.uid;

  const canAccess: Record<string, boolean> = {
    dashboard: canAccessTab(role, 'dashboard'),
    announcements: canAccessTab(role, 'announcements'),
    associations: canAccessTab(role, 'associations'),
    schools: canAccessTab(role, 'schools'),
    levels: canAccessTab(role, 'levels'),
    tickers: canAccessTab(role, 'tickers'),
    audit_logs: canAccessTab(role, 'audit_logs'),
    accounts: canAccessTab(role, 'accounts'),
    backup: canAccessTab(role, 'backup'),
    data: canAccessTab(role, 'data'),
    events: canAccessTab(role, 'events'),
    sports: canAccessTab(role, 'sports'),
    documents: canAccessTab(role, 'documents'),
    gallery: canAccessTab(role, 'gallery'),
    finance: canAccessTab(role, 'finance'),
    requests: canAccessTab(role, 'requests'),
  };

  // v24.15 (P12): never redirect while the role is still resolving — the
  // redirect below must not act on the 'moderator' placeholder.
  useEffect(() => {
    if (!sessionResolved) return;
    if (canAccess[activeTab] === false) {
      const firstAccessible = Object.keys(canAccess).find(key => canAccess[key]);
      if (firstAccessible) setActiveTab(firstAccessible as any);
    }
  }, [activeTab, role, sessionResolved]);

  // Shared data state (tabs receive what they need via props)
  const [schools, setSchools] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [associations, setAssociations] = useState<Association[]>([]);
  const [tickers, setTickers] = useState<NewsTicker[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  // v24.16 (C-1.5): a failed fetch used to fail silently (console.error
  // only) and the tabs showed empty — "Admin အကောင့် 0 ခု" with data
  // actually present. A failed fetch now toasts and shows a retry banner.
  const [dataLoadError, setDataLoadError] = useState(false);
  // v24.16 (C-2.3): bumped when a status change is cancelled, so the
  // controlled status select re-renders with the unchanged school status
  // instead of staying on the value the admin just picked.
  const [, setStatusRevertTick] = useState(0);

  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [isSchoolFormOpen, setIsSchoolFormOpen] = useState(false);
  const [isUploadingExcel, setIsUploadingExcel] = useState(false);
  // v24.25: Excel merge-update preview state. The plan is computed from
  // the chosen file and shown for confirmation before anything is written.
  const [mergePreview, setMergePreview] = useState<{ fileName: string; plan: ExcelMergePlan } | null>(null);
  const [isReadingMergeFile, setIsReadingMergeFile] = useState(false);
  const [isApplyingMerge, setIsApplyingMerge] = useState(false);
  // v24.26: Admin address fill from the bundled nationwide-list match
  // table. Admin-only (stricter than the moderator update rule): the
  // button is hidden for moderators and the handler re-checks the role.
  const [addressPreview, setAddressPreview] = useState<AddressUpdatePlan | null>(null);
  const [isApplyingAddress, setIsApplyingAddress] = useState(false);
  const [excelUploadState, setExcelUploadState] = useState<any>({ status: 'idle', fileName: '', stageText: '', progressPercent: 0 });

  const [schoolAccountModal, setSchoolAccountModal] = useState<School | null>(null);
  const [schoolAccEmail, setSchoolAccEmail] = useState('');
  const [schoolAccPassword, setSchoolAccPassword] = useState('');
  const [showSchoolAccPassword, setShowSchoolAccPassword] = useState(false);
  const [isCreatingSchoolAcc, setIsCreatingSchoolAcc] = useState(false);

  const [isChangingPassModal, setIsChangingPassModal] = useState(false);
  const [targetChangePassEmail, setTargetChangePassEmail] = useState('');
  const [newAdminPasswordInput, setNewAdminPasswordInput] = useState('');
  const [savingNewPassword, setSavingNewPassword] = useState(false);
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  // v24.15 (P33): await the sign-out BEFORE navigating — and if it fails,
  // say so honestly and STAY on the page. Before, a failed sign-out still
  // navigated to /login while the Firebase session persisted, so /admin
  // re-admitted the "logged out" user.
  const handleLogout = async () => {
    const ok = await clearAdminSession();
    if (!ok) { toast.error('အကောင့်မှ ထွက်ရာတွင် အမှားဖြစ်ပွားပါသည် — ပြန်လည်ကြိုးစားပါ'); return; }
    toast.info('အကောင့်မှ ထွက်ပြီးပါပြီ');
    navigate('/login');
  };

  useEffect(() => { if (globalSchools) setSchools(globalSchools); }, [globalSchools]);
  useEffect(() => { if (globalAnnouncements) setAnnouncements(globalAnnouncements); }, [globalAnnouncements]);

  const unifiedLevels = useMemo(() => getUnifiedSchoolLevels(schoolLevels, schools), [schoolLevels, schools]);

  // v24.16 (C-1.5): a failed fetch is no longer silent — toast + retry
  // banner (see dataLoadError) instead of an empty list that looks like
  // "no data". The retry handler below re-runs all five fetches.
  const handleDataLoadError = (e: unknown) => {
    console.error(e);
    setDataLoadError(true);
    toast.error('ဒေတာ ဆွဲယူ၍မရပါ — ပြန်စမ်းပါ');
  };
  const fetchAnnouncements = async () => { try { const s = await getDocs(collection(db, 'announcements')); setAnnouncements(sortAnnouncementsByEventDate(s.docs.map(d => ({ id: d.id, ...d.data() })) as any)); } catch (e) { handleDataLoadError(e); } };
  const fetchAssociations = async () => { try { const s = await getDocs(collection(db, 'associations')); setAssociations(s.docs.map(d => ({ id: d.id, ...d.data() })) as Association[]); } catch (e) { handleDataLoadError(e); } };
  const fetchSchools = async () => { try { const s = await getDocs(collection(db, 'schools')); setSchools(s.docs.map(d => ({ id: d.id, ...d.data() }))); } catch (e) { handleDataLoadError(e); } };
  const fetchTickers = async () => { try { const q = query(collection(db, 'tickers'), orderBy('createdAt', 'desc')); const s = await getDocs(q); setTickers(s.docs.map(d => ({ id: d.id, ...d.data() })) as NewsTicker[]); } catch (e) { handleDataLoadError(e); } };
  const fetchAdmins = async () => { try { const s = await getDocs(collection(db, 'admins')); setAdmins(s.docs.map(d => ({ id: d.id, ...d.data() })) as AdminUser[]); } catch (e) { handleDataLoadError(e); } };
  const handleRetryDataLoad = () => {
    setDataLoadError(false);
    fetchSchools(); fetchAnnouncements(); fetchAssociations(); fetchTickers(); fetchAdmins();
  };

  useEffect(() => {
    fetchAssociations(); fetchTickers(); fetchAdmins();
  }, []);

  // School Accounts
  const handleCreateSchoolAccount = async (e: React.FormEvent) => {
    e.preventDefault(); if (!schoolAccountModal) return;
    if (!schoolAccEmail || !schoolAccPassword || schoolAccPassword.length < 6) { toast.error('အီးမေးလ်နှင့် စကားဝှက် (၆ လုံး) ဖြည့်စွက်ပါ'); return; }
    try { setIsCreatingSchoolAcc(true); await createSchoolAccount(schoolAccEmail, schoolAccPassword, schoolAccountModal.id); await recordAuditLog({ action: 'create', entityType: 'admin', entityId: schoolAccountModal.id, entityName: schoolAccountModal.name, details: `ကျောင်းအကောင့် ဖွင့်ခြင်း (${schoolAccEmail})` }); toast.success('ကျောင်းအကောင့် ဖန်တီးပြီးပါပြီ'); setSchoolAccountModal(null); setSchoolAccEmail(''); setSchoolAccPassword(''); fetchSchools(); } catch (e: any) { toast.error(mapFirebaseAuthError(e.code || e.message) || 'ဖန်တီး၍မရပါ'); } finally { setIsCreatingSchoolAcc(false); }
  };

  // v24.13 (A5): "အသစ်ပြန်ဖွင့်မည်" could never succeed — createSchoolAccount
  // refuses when an account already exists, and the client SDK cannot
  // delete another user's Auth account. The feasible path is unlinking:
  // clear authUid + accountEmail on the school doc (confirmed + audited)
  // so a NEW account can then be created. The old Auth account itself
  // must still be removed in Firebase Console > Authentication.
  const handleUnlinkSchoolAccount = async (school: School) => {
    if (!(await confirmDialog(`"${school.name}" ၏ အကောင့်ချိတ်ဆက်မှုကို ဖြုတ်မည်လား? ဖြုတ်ပြီးလျှင် အကောင့်အသစ် ထပ်ဖွင့်နိုင်ပါသည်။ သတိပြုရန် — အကောင့်အဟောင်း ကိုယ်တိုင်ကိုတော့ Firebase Console > Authentication တွင် သီးခြား ဖျက်ရပါမည်။`))) return;
    try {
      await updateDoc(doc(db, 'schools', school.id), { authUid: deleteField(), accountEmail: deleteField(), updatedAt: new Date().toISOString() });
      await recordAuditLog({ action: 'update', entityType: 'school', entityId: school.id, entityName: school.name, details: `ကျောင်းအကောင့် ချိတ်ဆက်မှု ဖြုတ်ခြင်း (${school.accountEmail || school.authUid || ''}) — အကောင့်အသစ် ထပ်ဖွင့်နိုင်ပြီ` });
      toast.success('အကောင့်ချိတ်ဆက်မှု ဖြုတ်ပြီးပါပြီ — အကောင့်အသစ် ထပ်ဖွင့်နိုင်ပါပြီ');
      fetchSchools();
    } catch (e) { toast.error('ဖြုတ်၍မရပါ'); }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault(); if (newAdminPasswordInput.trim().length < 6) { toast.error('စကားဝှက် ၆ လုံး ရှိရပါမည်'); return; }
    setSavingNewPassword(true);
    try { const r = await changeAdminPassword(targetChangePassEmail, newAdminPasswordInput.trim()); if (!r.success) { toast.error(r.error || 'ပြောင်း၍မရပါ'); return; } if (r.error) { toast.info(r.error); } else { toast.success('ပြောင်းပြီးပါပြီ'); } setIsChangingPassModal(false); setNewAdminPasswordInput(''); } catch (e) { toast.error('အမှားဖြစ်ပွားပါသည်'); } finally { setSavingNewPassword(false); }
  };
  const handleSendResetEmailFromModal = async () => {
    if (!targetChangePassEmail) return; setIsSendingResetEmail(true);
    try { const r = await sendAdminPasswordReset(targetChangePassEmail); if (r.success) { toast.success('Reset လင့်ခ် ပို့ပြီးပါပြီ'); setIsChangingPassModal(false); } else { toast.error(r.error || 'ပို့၍မရပါ'); } } catch (e) { toast.error('အမှားဖြစ်ပွားပါသည်'); } finally { setIsSendingResetEmail(false); }
  };

  // School Handlers
  const startEditSchool = (s: any) => { setEditingSchoolId(s.id); setIsSchoolFormOpen(true); };
  const cancelEditSchool = () => { setEditingSchoolId(null); setIsSchoolFormOpen(false); };

  // v24.12: arriving from a SchoolDetail Edit button carries { editSchoolId }
  // in location.state — open the edit form for that school directly instead
  // of landing on the list and making the admin find the school and click
  // edit a second time. Waits for the schools list to load; consumes the
  // request afterwards so a refresh or later visit does not reopen it.
  useEffect(() => {
    const editSchoolId = (location.state as any)?.editSchoolId as string | undefined;
    if (!editSchoolId || !canAccess.schools) return;
    const target = schools.find((s: any) => s.id === editSchoolId);
    if (!target) {
      if (schools.length > 0) {
        toast.error('ပြင်ဆင်ရန် ကျောင်းကို ရှာမတွေ့ပါ');
        navigate(location.pathname + location.search, { replace: true, state: {} });
      }
      return;
    }
    setActiveTab('schools');
    startEditSchool(target);
    navigate(location.pathname + location.search, { replace: true, state: {} });
  }, [location.state, schools, canAccess.schools, navigate]);

  // v24.16 follow-up (N3): parse via toLatinDigits, strip only grouping
  // commas/spaces, keep a single decimal point and the sign — the old
  // replace(/[^0-9]/g, '') stripped Myanmar digits (၅၀ → '' → 0), commas
  // AND decimals (250,000.5 → 2500005). Negative / non-numeric -> null
  // (a negative fee or count is invalid, never a stored value).
  const parseAdminNumber = (v: unknown): number | null => {
    if (v === undefined || v === null || v === '') return null;
    if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
    const cleaned = toLatinDigits(String(v)).replace(/[,\s]/g, '').trim();
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  const onSchoolSubmit = async (data: any) => {
    try {
      const rawCount = parseAdminNumber(data.studentCount);
      // v24.16 follow-up: a student count must be a non-negative integer —
      // mirrors the SchoolPortal validation (SchoolPortal.tsx:242-246).
      // A non-empty value that is decimal (၅၀.၅), negative or non-numeric
      // is rejected with an error toast, never silently rounded or stored
      // as null. Empty stays null (count cleared). parseAdminNumber is
      // shared with feeAmount and decimals remain valid there.
      const countGiven = data.studentCount !== undefined && data.studentCount !== null && String(data.studentCount).trim() !== '';
      if (countGiven && (rawCount === null || !Number.isInteger(rawCount))) {
        toast.error('ကျောင်းသားဦးရေ အနေနဲ့ ၀ သို့မဟုတ် အထက် ကိန်းပြည့်သာ ထည့်ပါ');
        return;
      }
      const cleanStudentCount = (rawCount !== null && !isNaN(rawCount)) ? rawCount : null;
      const rawFee = parseAdminNumber(data.feeAmount);
      // v24.7: no invented fee — when no amount is given the fee stays
      // empty instead of silently becoming the tier default / 200,000.
      const cleanFeeAmount = (rawFee !== null && !isNaN(rawFee)) ? rawFee : null;
      const payload = {
        ...data,
        address: data.address?.trim() || '', township: data.township?.trim() || '', city: data.city?.trim() || '', zone: data.zone?.trim() || '',
        schoolPhone: data.schoolPhone?.trim() || '', schoolPhone2: data.schoolPhone2?.trim() || '', schoolPhones: Array.isArray(data.schoolPhones) ? data.schoolPhones : [],
        founderName: data.founderName?.trim() || '', founderPhone: data.founderPhone?.trim() || '', founderPhone2: data.founderPhone2?.trim() || '', founderPhones: Array.isArray(data.founderPhones) ? data.founderPhones : [], founderViber: data.founderViber?.trim() || '', founderTelegram: data.founderTelegram?.trim() || '',
        adminName: data.adminName?.trim() || '', adminPhone: data.adminPhone?.trim() || '', adminPhone2: data.adminPhone2?.trim() || '', adminPhones: Array.isArray(data.adminPhones) ? data.adminPhones : [], adminViber: data.adminViber?.trim() || '', adminTelegram: data.adminTelegram?.trim() || '',
        responsiblePerson1Name: data.contactName?.trim() || '', responsiblePerson1Role: data.contactRole?.trim() || '', responsiblePerson1Phone: data.contactPhone?.trim() || '', responsiblePerson1Phone2: data.contactPhone2?.trim() || '', responsiblePerson1Phones: Array.isArray(data.contactPhones) ? data.contactPhones : [], responsiblePerson1Viber: data.contactViber?.trim() || '', responsiblePerson1Telegram: data.contactTelegram?.trim() || '',
        contactName: data.contactName?.trim() || '', contactRole: data.contactRole?.trim() || '', contactPhone: data.contactPhone?.trim() || '', contactPhone2: data.contactPhone2?.trim() || '', contactPhones: Array.isArray(data.contactPhones) ? data.contactPhones : [], contactViber: data.contactViber?.trim() || '', contactTelegram: data.contactTelegram?.trim() || '',
        responsiblePerson2Name: data.contact2Name?.trim() || '', responsiblePerson2Role: data.contact2Role?.trim() || '', responsiblePerson2Phone: data.contact2Phone?.trim() || '', responsiblePerson2Phone2: data.contact2Phone2?.trim() || '', responsiblePerson2Phones: Array.isArray(data.contact2Phones) ? data.contact2Phones : [], responsiblePerson2Viber: data.contact2Viber?.trim() || '', responsiblePerson2Telegram: data.contact2Telegram?.trim() || '',
        contact2Name: data.contact2Name?.trim() || '', contact2Role: data.contact2Role?.trim() || '', contact2Phone: data.contact2Phone?.trim() || '', contact2Phone2: data.contact2Phone2?.trim() || '', contact2Phones: Array.isArray(data.contact2Phones) ? data.contact2Phones : [], contact2Viber: data.contact2Viber?.trim() || '', contact2Telegram: data.contact2Telegram?.trim() || '',
        otherContacts: Array.isArray(data.otherContacts) ? data.otherContacts : [],
        studentRange: data.studentRange || '0-100', studentCount: cleanStudentCount, feeAmount: cleanFeeAmount, feeAcademicYear: data.feeAcademicYear || getGlobalAcademicYear(), feePaidDate: data.feePaidDate || '',
      };
      if (editingSchoolId) {
        await updateSchool(editingSchoolId, payload);
        await recordAuditLog({ action: 'update', entityType: 'school', entityId: editingSchoolId, entityName: data.name, details: 'ကျောင်းအချက်အလက် ပြင်ဆင်ခြင်း' });
        toast.success('ကျောင်းအချက်အလက် "' + data.name + '" ကို ပြင်ဆင်ပြီးပါပြီ');
      } else {
        const newId = await addSchool(payload);
        await recordAuditLog({ action: 'create', entityType: 'school', entityId: newId, entityName: data.name, details: 'ကျောင်းအသစ် ထည့်သွင်းခြင်း' });
        toast.success('ကျောင်းအသစ် "' + data.name + '" ကို ထည့်သွင်းပြီးပါပြီ');
      }
      cancelEditSchool(); fetchSchools();
    } catch (err) { toast.error('ကျောင်းအချက်အလက် သိမ်းဆည်းရာတွင် အမှားဖြစ်ပွားပါသည်'); }
  };

  const deleteSchool = async (id: string, name?: string) => {
    // v24.13 (A14): count the cascade impact BEFORE confirming, so the
    // dialog lists exactly what goes with the school. A failed count read
    // must not block the delete — the dialog then shows no counts, but
    // still warns about the login account.
    let impact: { transactionCount: number; eventCount: number; athleteCount: number; registrationCount: number; requestCount: number } | null = null;
    try {
      impact = await getSchoolDeleteImpact(id);
    } catch (e) {
      console.error('Could not load school delete impact:', e);
    }
    const impactText = impact
      ? ` ဤကျောင်းနှင့် ဆက်စပ်နေသော မှတ်တမ်းများလည်း အတူတကွ ဖျက်ပါမည် — ငွေသွင်းမှတ်တမ်း (${impact.transactionCount}) ခု၊ ပွဲစဉ် (${impact.eventCount}) ခု၊ အားကစားသမား (${impact.athleteCount}) ခု၊ စာရင်းသွင်းမှု (${impact.registrationCount}) ခု၊ တောင်းဆိုချက် (${impact.requestCount}) ခု။`
      : '';
    if (!(await confirmDialog(`"${name || 'ဤကျောင်း'}" ကို ဖျက်ရန် သေချာပါသလား?${impactText} ကျောင်း၏ Login အကောင့်ကိုတော့ Firebase Console တွင် သီးခြား ဖျက်ရပါမည်။`))) return;
    try { await deleteSchoolFromContext(id); await recordAuditLog({ action: 'delete', entityType: 'school', entityId: id, entityName: name, details: `ကျောင်း ဖျက်ခြင်း${impact ? ` (ငွေသွင်းမှတ်တမ်း ${impact.transactionCount} ခု၊ ပွဲစဉ် ${impact.eventCount} ခု၊ အားကစားသမား ${impact.athleteCount} ခု၊ စာရင်းသွင်းမှု ${impact.registrationCount} ခု၊ တောင်းဆိုချက် ${impact.requestCount} ခု အတူဖျက်ခြင်း)` : ''}` }); toast.success('ဖျက်ပြီးပါပြီ — ကျောင်း၏ Login အကောင့်ကို Firebase Console တွင် သီးခြား ဖျက်ပေးပါ'); fetchSchools(); } catch (e) { toast.error('ဖျက်၍မရပါ'); }
  };

  const handleToggleSchoolFee = async (school: School) => {
    // v24.16 (D-S10): this handler now only handles toggle-OFF. Toggle-ON
    // no longer records a payment instantly with the stored (possibly
    // last year's) amount — the schools list opens the fee modal for any
    // school not paid this year, so the amount/date/year can be checked
    // first (see AdminSchoolManager's toggle button). If this is ever
    // called for an unpaid school, refuse instead of recording.
    if (!isCurrentYearPaid(school)) {
      toast.error('နှစ်စဉ်ကြေး ပေးသွင်းရန် ကျောင်းစာရင်းရှိ "မသွင်းရသေး" ခလုတ်ကို နှိပ်ပြီး fee modal မှ ပမာဏ စစ်ဆေးပါ');
      return;
    }
    if (!(await confirmDialog(`"${school.name}" ၏ နှစ်စဉ်ကြေးပေးသွင်းပြီးမှုကို ပယ်ဖျက်မည်လား?`))) return;
    try {
      // Un-marking only clears the flag. The transaction record stays in
      // Finance (money history is never silently deleted) — delete it
      // there if the payment was recorded by mistake.
      // v24.15 (V32): also clear the stale fee amount / paid date / year
      // from the school doc, so no stale date feeds a receipt fallback.
      // v24.16 (D-M1): also clear the stored voucher + transaction id —
      // the old toggle-OFF left them, so the portal kept showing the old
      // voucher and the receipt link under "ပေးသွင်းရန် ကျန်ရှိပါသည်".
      await updateDoc(doc(db, 'schools', school.id), { isAnnualFeePaid: false, feeAmount: deleteField(), feePaidDate: deleteField(), feeAcademicYear: deleteField(), feeVoucherNo: deleteField(), feeTransactionId: deleteField(), updatedAt: new Date().toISOString() });
      await recordAuditLog({ action: 'update', entityType: 'school', entityId: school.id, entityName: school.name, details: 'နှစ်စဉ်ကြေး ပေးပြီးအမှတ် ပယ်ဖျက်ခြင်း (ငွေသွင်းမှတ်တမ်းကိုတော့ Finance တွင် ဆက်ထားပါသည်)' });
      toast.success('နှစ်စဉ်ကြေးအခြေအနေ ပြောင်းလဲပြီးပါပြီ');
      fetchSchools();
    } catch (e) { toast.error('ပြောင်းလဲ၍မရပါ'); }
  };

  // v24.16 (C-2.3): a status change used to apply instantly with no
  // confirm and no audit log — a stray tap could hide a school from the
  // public list (inactive) with no trace of who did it. Inactive now
  // asks first; every change is audit-logged with old → new status.
  const handleUpdateSchoolStatus = async (school: School, status: 'active' | 'under_review' | 'inactive') => {
    const oldStatus = (school.status || 'active') as 'active' | 'under_review' | 'inactive';
    if (oldStatus === status) return;
    if (status === 'inactive' && !(await confirmDialog(`"${school.name}" ကို "ရပ်နား" အခြေအနေသို့ ပြောင်းမည်လား? ရပ်နားထားသော ကျောင်းသည် အများပြည်သူ စာရင်းတွင် မပေါ်တော့ပါ။`))) {
      // The select is controlled by school.status, but the cancelled pick
      // stays visible until something re-renders — force one.
      setStatusRevertTick((t) => t + 1);
      return;
    }
    const statusLabel: Record<string, string> = { active: 'လည်ပတ်ဆဲ', under_review: 'စိစစ်ဆဲ', inactive: 'ရပ်နား' };
    try {
      await updateDoc(doc(db, 'schools', school.id), { status, updatedAt: new Date().toISOString() });
      await recordAuditLog({ action: 'update', entityType: 'school', entityId: school.id, entityName: school.name, details: `ကျောင်းအခြေအနေ ပြောင်းခြင်း — ${statusLabel[oldStatus] || oldStatus} → ${statusLabel[status]}` });
      toast.success('ကျောင်းအခြေအနေ ပြောင်းလဲပြီးပါပြီ');
      fetchSchools();
    } catch (e) { toast.error('ပြောင်းလဲ၍မရပါ'); }
  };

  const handleCleanDuplicateSchools = async () => {
    if (!(await confirmDialog('အမည် + မြို့နယ် တူသော ထပ်နေသော ကျောင်းများကို ရှာဖွေရှင်းလင်းမည်လား?'))) return;
    // v24.7: the dedup key is now name + township (+ zone) — before, two
    // different schools sharing only a name could lose one. Each delete is
    // guarded so one failure no longer aborts the whole cleanup silently.
    const seen = new Map<string, any>();
    let removed = 0;
    const failed: string[] = [];
    for (const s of schools) {
      const key = [(s.name || '').trim().toLowerCase(), (s.township || '').trim().toLowerCase(), (s.zone || '').trim().toLowerCase()].join('|');
      if (!key.replace(/\|/g, '')) continue;
      if (seen.has(key)) {
        try {
          await deleteSchoolFromContext(s.id);
          removed++;
        } catch (e) {
          failed.push(s.name || s.id);
        }
      } else {
        seen.set(key, s);
      }
    }
    if (removed > 0) await recordAuditLog({ action: 'bulk_delete', entityType: 'school', details: `ထပ်နေသော ကျောင်း (${removed}) ခု ရှင်းလင်းခြင်း` });
    if (failed.length > 0) {
      toast.error(`ထပ်နေသော ကျောင်း (${removed}) ခု ရှင်းပြီး၊ (${failed.length}) ခု ဖျက်၍မရပါ: ${failed.slice(0, 3).join(', ')}${failed.length > 3 ? '…' : ''}`);
    } else {
      toast.success(`ထပ်နေသော ကျောင်း (${removed}) ခုကို ရှင်းလင်းပြီးပါပြီ`);
    }
    fetchSchools();
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingExcel(true);
      setExcelUploadState({ status: 'reading', fileName: file.name, stageText: 'Excel ဖိုင်ဖတ်နေပါသည်...', progressPercent: 25 });
      // v24.19 (F11): xlsx loads only when a file is actually uploaded.
      // Inside this handler's existing try/catch, so a load failure takes
      // the same error path as a read failure (generic error toast, upload
      // state reset in `finally`). The parsing below is unchanged.
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);
      // v24.7: re-uploading the same file used to create duplicate schools,
      // and one bad row failed the whole import with only a generic error.
      // Now duplicates (same name + township) are skipped, each row is
      // guarded, and the summary says exactly what happened.
      const existingKeys = new Set(schools.map(s => [(s.name || '').trim().toLowerCase(), (s.township || '').trim().toLowerCase()].join('|')));
      let count = 0;
      let skipped = 0;
      const failedRows: number[] = [];
      // v24.13 (F2b): rows marked paid but with no fee amount import UNPAID
      // and are listed here, so the admin sees exactly which rows lost
      // their paid mark instead of silently gaining a bare flag.
      const unpaidWarnings: { row: number; name: string }[] = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          const normalized = normalizeSchoolRow(row);
          if (!normalized || !normalized.name) { skipped++; continue; }
          const key = [(normalized.name || '').trim().toLowerCase(), (normalized.township || '').trim().toLowerCase()].join('|');
          if (existingKeys.has(key)) { skipped++; continue; }
          // v24.13 (F2b): never write the row's paid flag on its own — a
          // flag with no transaction is a bare flag. The school is created
          // unpaid (and with no paid date); a real transaction is recorded
          // below when the row is paid AND has an amount > 0.
          const { isAnnualFeePaid: rowPaid, ...schoolData } = normalized;
          // v24.16 follow-up (N2): defence in depth — normalizeSchoolRow
          // already rejects negatives, but a negative fee must never reach
          // the school doc (it dragged expected totals down).
          const feeAmount = typeof normalized.feeAmount === 'number' ? Math.max(0, normalized.feeAmount) : null;
          const newId = await addSchool({ ...schoolData, isAnnualFeePaid: false, feePaidDate: '' });
          existingKeys.add(key);
          count++;
          setExcelUploadState({ status: 'uploading', fileName: file.name, stageText: `ကျောင်းများ ထည့်သွင်းနေသည် (${count}/${rows.length})...`, progressPercent: Math.round((count / rows.length) * 100) });
          if (rowPaid) {
            if (feeAmount && feeAmount > 0) {
              try {
                // v24.16 follow-up (N2): use the row's own parsed paid date
                // when it has one (validated, never rolled over); today is
                // only the fallback for a missing/malformed row date.
                const rowDate = (normalized.feePaidDate || '').trim().split('T')[0];
                const importDate = parseStoredDate(rowDate) ? rowDate : new Date().toISOString().split('T')[0];
                // v24.15 (V21): use the row's own feeAcademicYear when it
                // has one (normalized) — the global year is only the
                // fallback when the row has none. (normalizeSchoolRow
                // already normalizes the row's year; re-normalizing here
                // is a no-op for a valid year and guards the fallback.)
                const year = normalized.feeAcademicYear ? normalizeAcademicYear(normalized.feeAcademicYear) : getGlobalAcademicYear();
                const { voucherNo } = await recordAnnualFeePayment({ school: { id: newId, name: normalized.name } as School, amount: feeAmount, paidDate: importDate, academicYear: year });
                await recordAuditLog({ action: 'create', entityType: 'transaction', entityId: newId, entityName: normalized.name, details: `Excel တင်သွင်းမှု — နှစ်စဉ်ကြေး ${toMyanmarDigits(feeAmount.toLocaleString('en-US'))} ကျပ် (${year}, ${voucherNo})` });
              } catch (err) {
                failedRows.push(i + 2); // +1 header row, +1 for 1-based numbering
              }
            } else {
              unpaidWarnings.push({ row: i + 2, name: normalized.name });
            }
          }
        } catch (err) {
          failedRows.push(i + 2); // +1 header row, +1 for 1-based numbering
        }
      }
      if (count > 0) await recordAuditLog({ action: 'create', entityType: 'school', details: `Excel မှ ကျောင်း (${count}) ကျောင်း တင်သွင်းခြင်း (${file.name})` });
      const warningText = unpaidWarnings.length > 0
        ? ` — သတိပြုရန်: ပမာဏ မရှိလို့ မသွင်းရသေးအဖြစ် တင်သွင်းထားသော (${unpaidWarnings.length}) ကျောင်း (အတန်း: ${unpaidWarnings.slice(0, 5).map(w => w.row).join(', ')}${unpaidWarnings.length > 5 ? '…' : ''})`
        : '';
      if (failedRows.length > 0) {
        toast.error(`Excel တင်သွင်းခြင်း — (${count}) ကျောင်း အောင်မြင်ပြီး၊ (${skipped}) ခု ကျော်ပြီး၊ (${failedRows.length}) တန်း မအောင်မြင်ပါ (အတန်း: ${failedRows.slice(0, 5).join(', ')}${failedRows.length > 5 ? '…' : ''})${warningText}`);
      } else {
        toast.success(`Excel မှ ကျောင်းပေါင်း (${count}) ကျောင်း အောင်မြင်စွာ ထည့်သွင်းပြီးပါပြီ${skipped > 0 ? ` (ထပ်နေသော ${skipped} ခု ကျော်ထားပါသည်)` : ''}${warningText}`);
      }
      fetchSchools();
    } catch (err) {
      toast.error('Excel တင်သွင်းရာတွင် အမှားဖြစ်ပွားပါသည်');
    } finally {
      setIsUploadingExcel(false);
      e.target.value = '';
    }
  };


  // v24.25: Excel merge-update for EXISTING schools. The import above
  // only creates schools (duplicates are skipped), so it can never
  // backfill township/zone/level onto a school that already exists.
  // This reads the same template file, plans the changes with
  // planExcelMerge (name match, allowed fields only, empty cell =
  // untouched), shows a preview, and writes only after confirmation.
  // v24.32: the allowed fields now include student range / exact count /
  // annual-fee amount / paid status / fee year, so fee data for the
  // existing schools can be backfilled in one upload. A paid mark is
  // never a bare flag — it goes through recordAnnualFeePayment, the
  // same transaction+voucher path as the fee modal and the plain import.
  const handleExcelMergeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsReadingMergeFile(true);
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows: any[] = XLSX.utils.sheet_to_json(sheet);
      if (rows.length === 0) {
        toast.error('Excel ဖိုင်ထဲမှာ အချက်အလက် အတန်း မရှိပါ');
        return;
      }
      const plan = planExcelMerge(rows, schools);
      setMergePreview({ fileName: file.name, plan });
    } catch (err) {
      toast.error('Excel ဖိုင် ဖတ်ရာတွင် အမှားဖြစ်ပွားပါသည်');
    } finally {
      setIsReadingMergeFile(false);
      e.target.value = '';
    }
  };

  const handleConfirmExcelMerge = async () => {
    if (!mergePreview || isApplyingMerge) return;
    const { fileName, plan } = mergePreview;
    setIsApplyingMerge(true);
    let updatedSchools = 0;
    let updatedFields = 0;
    const failedNames: string[] = [];
    const reusedNames: string[] = [];
    for (const update of plan.updates) {
      try {
        // v24.32: one tested write order (applyExcelMergeUpdate) over
        // the three real paths — updateSchool for plain fields,
        // recordAnnualFeePayment for a paid mark (transaction + voucher
        // + flag together, never a bare flag), and the exact toggle-OFF
        // clear from handleToggleSchoolFee for an explicit
        // 'မသွင်းရသေး' (transaction history stays in Finance).
        const { payment } = await applyExcelMergeUpdate(update, {
          updateSchool: (id, payload) => updateSchool(id, payload as Partial<School>),
          recordPayment: async ({ schoolId, schoolName, amount, academicYear, paidDate }) => {
            const school = schools.find((x) => x.id === schoolId) ?? ({ id: schoolId, name: schoolName } as School);
            const result = await recordAnnualFeePayment({
              school,
              amount,
              paidDate: paidDate || new Date().toISOString().split('T')[0],
              academicYear,
            });
            await recordAuditLog({
              action: result.reused ? 'update' : 'create',
              entityType: 'transaction',
              entityId: schoolId,
              entityName: schoolName,
              details: result.reused
                ? `Excel Update — နှစ်စဉ်ကြေး (${academicYear}) ရှိပြီးသား မှတ်တမ်း ပြန်သုံးခြင်း (${result.voucherNo || 'voucher မရှိ'})၊ ပမာဏ ${toMyanmarDigits(result.amount.toLocaleString('en-US'))} ကျပ် — ငွေအသစ် မသွင်းပါ`
                : `Excel Update — နှစ်စဉ်ကြေး ${toMyanmarDigits(result.amount.toLocaleString('en-US'))} ကျပ် (${academicYear}, ${result.voucherNo})`,
            });
            return result;
          },
          clearFeeFlag: async (id) => {
            await updateDoc(doc(db, 'schools', id), { isAnnualFeePaid: false, feeAmount: deleteField(), feePaidDate: deleteField(), feeAcademicYear: deleteField(), feeVoucherNo: deleteField(), feeTransactionId: deleteField(), updatedAt: new Date().toISOString() });
          },
        });
        // A reused transaction mirrors ITS amount, which may differ from
        // the file — name those schools instead of claiming the file
        // amount was recorded.
        if (payment?.reused) reusedNames.push(update.schoolName);
        updatedSchools++;
        updatedFields += update.changes.length;
      } catch (err) {
        // Per-school capture: one failed write must not stop the rest,
        // and the failed school is named in the result — never silent.
        failedNames.push(update.schoolName);
      }
    }
    if (updatedSchools > 0) {
      await recordAuditLog({
        action: 'update',
        entityType: 'school',
        details: `Excel Update — ကျောင်း (${updatedSchools}) ကျောင်း၊ အချက် (${updatedFields}) ခု ပြောင်းလဲခြင်း (${fileName})${failedNames.length > 0 ? ` — မအောင်မြင်သော ကျောင်း: ${failedNames.join(', ')}` : ''}`,
      });
    }
    setIsApplyingMerge(false);
    setMergePreview(null);
    fetchSchools();
    const skippedCount = plan.noMatch.length + plan.ambiguous.length + plan.invalid.length + plan.duplicates.length;
    const reusedText = reusedNames.length > 0
      ? ` — နှစ်စဉ်ကြေး မှတ်တမ်း ရှိပြီးသားမို့ အဟောင်းကိုပဲ ပြန်သုံးသော (${reusedNames.length}) ကျောင်း: ${reusedNames.slice(0, 5).join(', ')}${reusedNames.length > 5 ? '…' : ''}`
      : '';
    if (failedNames.length > 0) {
      toast.error(`Excel Update — (${updatedSchools}) ကျောင်း အောင်မြင်ပြီး၊ (${failedNames.length}) ကျောင်း မအောင်မြင်ပါ: ${failedNames.slice(0, 5).join(', ')}${failedNames.length > 5 ? '…' : ''} — ဖိုင်ကို ပြန်တင်ပြီး ထပ်စမ်းနိုင်ပါသည်${reusedText}`);
    } else {
      toast.success(`Excel Update ပြီးပါပြီ — ကျောင်း (${updatedSchools}) ကျောင်း၊ အချက် (${updatedFields}) ခု ပြောင်းလဲပြီးပါပြီ${skippedCount > 0 ? ` (ကျော်ထားသော အတန်း ${skippedCount} ခု)` : ''}${reusedText}`);
    }
  };

  // v24.26: address fill-empty-only from the bundled match table. The
  // table + planning logic load on demand (dynamic import) so they stay
  // out of the main/Admin chunks until the button is used. Preview
  // first; writes only after confirmation, through updateSchool.
  const handleOpenAddressFill = async () => {
    if (role !== 'admin' || !sessionResolved || isApplyingAddress) return;
    try {
      const [{ ADDRESS_MATCH_ROWS }, { decodeAddressMatchRows, planAddressUpdate }] =
        await Promise.all([
          import('../data/addressMatchTable'),
          import('../lib/addressUpdate'),
        ]);
      setAddressPreview(planAddressUpdate(decodeAddressMatchRows(ADDRESS_MATCH_ROWS), schools));
    } catch (err) {
      toast.error('လိပ်စာစာရင်း ဖတ်ရာတွင် အမှားဖြစ်ပွားပါသည်');
    }
  };

  const handleConfirmAddressFill = async () => {
    if (!addressPreview || isApplyingAddress || role !== 'admin') return;
    const plan = addressPreview;
    setIsApplyingAddress(true);
    const { buildAddressPayload } = await import('../lib/addressUpdate');
    let filledSchools = 0;
    let filledFields = 0;
    const failedNames: string[] = [];
    for (const item of plan.willFill) {
      try {
        await updateSchool(item.schoolId, buildAddressPayload(item) as Partial<School>);
        filledSchools++;
        filledFields += item.fills.length;
      } catch (err) {
        failedNames.push(item.schoolName);
      }
    }
    if (filledSchools > 0) {
      await recordAuditLog({
        action: 'update',
        entityType: 'school',
        details: `နိုင်ငံတစ်ဝန်း စာရင်းမှ လိပ်စာဖြည့်ခြင်း — ကျောင်း (${filledSchools}) ကျောင်း၊ အချက် (${filledFields}) ခု၊ ကျော်ထား (${plan.skipIdentical.length + plan.notFound.length})၊ ကွဲလွဲမှု (${plan.conflictOnly.length})၊ ကိုယ်တိုင်စစ်ဆေးရန် (${plan.manual.length})${failedNames.length > 0 ? ` — မအောင်မြင်သော ကျောင်း: ${failedNames.join(', ')}` : ''}`,
      });
    }
    setIsApplyingAddress(false);
    setAddressPreview(null);
    fetchSchools();
    if (failedNames.length > 0) {
      toast.error(`လိပ်စာဖြည့်ခြင်း — (${filledSchools}) ကျောင်း အောင်မြင်ပြီး၊ (${failedNames.length}) ကျောင်း မအောင်မြင်ပါ: ${failedNames.slice(0, 5).join(', ')}${failedNames.length > 5 ? '…' : ''} — ပြန်နှိပ်ပြီး ထပ်စမ်းနိုင်ပါသည်`);
    } else {
      toast.success(`လိပ်စာဖြည့်ပြီးပါပြီ — ကျောင်း (${filledSchools}) ကျောင်း၊ အချက် (${filledFields}) ခု (ကျော်ထား ${plan.skipIdentical.length + plan.notFound.length}၊ ကွဲလွဲမှု ${plan.conflictOnly.length}၊ ကိုယ်တိုင်စစ်ဆေးရန် ${plan.manual.length})`);
    }
  };

  const navItems: AdminNavItem[] = [
    { id: 'dashboard', label: 'ဒက်ရှ်ဘုတ်', icon: LayoutDashboard, show: true },
    { id: 'schools', label: 'ကျောင်းများ', icon: SchoolIcon, show: canAccess.schools },
    { id: 'announcements', label: 'ကြေညာချက်များ', icon: FileText, show: canAccess.announcements },
    { id: 'associations', label: 'အသင်းအဖွဲ့များ', icon: Building2, show: canAccess.associations },
    { id: 'levels', label: 'ကျောင်းအဆင့်များ', icon: Layers, show: canAccess.levels },
    { id: 'tickers', label: 'စာတန်းပြေး', icon: Megaphone, show: canAccess.tickers },
    { id: 'events', label: 'ပွဲစဉ်များ', icon: Calendar, show: canAccess.events },
    { id: 'sports', label: 'အားကစားပြိုင်ပွဲ', icon: Trophy, show: canAccess.sports },
    { id: 'documents', label: 'စာရွက်စာတမ်းများ', icon: FolderOpen, show: canAccess.documents },
    { id: 'gallery', label: 'ဓာတ်ပုံများ', icon: Images, show: canAccess.gallery },
    { id: 'finance', label: 'ငွေစာရင်း', icon: Coins, show: canAccess.finance },
    { id: 'requests', label: 'တောင်းဆိုမှုများ', icon: Mail, show: true },
    { id: 'accounts', label: 'အကောင့် စီမံခန့်ခွဲမှု', icon: UserCog, show: canAccess.accounts },
    { id: 'audit_logs', label: 'မှတ်တမ်း', icon: History, show: canAccess.audit_logs },
    { id: 'backup', label: 'အရန်သိမ်း / Cloud', icon: HardDriveDownload, show: canAccess.backup },
    { id: 'data', label: 'ဒေတာ', icon: BarChart3, show: canAccess.data },
  ];

  return (
    <div className="flex flex-col lg:flex-row min-h-screen bg-slate-100/70">
      <AdminNavigation
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab as any)}
        role={role}
        email={adminSession.email || ''}
        onChangePassword={() => { setTargetChangePassEmail(adminSession.email || ''); setIsChangingPassModal(true); }}
        onLogout={handleLogout}
      />

      {/* Main Content Area — v24.11: NO overflow-y-auto here. It made the admin
          content scroll inside its own inner box, separately from the page,
          while the sticky Admin Console bar sits outside that box — so the
          banner/form titles slid up and were cut off at the bar's edge
          instead of the bar sticking. The whole page scrolls as one now. */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <main className="p-4 sm:p-6 lg:p-8 flex-1">
          {/* Big-screen layout: centre cap rises 1152 -> 1280 at xl so
              tables breathe. NO right rail here — this page already has
              its own docked 288px rail (lg:pl-72 above); phone/tablet
              widths are unchanged. */}
          <div className="max-w-6xl mx-auto space-y-6 xl:max-w-[1280px]">

            {/* v24.16 (C-1.5): a failed fetch shows this instead of an
                empty list that looks like "no data". */}
            {dataLoadError && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm font-bold text-rose-800">ဒေတာ ဆွဲယူ၍မရပါ — အင်တာနက် ချိတ်ဆက်မှု စစ်ပြီး ပြန်စမ်းပါ</p>
                <button onClick={handleRetryDataLoad} className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer shrink-0">
                  ပြန်စမ်းမည်
                </button>
              </div>
            )}

            {/* TAB 1: DASHBOARD */}
            {activeTab === 'dashboard' && (
              <AdminDashboardTab
                schools={schools}
                announcements={announcements}
                tickers={tickers}
                associations={associations}
                admins={admins}
                onAddSchool={() => { setEditingSchoolId(null); setIsSchoolFormOpen(true); }}
                onGoToTab={(tab) => setActiveTab(tab as any)}
              />
            )}

            {/* TAB 2: SCHOOLS */}
            {activeTab === 'schools' && (
              <div className="space-y-4">
              <AdminSchoolManager
                role={role}
                // v24.16 (C-9.2): ONLY ADMIN may delete schools — a
                // moderator deleting a school is an irreversible cascade.
                canDelete={role === 'admin'}
                schools={schools}
                schoolLevels={schoolLevels}
                onEdit={startEditSchool}
                onDelete={deleteSchool}
                onToggleFee={handleToggleSchoolFee}
                onUpdateStatus={handleUpdateSchoolStatus}
                onCreateAccount={(s) => setSchoolAccountModal(s)}
                onOpenExcel={() => { setEditingSchoolId(null); setIsSchoolFormOpen(true); }}
                onExportExcel={() => { exportSchoolsToExcel(schools).catch(() => toast.error('ဖိုင်ထုတ်ယူရာတွင် အမှားဖြစ်ပွားပါသည်။')); }}
                onCleanDuplicates={handleCleanDuplicateSchools}
                onExcelUpload={handleExcelUpload}
                onExcelMergeUpload={handleExcelMergeUpload}
                onAddressFill={role === 'admin' && sessionResolved ? handleOpenAddressFill : undefined}
                isFillingAddress={isApplyingAddress}
                isUploadingExcel={isUploadingExcel}
                isMergingExcel={isReadingMergeFile || isApplyingMerge}
                excelUploadState={excelUploadState}
              />
              </div>
            )}

            {/* TAB 3: ANNOUNCEMENTS */}
            {activeTab === 'announcements' && (
              <AdminAnnouncementsTab announcements={announcements} onRefresh={fetchAnnouncements} setActiveTab={setActiveTab} />
            )}

            {/* TAB 4: ASSOCIATIONS */}
            {activeTab === 'associations' && (
              <AdminAssociationsTab associations={associations} onRefresh={fetchAssociations} />
            )}

            {/* TAB 5: SCHOOL LEVELS */}
            {activeTab === 'levels' && (
              <AdminLevelsTab unifiedLevels={unifiedLevels} />
            )}

            {/* TAB 6: TICKERS */}
            {activeTab === 'tickers' && (
              <AdminTickersTab tickers={tickers} onRefresh={fetchTickers} />
            )}

            {/* v24.15 re-audit (P12): while the role is still resolving, a
                true admin on a deep link saw an empty content area — show a
                loading state instead of nothing. */}
            {['accounts', 'audit_logs', 'backup', 'data'].includes(activeTab) && !sessionResolved && (
              <div className="p-10 text-center text-slate-500 text-sm font-semibold">စစ်ဆေးနေပါသည်…</div>
            )}

            {/* TAB 7: ACCOUNTS — v24.15 (P12): admin-only tab content is
                not rendered at all until the role is known to be admin
                (this also covers the one-paint exposure without touching
                the tab component's internals). */}
            {activeTab === 'accounts' && sessionResolved && role === 'admin' && (
              <AdminAccountsTab
                admins={admins}
                schools={schools}
                isAdmin={role === 'admin'}
                onRefreshAdmins={fetchAdmins}
                onCreateSchoolAccount={(s) => setSchoolAccountModal(s)}
                onUnlinkSchoolAccount={handleUnlinkSchoolAccount}
              />
            )}

            {/* TAB 8: AUDIT LOGS — v24.15 (P12): see accounts tab. */}
            {activeTab === 'audit_logs' && sessionResolved && role === 'admin' && (
              <AdminAuditLogsTab />
            )}

            {/* TAB 9: BACKUP & CLOUD — v24.15 (P12): see accounts tab. */}
            {activeTab === 'backup' && sessionResolved && role === 'admin' && (
              <AdminBackupTab
                schools={schools}
                announcements={announcements}
                associations={associations}
                tickers={tickers}
                schoolLevels={schoolLevels}
                onRestoreDone={() => { fetchSchools(); fetchAnnouncements(); fetchAssociations(); }}
              />
            )}

            {/* TAB 10: DATA (v24.17) — admin-only, same pattern as
                audit_logs: content is not rendered at all until the role
                is known to be admin. Visitor stats + unified accounts
                (props only, no new reads) + Offline Cache panel. */}
            {activeTab === 'data' && sessionResolved && role === 'admin' && (
              <AdminDataTab admins={admins} schools={schools} />
            )}

            {/* OTHER MODULAR TABS */}
            {activeTab === 'events' && <AdminEventManager />}
            {activeTab === 'sports' && <AdminSportsManager schools={schools} />}
            {activeTab === 'documents' && <AdminDocumentManager />}
            {activeTab === 'gallery' && <AdminGalleryManager />}
            {activeTab === 'finance' && <AdminFinanceManager schools={schools} onSchoolsChange={fetchSchools} />}
            {activeTab === 'requests' && <AdminRequestsManager />}
          </div>
        </main>
      </div>

      {/* Modal: Excel merge-update preview (v24.25) */}
      {mergePreview && (
        <ExcelMergePreview
          fileName={mergePreview.fileName}
          plan={mergePreview.plan}
          applying={isApplyingMerge}
          onCancel={() => { if (!isApplyingMerge) setMergePreview(null); }}
          onConfirm={handleConfirmExcelMerge}
        />
      )}

      {/* Modal: address fill preview (v24.26, Admin only) */}
      {addressPreview && role === 'admin' && (
        <AddressUpdatePreview
          plan={addressPreview}
          applying={isApplyingAddress}
          onCancel={() => { if (!isApplyingAddress) setAddressPreview(null); }}
          onConfirm={handleConfirmAddressFill}
        />
      )}

      {/* Modal: Create School Account */}
      {schoolAccountModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-extrabold text-lg text-slate-900 mb-1">ကျောင်း အကောင့်ဖွင့်ရန်</h3>
            <p className="text-xs font-bold text-sky-700 mb-4">{schoolAccountModal.name}</p>
            <form onSubmit={handleCreateSchoolAccount} className="space-y-3">
              <input type="email" required value={schoolAccEmail} onChange={e => setSchoolAccEmail(e.target.value)} placeholder="ကျောင်း Email ထည့်ပါ" className="w-full p-2.5 border border-slate-200 rounded-xl text-sm outline-none" />
              {/* v24.13 (A8): the password was type="text" (plaintext on
                  screen); now type="password" with a show/hide toggle
                  like Login. */}
              <div className="relative">
                <input type={showSchoolAccPassword ? 'text' : 'password'} required value={schoolAccPassword} onChange={e => setSchoolAccPassword(e.target.value)} placeholder="Password (အနည်းဆုံး ၆ လုံး)" className="w-full p-2.5 pr-10 border border-slate-200 rounded-xl text-sm outline-none" />
                <button type="button" onClick={() => setShowSchoolAccPassword(v => !v)} aria-label={showSchoolAccPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer">
                  {showSchoolAccPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setSchoolAccountModal(null)} className="flex-1 bg-slate-100 py-2.5 rounded-xl text-sm font-bold cursor-pointer">မလုပ်တော့ပါ</button>
                <button type="submit" disabled={isCreatingSchoolAcc} className="flex-1 bg-sky-900 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer">
                  {isCreatingSchoolAcc ? 'ဖွင့်နေသည်...' : 'အကောင့်ဖွင့်မည်'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change Admin Password */}
      {isChangingPassModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-xl space-y-4">
            <h3 className="font-extrabold text-lg text-slate-900">စကားဝှက် ပြောင်းလဲရန်</h3>
            <form onSubmit={handleSaveNewPassword} className="space-y-3">
              <input type="password" required value={newAdminPasswordInput} onChange={e => setNewAdminPasswordInput(e.target.value)} placeholder="စကားဝှက်အသစ် (အနည်းဆုံး ၆ လုံး)" className="w-full p-2.5 border border-slate-200 rounded-xl text-sm outline-none" />
              <div className="flex gap-2">
                <button type="button" onClick={() => setIsChangingPassModal(false)} className="flex-1 bg-slate-100 py-2.5 rounded-xl text-sm font-bold cursor-pointer">မလုပ်တော့ပါ</button>
                <button type="submit" disabled={savingNewPassword} className="flex-1 bg-sky-900 text-white py-2.5 rounded-xl text-sm font-bold cursor-pointer">သိမ်းဆည်းမည်</button>
              </div>
            </form>
            <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
              <span className="text-xs text-slate-500">Email ဖြင့် Reset လုပ်လိုပါသလား?</span>
              <button type="button" onClick={handleSendResetEmailFromModal} disabled={isSendingResetEmail} className="text-xs font-bold text-sky-700 hover:underline cursor-pointer">
                Reset Link ပို့မည်
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: School Form */}
      {isSchoolFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-5xl my-auto">
            <div className="flex justify-end mb-2">
              <button onClick={() => setIsSchoolFormOpen(false)} className="bg-white px-4 py-2 rounded-xl font-bold shadow-md flex items-center gap-1.5 text-sm cursor-pointer">
                <XCircle className="w-5 h-5 text-rose-500" /> ပိတ်မည်
              </button>
            </div>
            <SchoolForm
              initialData={editingSchoolId ? schools.find(s => s.id === editingSchoolId) : undefined}
              isEditing={!!editingSchoolId}
              onCancel={() => setIsSchoolFormOpen(false)}
              onSubmit={async (data) => { await onSchoolSubmit(data); setIsSchoolFormOpen(false); }}
              schoolLevels={schoolLevels}
              setActiveTab={setActiveTab}
            />
          </div>
        </div>
      )}
    </div>
  );
}
