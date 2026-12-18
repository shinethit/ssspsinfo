import { useState, useEffect, useRef, useMemo, useCallback, memo, useDeferredValue } from 'react';
import { collection, addDoc, query, onSnapshot, orderBy, limit, where, serverTimestamp, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { MessageSquare, Send, UserCircle, ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useInAppBack } from '../hooks/useInAppBack';
import { formatMyanmarDateTime } from '../lib/myanmarDate';
import { toMyanmarDigits } from '../lib/myanmarDigits';
import { getAdminSession } from '../lib/adminAuth';
import { normalizeRole } from '../lib/roles';
import { confirmDialog } from '../components/ConfirmModal';
import { toast } from 'sonner';
import { RightRail, RailCard } from '../components/RightRail';
import UniversalSearchInput from '../components/ui/UniversalSearchInput';
import { matchesUniversalQuery } from '../lib/universalSearch';

// v24.16 (E-C1): a few fixed rooms instead of one shared room. Messages are
// still fetched from the single 'messages' collection and filtered
// CLIENT-SIDE (no query/rules change); messages without a room field count
// as 'အထွေထွေ' so old messages keep showing.
const CHAT_ROOMS = ['အထွေထွေ', 'အားကစား', 'ကြေညာချက်'] as const;
const DEFAULT_ROOM = 'အထွေထွေ';
const MAX_MESSAGE_LENGTH = 2000;
const PAGE_SIZE = 100;

// v24.19 (PERF): one memoized bubble per message. The parent pre-formats
// the timestamp and normalizes the role ONCE per message (see
// displayMessages), so a re-render from any other cause — a new message
// arriving, another message's edit box changing — skips every bubble
// whose props did not change. All handlers are stable useCallbacks in the
// parent, and the edited text is passed back as an argument on save, so
// editing one message does not change the other bubbles' props. DOM,
// classes, text and aria-labels are copied verbatim from the old inline
// map body; only the per-render timestamp IIFE moved into the parent memo.
const ChatMessageBubble = memo(function ChatMessageBubble({
  msg,
  isMine,
  role,
  timeLabel,
  editing,
  editText,
  onEditTextChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onDeleteMessage,
}: {
  msg: any;
  isMine: boolean;
  role: string | null;
  timeLabel: string;
  editing: boolean;
  editText: string;
  onEditTextChange: (value: string) => void;
  onStartEdit: (msg: any) => void;
  onCancelEdit: () => void;
  onSaveEdit: (msg: any, next: string) => void;
  onDeleteMessage: (msg: any) => void;
}) {
  return (
    <div
      className={`flex flex-col w-full ${isMine ? 'items-end' : 'items-start'}`}
    >
      <span className="text-sm text-slate-500 px-1 mb-1 font-medium flex items-center">
        {msg.senderName || 'အသင်းဝင်'}
        {role === 'admin' && (
          <span className="ml-1.5 px-1.5 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">Admin</span>
        )}
        {role === 'moderator' && (
          <span className="ml-1.5 px-1.5 py-0.5 rounded text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200">Moderator</span>
        )}
      </span>
      {editing ? (
        <div className="w-full max-w-[85%] sm:max-w-[70%]">
          <textarea
            value={editText}
            rows={2}
            aria-label="မက်ဆေ့ခ်ျ ပြင်ရန်"
            onChange={(e) => onEditTextChange(e.target.value)}
            className="w-full bg-white p-2.5 rounded-xl border border-sky-400 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden resize-y"
          />
          <div className="flex gap-2 mt-1.5 justify-end">
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-3 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
            >
              မလုပ်တော့ပါ
            </button>
            <button
              type="button"
              onClick={() => onSaveEdit(msg, editText)}
              className="px-3 py-2.5 text-xs font-bold text-white bg-sky-900 hover:bg-sky-800 rounded-lg transition cursor-pointer"
            >
              သိမ်းမည်
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`max-w-[85%] sm:max-w-[70%] p-3 sm:p-3.5 rounded-2xl text-sm leading-relaxed break-words shadow-2xs ${
            isMine
              ? 'bg-sky-900 text-white rounded-tr-xs'
              : 'bg-slate-100 text-slate-800 rounded-tl-xs'
          }`}
        >
          {msg.text}
        </div>
      )}
      {isMine && !editing && (
        <div className="flex items-center gap-1 mt-1 px-1">
          <button
            type="button"
            onClick={() => onStartEdit(msg)}
            aria-label="မက်ဆေ့ခ်ျ ပြင်ရန်"
            className="inline-flex items-center gap-1 px-2 py-2.5 text-xs font-bold text-slate-500 hover:text-sky-800 rounded-lg transition cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" /> ပြင်ရန်
          </button>
          <button
            type="button"
            onClick={() => onDeleteMessage(msg)}
            aria-label="မက်ဆေ့ခ်ျ ဖျက်ရန်"
            className="inline-flex items-center gap-1 px-2 py-2.5 text-xs font-bold text-slate-500 hover:text-red-700 rounded-lg transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> ဖျက်ရန်
          </button>
        </div>
      )}
      {/* v24.15 (P29): resolved timestamps use the hardcoded Myanmar
          formatter (never toLocaleString('my-MM') — it fell back to
          English on the user's phone). A pending serverTimestamp shows
          "ပို့နေသည်…" instead of nothing, so pending vs failed is
          distinguishable. The label itself is precomputed once per
          message in the parent (displayMessages), never per render. */}
      <span className="text-xs text-slate-500 px-1 mt-1">
        {timeLabel}
      </span>
    </div>
  );
});

