import React, { useState } from 'react';
import InfoTip from '../ui/InfoTip';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { confirmDialog } from '../../components/ConfirmModal';
import { Association } from '../../types';
import { recordAuditLog } from '../../lib/audit';
import { Building2, Edit2, Trash2 } from 'lucide-react';

const associationSchema = z.object({
  name: z.string().min(1, 'အသင်းအမည် လိုအပ်သည်'),
  township: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  // v24.13 (A1): the A16 email input had no validation at all, so a typo'd
  // address saved silently. Empty stays allowed; a non-empty value must
  // be a valid email so the inline error below can show.
  email: z.string().email('မှန်ကန်သော အီးမေးလ်လိပ်စာ ရိုက်ထည့်ပေးပါ').optional().or(z.literal('')),
  logoUrl: z.string().optional(),
  description: z.string().optional(),
  members: z.array(
    z.object({
      name: z.string().min(1, 'အဖွဲ့ဝင်အမည် လိုအပ်သည်'),
      role: z.string().min(1, 'ရာထူး လိုအပ်သည်'),
      school: z.string().optional(),
      phone: z.string().optional(),
      viber: z.string().optional(),
      telegram: z.string().optional(),
      photoUrl: z.string().optional(),
    })
  ),
});

interface AdminAssociationsTabProps {
  associations: Association[];
  onRefresh: () => void;
}

