import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { toast } from 'sonner';
import { Lock, Mail, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { CherryDivider } from '../components/Cherry';

export default function SchoolLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // v24.16 (D-S5): show/hide the password.
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const navigate = useNavigate();
  // v24.15 (V7): a signed-in user is redirected to the portal ONLY when a
  // school doc with this authUid exists (one query). Before, EVERY signed-in
  // user — including admins — was bounced to the portal, where an admin
  // landed on the "no school" screen and a school user could never reach
  // the form to switch accounts. While the check runs, show a brief
  // loading state instead of flashing the form.
  const [signedInUser, authLoading] = useAuthState(auth);
  const [schoolCheckDone, setSchoolCheckDone] = useState(false);
  useEffect(() => {
    if (authLoading) return;
    if (!signedInUser) { setSchoolCheckDone(true); return; }
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'schools'), where('authUid', '==', signedInUser.uid)));
        if (!cancelled && !snap.empty) {
          navigate('/school-portal', { replace: true });
          return;
        }
        // v24.16 (D-S10a): a signed-in legacy email-only school (no
        // authUid yet) is also redirected — the portal adopts the account
        // on arrival, so the school does not see the login form again.
        if (!cancelled && signedInUser.email) {
          const emailSnap = await getDocs(query(collection(db, 'schools'), where('accountEmail', '==', signedInUser.email)));
          if (!cancelled && !emailSnap.empty) {
            navigate('/school-portal', { replace: true });
            return;
          }
        }
      } catch {
        // Read failure — show the form so the user can sign in again
        // instead of trapping them on a loading screen.
      }
      if (!cancelled) setSchoolCheckDone(true);
    })();
    return () => { cancelled = true; };
  }, [signedInUser, authLoading, navigate]);

  // v24.13 S4: forgot-password — reset link by email (admins already had
  // this; school accounts had no reset path at all).
  const handleForgotPassword = async () => {
    if (!email.trim()) { toast.error('စကားဝှက် ပြန်လည်သတ်မှတ်ရန် အီးမေးလ် ဖြည့်ပါ'); return; }
    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success(`စကားဝှက် ပြန်လည်သတ်မှတ်ရန် လင့်ခ်ကို ${email.trim()} သို့ ပို့ပြီးပါပြီ`);
    } catch {
      toast.error('စကားဝှက် ပြန်လည်သတ်မှတ်ရန် အီးမေးလ် ပို့၍ မရပါ — အီးမေးလ် မှန်ကန်မှု စစ်ဆေးပါ');
    } finally {
      setSendingReset(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // 1. Authenticate
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      const user = userCred.user;

      // 2. Verify this user is linked to a school
      const q = query(collection(db, 'schools'), where('authUid', '==', user.uid));
      const snap = await getDocs(q);

      if (snap.empty) {
        // Check by email just in case
        const q2 = query(collection(db, 'schools'), where('accountEmail', '==', user.email));
        const snap2 = await getDocs(q2);
        if (snap2.empty) {
          toast.error('ဤအကောင့်သည် ကျောင်းအကောင့်အဖြစ် သတ်မှတ်ထားခြင်း မရှိပါ');
          await auth.signOut();
          // v24.16 (D-S10b): clear the fields when signing out after a
          // failed / not-a-school login, so the next person does not see
          // the previous email.
          setEmail('');
          setPassword('');
          return;
        }
      }

      toast.success('အကောင့်ဝင်ရောက်မှု အောင်မြင်ပါသည်');
      navigate('/school-portal');
    } catch (err: any) {
      // v24.16 (D-S5): distinguish by Firebase error code — a network
      // failure, a disabled account or too many attempts are not a wrong
      // password, and saying so sends the school resetting a good password.
      const code = String(err?.code || '');
      if (code === 'auth/network-request-failed' || code === 'network-request-failed') {
        toast.error('အင်တာနက် ချိတ်ဆက်မှု စစ်ဆေးပါ');
      } else if (code === 'auth/too-many-requests' || code === 'too-many-requests') {
        toast.error('ခဏစောင့်ပြီး ပြန်ကြိုးစားပါ');
      } else if (code === 'auth/user-disabled' || code === 'user-disabled') {
        toast.error('ဤအကောင့်ကို ပိတ်ထားပါသည် — Admin ကို ဆက်သွယ်ပါ');
      } else if (code === 'auth/invalid-credential' || code === 'invalid-credential' || code === 'auth/wrong-password' || code === 'wrong-password' || code === 'auth/user-not-found' || code === 'user-not-found') {
        toast.error('အီးမေးလ် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်');
      } else {
        toast.error('အကောင့်ဝင်ရောက်၍ မရပါ — ပြန်ကြိုးစားပါ');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    // v24.15 (V7): while the signed-in school check runs, wait — do not
    // flash the login form to a user who is about to be redirected.
    !schoolCheckDone ? (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <p className="text-sm text-slate-500">ခဏစောင့်ပါ...</p>
      </div>
    ) : (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
        <div className="text-center space-y-2">
          {/* v24.34: the full logo, text and all, in place of the
              generic school icon. */}
          <img
            src="/logo.svg"
            alt="ရှမ်းပြည်နယ် (တောင်ပိုင်း) အမျိုးသားသင်ရိုးသင် ကိုယ်ပိုင်ကျောင်းများအသင်း"
            width={720}
            height={585}
            decoding="async"
            className="w-52 h-auto mx-auto mb-1"
          />
          <CherryDivider className="max-w-[220px] mx-auto mb-2" />
          <h1 className="text-2xl font-black text-slate-900">ကျောင်း အကောင့်ဝင်ရန်</h1>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">အီးမေးလ်</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-10 pr-3 py-2.5 border rounded-xl text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">စကားဝှက်</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type={showPassword ? 'text' : 'password'} required value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-10 pr-10 py-2.5 border rounded-xl text-sm" />
              {/* v24.16 (D-S5): show/hide the password. */}
              <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'စကားဝှက် ဖျောက်ရန်' : 'စကားဝှက် ပြရန်'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={isSubmitting} className="w-full bg-sky-900 text-white py-3 rounded-xl font-bold hover:bg-sky-800 transition">
            {isSubmitting ? 'စစ်ဆေးနေပါသည်...' : 'ဝင်ရောက်မည်'}
          </button>
          <button type="button" onClick={handleForgotPassword} disabled={sendingReset} className="w-full text-center text-sm font-bold text-sky-700 hover:text-sky-900 disabled:opacity-50">
            {sendingReset ? 'ပို့နေပါသည်...' : 'စကားဝှက် မေ့နေပါသလား?'}
          </button>
        </form>

        <div className="text-center">
          <Link to="/" className="text-xs text-slate-500 hover:text-sky-700 flex items-center justify-center gap-1">
            <ArrowLeft className="w-3 h-3" /> ပင်မစာမျက်နှာသို့
          </Link>
        </div>
      </div>
    </div>
    )
  );
}