// v24.19 (PERF): the composer owns its own typing state. Keystrokes
// re-render ONLY this component — the parent (and its message bubbles)
// never re-render while typing. The send flow, auto-grow, Enter-to-send,
// 2000-character check and error toasts are copied verbatim from the old
// inline composer; only the text state and textarea ref moved here. The
// memoized wrapper plus the stable `user` / `room` props keep parent
// re-renders (new messages arriving) from re-rendering the composer.
const ChatComposer = memo(function ChatComposer({
  user,
  room,
}: {
  user: { uid: string; displayName?: string | null; email?: string | null } | null | undefined;
  room: string;
}) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // v24.16 (E-C5): the composer is an auto-growing textarea.
  const autoGrow = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  };

  const sendMessage = async () => {
    if (!user || !text.trim()) return;
    // v24.16 (E-C3): the 2000-character message is shown only when the
    // message really is too long — other failures get the network message.
    if (text.trim().length > MAX_MESSAGE_LENGTH) {
      toast.error('မက်ဆေ့ခ်ျ ပို့၍ မရပါ — စာလုံး ၂၀၀၀ ထက် မကျော်စေဘဲ ပြန်စမ်းပါ');
      return;
    }
    try {
      // v24.16 (E-C6): store the sender's admin role (if any) so Admin /
      // Moderator messages can carry a badge. School (non-admin) accounts
      // store no role and show no badge. Old messages without a stored role
      // simply show no badge. v24.16 follow-up (R-MEDIUM): the role comes
      // from the admins-doc session here, but the firestore.rules now
      // VALIDATE it against the writer's real role — a spoofed senderRole
      // written via a direct API call is rejected by the rules.
      const session = getAdminSession();
      await addDoc(collection(db, 'messages'), {
        text: text.trim(),
        senderUid: user.uid,
        senderName: user.displayName || user.email?.split('@')[0] || 'အသင်းဝင်',
        room,
        ...(session.isLoggedIn ? { senderRole: session.role } : {}),
        createdAt: serverTimestamp(),
      });
      setText('');
      if (textareaRef.current) textareaRef.current.style.height = 'auto';
    } catch (err) {
      console.error(err);
      // v24.16 follow-up round 2 (R-MEDIUM): a permission-denied send is
      // NOT a network error — it means this account no longer has
      // permission to send (e.g. demoted / role removed, so the rules
      // reject the write). Say so honestly instead of blaming the
      // internet; every other failure keeps the generic network message.
      if ((err as any)?.code === 'permission-denied') {
        toast.error('မက်ဆေ့ခ်ျ ပို့၍ မရပါ — ဤအကောင့်တွင် မက်ဆေ့ခ်ျ ပို့ခွင့် မရှိတော့ပါ။ ပြန်လည် အကောင့်ဝင်ကြည့်ပါ။');
      } else {
        toast.error('မက်ဆေ့ခ်ျ ပို့၍ မရပါ — အင်တာနက် စစ်ပြီး ပြန်စမ်းပါ');
      }
    }
  };

  return (
    <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200">
      {!user ? (
        <div className="text-center py-2 text-xs sm:text-sm text-slate-600 space-y-1">
          <p>
            မက်ဆေ့ခ်ျ ပေးပို့ရန် ကျေးဇူးပြု၍{' '}
            <Link to="/school-login" className="text-sky-800 font-bold underline">
              အကောင့်ဝင်ပါ
            </Link>
          </p>
          <p className="text-xs text-slate-500">
            အကောင့်ကို Admin ထံမှ ရယူရပါသည် — အသေးစိတ်ကို{' '}
            <Link to="/help" className="text-sky-800 font-bold underline">
              အကူအညီ
            </Link>{' '}
            တွင် ကြည့်ပါ။
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void sendMessage(); }} className="w-full">
          <label htmlFor="chat-message" className="sr-only">မက်ဆေ့ခ်ျ ရိုက်ထည့်ပါ</label>
          <div className="flex items-end gap-2 w-full">
            <textarea
              id="chat-message"
              ref={textareaRef}
              value={text}
              rows={1}
              aria-label="မက်ဆေ့ခ်ျ ရိုက်ထည့်ပါ"
              onChange={(e) => { setText(e.target.value); autoGrow(); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="မက်ဆေ့ခ်ျ ရိုက်ထည့်ပါ... (အများဆုံး စာလုံး ၂၀၀၀)"
              className="flex-1 min-w-0 bg-white p-2.5 sm:p-3 rounded-xl border border-slate-300 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-100 outline-hidden resize-none overflow-y-auto"
              style={{ maxHeight: 160 }}
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="bg-sky-900 text-white px-4 py-3 rounded-xl text-sm font-semibold hover:bg-sky-800 transition flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">ပို့မည်</span>
            </button>
          </div>
          <div className="flex justify-end mt-1.5">
            <span className={`text-xs font-semibold ${text.length > MAX_MESSAGE_LENGTH ? 'text-red-600' : 'text-slate-500'}`}>
              {toMyanmarDigits(String(text.length))} / {toMyanmarDigits(String(MAX_MESSAGE_LENGTH))}
            </span>
          </div>
        </form>
      )}
    </div>
  );
});