export default function AdminAssociationsTab({ associations, onRefresh }: AdminAssociationsTabProps) {
  const [editingAssociationId, setEditingAssociationId] = useState<string | null>(null);
  const associationForm = useForm({
    resolver: zodResolver(associationSchema),
    defaultValues: { name: '', township: '', address: '', phone: '', email: '', logoUrl: '', description: '', members: [{ name: '', role: 'ဥက္ကဋ္ဌ', school: '', phone: '', viber: '', telegram: '', photoUrl: '' }] },
  });
  const { fields: memberFields, append: appendMember, remove: removeMember } = useFieldArray({ control: associationForm.control, name: 'members' });

  // v24.13 (A1): invalid submits used to fail silently — no onInvalid
  // handler and formState.errors was never rendered. A brand-new
  // association could not be saved until a member name was typed, with
  // zero explanation. Name the first missing/invalid field in a toast;
  // inline errors render under the fields, and the member requirement
  // is now stated in the UI instead of being a hidden rule.
  const formErrors = associationForm.formState.errors;
  const handleInvalidSubmit = (errors: any) => {
    const firstMemberError = Array.isArray(errors?.members)
      ? errors.members.find((m: any) => m?.name?.message || m?.role?.message)
      : null;
    const firstMessage =
      errors?.name?.message || errors?.email?.message ||
      firstMemberError?.name?.message || firstMemberError?.role?.message ||
      'လိုအပ်သော အချက်အလက် ဖြည့်စွက်ပေးပါ';
    toast.error(String(firstMessage));
  };

  const startEditAssociation = (a: Association) => {
    setEditingAssociationId(a.id);
    associationForm.reset({ ...a, members: a.members?.length ? a.members : [{ name: '', role: 'ဥက္ကဋ္ဌ', school: '', phone: '', viber: '', telegram: '', photoUrl: '' }] });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const cancelEditAssociation = () => {
    setEditingAssociationId(null);
    associationForm.reset({ name: '', township: '', address: '', phone: '', email: '', logoUrl: '', description: '', members: [{ name: '', role: 'ဥက္ကဋ္ဌ', school: '', phone: '', viber: '', telegram: '', photoUrl: '' }] });
  };
  const onAssociationSubmit = async (data: any) => {
    try {
      // v24.16 (C-6.1): association add/edit/delete had no audit log.
      if (editingAssociationId) { await updateDoc(doc(db, 'associations', editingAssociationId), { ...data, updatedAt: new Date().toISOString() }); await recordAuditLog({ action: 'update', entityType: 'association', entityId: editingAssociationId, entityName: data.name, details: 'အသင်းအဖွဲ့ ပြင်ဆင်ခြင်း' }); toast.success('အသင်းအဖွဲ့ ပြင်ဆင်ပြီးပါပြီ'); }
      else { const newRef = await addDoc(collection(db, 'associations'), { ...data, createdAt: new Date().toISOString() }); await recordAuditLog({ action: 'create', entityType: 'association', entityId: newRef.id, entityName: data.name, details: 'အသင်းအဖွဲ့အသစ် ထည့်သွင်းခြင်း' }); toast.success('အသင်းအဖွဲ့အသစ် ထည့်သွင်းပြီးပါပြီ'); }
      cancelEditAssociation(); onRefresh();
    } catch (e) { toast.error('အမှားဖြစ်ပွားပါသည်'); }
  };
  const deleteAssociation = async (id: string) => {
    if (!(await confirmDialog('ဤအသင်းအဖွဲ့ကို ဖျက်ရန် သေချာပါသလား?'))) return;
    try { const target = associations.find(a => a.id === id); await deleteDoc(doc(db, 'associations', id)); await recordAuditLog({ action: 'delete', entityType: 'association', entityId: id, entityName: target?.name, details: 'အသင်းအဖွဲ့ ဖျက်ခြင်း' }); toast.success('ဖျက်ပြီးပါပြီ'); onRefresh(); } catch (e) { toast.error('ဖျက်၍မရပါ'); }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <form onSubmit={associationForm.handleSubmit(onAssociationSubmit, handleInvalidSubmit)} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-sky-600" />
            {editingAssociationId ? 'အသင်းအဖွဲ့ ပြင်ဆင်ရန်' : 'အသင်းအဖွဲ့အသစ် ထည့်သွင်းရန်'}
          </h3>
          {editingAssociationId && (
            <button type="button" onClick={cancelEditAssociation} className="min-h-[40px] text-xs font-bold text-slate-500 hover:text-slate-800 bg-slate-100 px-3 py-1.5 rounded-lg cursor-pointer">ပြင်ဆင်မှု ပယ်ဖျက်ရန်</button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1">အသင်းအဖွဲ့ အမည် *</label>
            <input {...associationForm.register('name')} placeholder="အသင်းအမည်..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
            {formErrors.name && <p className="text-xs text-rose-600 font-semibold mt-1">{String(formErrors.name.message)}</p>}
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1">မြို့နယ်</label>
            <input {...associationForm.register('township')} placeholder="ဥပမာ - တောင်ကြီး" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1">ဖုန်းနံပါတ်</label>
            <input type="tel" inputMode="tel" {...associationForm.register('phone')} placeholder="09..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1">အီးမေးလ်</label>
            <input type="email" {...associationForm.register('email')} placeholder="example@mail.com" className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
            {formErrors.email && <p className="text-xs text-rose-600 font-semibold mt-1">{String(formErrors.email.message)}</p>}
          </div>
          <div className="min-w-0 sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">လိပ်စာ</label>
            <input {...associationForm.register('address')} placeholder="အသင်းရုံး လိပ်စာ..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
          <div className="min-w-0 sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">ဖော်ပြချက်</label>
            <input {...associationForm.register('description')} placeholder="အသင်းအကြောင်း အကျဉ်းချုပ်..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-bold text-slate-700 mb-1">Logo URL</label>
            <input {...associationForm.register('logoUrl')} placeholder="https://..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-extrabold text-slate-800 flex items-center gap-1">အမှုဆောင် အဖွဲ့ဝင်များ ({memberFields.length}) <InfoTip text="အဖွဲ့ဝင်အနည်းဆုံး ၁ ဦး၏ အမည်နှင့် ရာထူး ဖြည့်ရပါမည် — မဖြည့်လျှင် သိမ်း၍မရပါ။" /></h4>
            </div>
            <button type="button" onClick={() => appendMember({ name: '', role: 'အဖွဲ့ဝင်', school: '', phone: '', viber: '', telegram: '', photoUrl: '' })} className="min-h-[40px] text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-xl hover:bg-sky-100 transition cursor-pointer">
              + အဖွဲ့ဝင် ထပ်ထည့်ရန်
            </button>
          </div>
          <div className="space-y-2.5 max-h-96 overflow-y-auto overflow-x-hidden pr-1">
            {memberFields.map((field, index) => (
              <div key={field.id} className="min-w-0 p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <h5 className="text-xs font-extrabold text-slate-800">အဖွဲ့ဝင် #{index + 1}</h5>
                  {memberFields.length > 1 && (
                    <button type="button" onClick={() => removeMember(index)} className="min-h-[40px] min-w-[40px] p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-slate-700 mb-1">အမည် *</label>
                    <input {...associationForm.register(`members.${index}.name` as const)} placeholder="အမည် *" className="min-h-[40px] w-full p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none" />
                    {formErrors.members?.[index]?.name && <p className="text-xs text-rose-600 font-semibold mt-1">{String(formErrors.members[index]?.name?.message)}</p>}
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-slate-700 mb-1">ရာထူး *</label>
                    <input {...associationForm.register(`members.${index}.role` as const)} placeholder="ရာထူး *" className="min-h-[40px] w-full p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none" />
                    {formErrors.members?.[index]?.role && <p className="text-xs text-rose-600 font-semibold mt-1">{String(formErrors.members[index]?.role?.message)}</p>}
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-slate-700 mb-1">ကိုယ်စားပြုကျောင်း</label>
                    <input {...associationForm.register(`members.${index}.school` as const)} placeholder="ကိုယ်စားပြုကျောင်း" className="min-h-[40px] w-full p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none" />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-slate-700 mb-1">ဖုန်းနံပါတ်</label>
                    <input type="tel" inputMode="tel" {...associationForm.register(`members.${index}.phone` as const)} placeholder="ဖုန်းနံပါတ်" className="min-h-[40px] w-full p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none" />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-xs font-bold text-slate-700 mb-1">ပုံ Link</label>
                    <input {...associationForm.register(`members.${index}.photoUrl` as const)} placeholder="ပုံ Link" className="min-h-[40px] w-full p-2 bg-white border border-slate-200 rounded-lg text-xs outline-none" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button type="submit" className="bg-sky-900 hover:bg-sky-800 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-xs transition cursor-pointer">
          {editingAssociationId ? 'အသင်းအဖွဲ့ ပြင်ဆင်ချက် သိမ်းမည်' : 'အသင်းအဖွဲ့ သိမ်းဆည်းမည်'}
        </button>
      </form>

      <div className="grid md:grid-cols-2 gap-4">
        {associations.map(a => (
          <div key={a.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-extrabold text-slate-900 text-base">{a.name}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{a.township || 'ရှမ်းပြည်နယ် (တောင်ပိုင်း)'} • အဖွဲ့ဝင် {a.members?.length || 0} ဦး</p>
                {a.description && <p className="text-xs text-slate-600 mt-2">{a.description}</p>}
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => startEditAssociation(a)} className="min-h-[40px] min-w-[40px] p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"><Edit2 className="w-4 h-4" /></button>
                <button onClick={() => deleteAssociation(a.id)} className="min-h-[40px] min-w-[40px] p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