export default function Chat() {
  const goBack = useInAppBack();
  const [messages, setMessages] = useState<any[]>([]);
  // v24.19 (PERF): the composer text state lives in ChatComposer now —
  // typing no longer re-renders this component or the message bubbles.
  const [loadError, setLoadError] = useState(false);
  // v24.15 (P29): true until the first snapshot arrives — the empty state
  // must not flash "မက်ဆေ့ခ်ျ မရှိသေးပါ" on a slow load.
  const [chatLoading, setChatLoading] = useState(true);
  const [user] = useAuthState(auth);
  const [room, setRoom] = useState<string>(DEFAULT_ROOM);
  // v24.16 (E-C4): how many of the newest messages to fetch; the
  // "အဟောင်းများ ဖွင့်ရန်" button grows this by one page.
  const [pageLimit, setPageLimit] = useState(PAGE_SIZE);
  // v24.16 (E-C7): the message currently being edited by its owner.
  // v24.38: search the messages already loaded in this room (text,
  // sender, room). Older messages arrive with “အဟောင်းများ ဖွင့်ရန်”.
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesBoxRef = useRef<HTMLDivElement>(null);
  // v24.13 P7: only auto-scroll when the reader is already near the bottom —
  // the old unconditional scroll yanked the reader down on every new message.
  const nearBottomRef = useRef(true);
  const handleMessagesScroll = () => {
    const el = messagesBoxRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  useEffect(() => {
    // v24.16 follow-up: paginate PER ROOM. The old query fetched the
    // newest pageLimit messages across ALL rooms and filtered client-side,
    // so a quiet room showed few messages and "load more" counted other
    // rooms' rows. Non-default rooms query room == selected room.
    // The DEFAULT room keeps the global query: Firestore cannot query for
    // a MISSING field, so a room-scoped query would hide pre-v24.16
    // messages (written before rooms existed, with no room field) that
    // belong to the default room.
    // NOTE: the room-scoped query needs a composite index (room ASC,
    // createdAt DESC) — it does not exist yet (no firestore.indexes.json
    // in this repo). Until it is created in Firebase Console, the
    // non-default rooms fail with failed-precondition and show the load
    // error; the console error links straight to creating the index.
    const q = room === DEFAULT_ROOM
      ? query(collection(db, 'messages'), orderBy('createdAt', 'desc'), limit(pageLimit))
      : query(collection(db, 'messages'), where('room', '==', room), orderBy('createdAt', 'desc'), limit(pageLimit));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // v24.15 (P6): sort client-side so a just-sent message (createdAt is
      // null until the server stamps it) sorts LAST, never at the top.
      // (orderBy desc + reverse used to put the null first after reversing.)
      list.sort((a: any, b: any) => {
        const ta = a.createdAt?.toMillis?.();
        const tb = b.createdAt?.toMillis?.();
        if (ta == null && tb == null) return 0;
        if (ta == null) return 1;
        if (tb == null) return -1;
        return ta - tb;
      });
      setMessages(list);
      setChatLoading(false);
    }, (err) => {
      // v24.16 (E-C2): reads are public now (allow read: if true), so a
      // failure here is a real network error — not a guest being denied.
      console.error('Chat listener error:', err);
      setLoadError(true);
      setChatLoading(false);
    });
    return unsubscribe;
  }, [pageLimit, room]);

  useEffect(() => {
    if (nearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, room]);

  // v24.16 (E-C1): client-side room filter; room-less (legacy) messages
  // belong to the default room.
  // v24.19 (PERF): filter + per-message timestamp formatting + role
  // normalization, computed ONCE per messages/room change and memoized —
  // the old code re-formatted every timestamp on EVERY render (including
  // every composer keystroke). The bubbles receive these precomputed
  // values, so unrelated re-renders skip them via React.memo. The
  // timestamp logic is verbatim from the old per-message IIFE (v24.15
  // P29): a missing/invalid stamp shows "ပို့နေသည်…", a resolved one
  // shows the hardcoded Myanmar formatter plus the edited suffix.
  const userUid = user?.uid;
  const displayMessages = useMemo(() => {
    const filtered = messages
      .filter(m => (m.room || DEFAULT_ROOM) === room)
      .filter(m => matchesUniversalQuery([m.text, m.senderName, m.room || DEFAULT_ROOM], deferredSearchQuery));
    return filtered.map(msg => {
      const ts = msg.createdAt?.toDate?.();
      const timeLabel = !ts || isNaN(ts.getTime())
        ? 'ပို့နေသည်…'
        : `${formatMyanmarDateTime(ts)}${msg.editedAt ? ' · ပြင်ဆင်ပြီး' : ''}`;
      return {
        msg,
        isMine: msg.senderUid === userUid,
        role: normalizeRole(msg.senderRole),
        timeLabel,
      };
    });
  }, [messages, room, userUid, deferredSearchQuery]);
  const hasMore = messages.length >= pageLimit;

  // v24.19 (PERF): send flow lives in ChatComposer now (see above).
  // Edit/delete handlers are stable useCallbacks so the memoized
  // bubbles' props do not change identity on unrelated re-renders.
  // saveEdit takes the edited text as an argument, so its identity does
  // not depend on the edit-box keystrokes either.
  const startEdit = useCallback((msg: any) => {
    setEditingId(msg.id);
    setEditText(msg.text || '');
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setEditText('');
  }, []);

  const handleEditTextChange = useCallback((value: string) => {
    setEditText(value);
  }, []);

  const saveEdit = useCallback(async (msg: any, nextText: string) => {
    if (!user || msg.senderUid !== user.uid) return;
    const next = nextText.trim();
    if (!next) {
      toast.error('မက်ဆေ့ခ်ျ အလွတ် မဖြစ်ရပါ');
      return;
    }
    if (next.length > MAX_MESSAGE_LENGTH) {
      toast.error('စာလုံး ၂၀၀၀ ထက် မကျော်စေဘဲ ပြန်စမ်းပါ');
      return;
    }
    try {
      await updateDoc(doc(db, 'messages', msg.id), { text: next, editedAt: serverTimestamp() });
      setEditingId(null);
      setEditText('');
    } catch (err) {
      console.error(err);
      // v24.16 follow-up round 2: same honest mapping as the send path —
      // a permission-denied edit (e.g. demoted owner) is not a network
      // error. Every other failure keeps the generic message.
      if ((err as any)?.code === 'permission-denied') {
        toast.error('မက်ဆေ့ခ်ျ ပြင်၍ မရပါ — ဤအကောင့်တွင် မက်ဆေ့ခ်ျ ပြင်ခွင့် မရှိတော့ပါ။ ပြန်လည် အကောင့်ဝင်ကြည့်ပါ။');
      } else {
        toast.error('မက်ဆေ့ခ်ျ ပြင်၍ မရပါ — အင်တာနက် စစ်ပြီး ပြန်စမ်းပါ');
      }
    }
  }, [user]);

  const deleteMessage = useCallback(async (msg: any) => {
    if (!user || msg.senderUid !== user.uid) return;
    if (!(await confirmDialog('ဤမက်ဆေ့ခ်ျကို ဖျက်ရန် သေချာပါသလား?'))) return;
    try {
      await deleteDoc(doc(db, 'messages', msg.id));
    } catch (err) {
      console.error(err);
      toast.error('မက်ဆေ့ခ်ျ ဖျက်၍ မရပါ — အင်တာနက် စစ်ပြီး ပြန်စမ်းပါ');
    }
  }, [user]);

  return (
    // Big-screen layout: xl FLUID centre + 320/360 right rail (v24.38) holding
    // the room list; below xl exactly the old single column (centre
    // wrapper carries the space-y-4 the root used to; root
    // space-y would add a margin under the centre).
    <div className="max-w-4xl mx-auto w-full xl:max-w-none xl:grid xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-6">
      <div className="space-y-4 min-w-0">
      {/* Top Action Bar with Back Button */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1.5 px-3 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-sky-950 font-bold text-xs sm:text-sm transition cursor-pointer shadow-2xs"
          title="နောက်သို့"
        >
          <ArrowLeft className="w-4 h-4 text-sky-800" />
          <span>နောက်သို့</span>
        </button>

        <Link
          to="/"
          className="text-xs font-semibold text-slate-600 hover:text-sky-800 px-2.5 py-2.5 rounded-lg hover:bg-slate-100 transition"
        >
          ပင်မစာမျက်နှာ ➔
        </Link>
      </div>

      <div className="border-b border-slate-200 pb-3">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-sky-950 flex items-center gap-2.5">
          <MessageSquare className="w-7 h-7 sm:w-8 sm:h-8 text-sky-600 shrink-0" />
          <span>အသင်းဝင် ဆွေးနွေးခန်း</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          အသင်းဝင် ကိုယ်ပိုင်ကျောင်းများအကြား သတင်းစကားများ ဖလှယ်နိုင်သော အချိန်နှင့်တစ်ပြေးညီ စကားပြောခန်း
        </p>
      </div>

      {/* Room switcher — big-screen layout: at xl the room list moves
          to the right rail (same room state), so the centre tabs hide. */}
      <div className="flex gap-2 overflow-x-auto xl:hidden" role="tablist" aria-label="ဆွေးနွေးခန်း">
        {CHAT_ROOMS.map(r => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={room === r}
            onClick={() => { setRoom(r); setPageLimit(PAGE_SIZE); }}
            className={`px-4 py-2.5 text-sm font-bold rounded-xl border whitespace-nowrap transition shrink-0 cursor-pointer ${room === r ? 'bg-sky-900 text-white border-sky-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}`}
          >
            {r}
          </button>
        ))}
      </div>

      <UniversalSearchInput value={searchQuery} onChange={setSearchQuery} label="မက်ဆေ့ခ်ျ ရှာဖွေရန်" placeholder="စာသား သို့မဟုတ် ပို့သူအမည်ဖြင့် ဤခန်းထဲ ရှာဖွေပါ..." />

      {/* Big-screen layout: at xl the pane fills the viewport height
          below header/ticker/heading instead of the 65vh/700px cap;
          phone/tablet keep h-[65vh] exactly. Input stays pinned by the
          flex column (message log flex-1 scrolls). */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col h-[65vh] min-h-[420px] max-h-[700px] overflow-hidden w-full xl:h-[calc(100vh-220px)] xl:max-h-none">
        {/* Message Log */}
        <div ref={messagesBoxRef} onScroll={handleMessagesScroll} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 w-full">
          {chatLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300 animate-pulse" />
              <p className="font-semibold text-sm">မက်ဆေ့ခ်ျများ ဖတ်နေသည်…</p>
            </div>
          ) : loadError ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300" />
              <p className="font-semibold text-sm">မက်ဆေ့ခ်ျများ ဖတ်မရပါ</p>
              <p className="text-xs">အင်တာနက် စစ်ပြီး စာမျက်နှာကို ပြန်ဖွင့်ပါ။</p>
            </div>
          ) : displayMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300" />
              <p className="font-semibold text-sm">{deferredSearchQuery.trim() ? 'ရှာဖွေမှုနှင့် ကိုက်ညီသော မက်ဆေ့ခ်ျ မတွေ့ပါ' : messages.length === 0 ? 'မက်ဆေ့ခ်ျ မရှိသေးပါ' : 'ဤခန်းတွင် မက်ဆေ့ခ်ျ မရှိသေးပါ'}</p>
              <p className="text-xs">{deferredSearchQuery.trim() ? 'အဟောင်းများ ဖွင့်ပြီးမှ ထပ်ရှာကြည့်ပါ။' : 'ပထမဆုံး မက်ဆေ့ခ်ျကို စတင်ပေးပို့လိုက်ပါ။'}</p>
            </div>
          ) : (
            <>
              {hasMore && (
                <div className="flex justify-center pb-1">
                  <button
                    type="button"
                    onClick={() => setPageLimit(l => l + PAGE_SIZE)}
                    className="px-4 py-2.5 text-sm font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded-xl hover:bg-sky-100 transition cursor-pointer"
                  >
                    အဟောင်းများ ဖွင့်ရန်
                  </button>
                </div>
              )}
              {displayMessages.map(({ msg, isMine, role, timeLabel }) => (
                <ChatMessageBubble
                  key={msg.id}
                  msg={msg}
                  isMine={isMine}
                  role={role}
                  timeLabel={timeLabel}
                  editing={editingId === msg.id}
                  editText={editingId === msg.id ? editText : ''}
                  onEditTextChange={handleEditTextChange}
                  onStartEdit={startEdit}
                  onCancelEdit={cancelEdit}
                  onSaveEdit={saveEdit}
                  onDeleteMessage={deleteMessage}
                />
              ))}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar — v24.19: extracted ChatComposer owns the typing
            state, so keystrokes no longer re-render the message list. */}
        <ChatComposer user={user} room={room} />
      </div>
      </div>

      {/* Big-screen layout: xl right rail — room list (ONE room state
          shared with the centre tabs) + plain-Burmese rules card. */}
      <RightRail label="ဘေးဘား">
        <RailCard title="ဆွေးနွေးခန်းများ">
          <ul className="space-y-1">
            {CHAT_ROOMS.map((r) => (
              <li key={r}>
                <button
                  type="button"
                  aria-pressed={room === r}
                  onClick={() => { setRoom(r); setPageLimit(PAGE_SIZE); }}
                  className={`w-full text-left px-2.5 py-2.5 rounded-lg text-sm font-bold transition cursor-pointer ${
                    room === r
                      ? 'bg-sky-900 text-white'
                      : 'text-slate-700 hover:bg-sky-50 hover:text-sky-950'
                  }`}
                >
                  {r}
                </button>
              </li>
            ))}
          </ul>
        </RailCard>
        <RailCard title="စည်းကမ်းများ">
          <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
            <li>အချင်းချင်း ယဉ်ကျေးစွာ ရေးသား ပြောဆိုပါ။</li>
            <li>ကိုယ်ရေးကိုယ်တာ အချက်အလက်များ (စကားဝှက် စသည်) မတင်ပါနှင့်။</li>
            <li>အကြောင်းအရာနှင့် ကိုက်ညီသော ခန်းတွင် ရေးပါ။</li>
          </ul>
        </RailCard>
      </RightRail>
    </div>
  );
}
