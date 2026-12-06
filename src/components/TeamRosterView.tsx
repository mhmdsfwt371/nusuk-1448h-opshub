import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { ProjectState, TeamMember } from '../types';

interface Props {
  state: ProjectState;
  lang?: 'ar' | 'en';
  initialSearch?: string;
  onMutate: (updater: (prev: ProjectState) => ProjectState) => void;
}

const BRANCH_OPTIONS = [
  { ar: 'الرياض', en: 'Riyadh' },
  { ar: 'جدة', en: 'Jeddah' },
  { ar: 'دمام', en: 'Dammam' },
  { ar: 'القيادة ومكة', en: 'Makkah / Leadership' },
];

const EMPTY_MEMBER: Omit<TeamMember, 'id'> = {
  aux: '',
  nameAr: '',
  nameEn: '',
  branch: 'الرياض',
  branchEn: 'Riyadh',
  role: 'فني ميداني',
  assignedTeam: 'فريق الرياض',
  status: 'active',
  notes: '',
};

export const TeamRosterView: React.FC<Props> = ({ state, lang = 'ar', initialSearch, onMutate }) => {
  const isEn = lang === 'en';
  const roster = state.teamRoster || [];
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'candidate' | 'on_leave'>('all');
  const [query, setQuery] = useState(initialSearch || '');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<TeamMember, 'id'>>(EMPTY_MEMBER);
  const [toast, setToast] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSearch) {
      setQuery(initialSearch);
      setBranchFilter('all');
      setStatusFilter('all');
    }
  }, [initialSearch]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const stats = useMemo(() => {
    const active = roster.filter((m) => m.status === 'active').length;
    const candidates = roster.filter((m) => m.status === 'candidate').length;
    const byBranch = (b: string) => roster.filter((m) => m.branch === b).length;
    return {
      total: roster.length,
      active,
      candidates,
      riyadh: byBranch('الرياض'),
      jeddah: byBranch('جدة'),
      dammam: byBranch('دمام'),
      makkah: byBranch('القيادة ومكة'),
    };
  }, [roster]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roster.filter((m) => {
      if (branchFilter !== 'all' && m.branch !== branchFilter) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.aux.toLowerCase().includes(q) ||
        m.nameAr.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.branch.toLowerCase().includes(q) ||
        m.branchEn.toLowerCase().includes(q) ||
        m.assignedTeam.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
      );
    });
  }, [roster, branchFilter, statusFilter, query]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_MEMBER);
    setModalOpen(true);
  };

  const openEdit = (m: TeamMember) => {
    setEditingId(m.id);
    setForm({
      aux: m.aux,
      nameAr: m.nameAr,
      nameEn: m.nameEn,
      branch: m.branch,
      branchEn: m.branchEn,
      role: m.role,
      assignedTeam: m.assignedTeam,
      status: m.status,
      notes: m.notes,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nameAr.trim() && !form.nameEn.trim()) return;
    if (editingId) {
      onMutate((prev) => ({
        ...prev,
        teamRoster: (prev.teamRoster || []).map((m) => (m.id === editingId ? { id: editingId, ...form } : m)),
      }));
      notify(`✓ تم تعديل بيانات "${form.nameAr || form.nameEn}" بنجاح`);
    } else {
      const next: TeamMember = {
        id: `tm-${Date.now()}`,
        ...form,
      };
      onMutate((prev) => ({
        ...prev,
        teamRoster: [next, ...(prev.teamRoster || [])],
      }));
      notify(`✓ تمت إضافة "${form.nameAr || form.nameEn}" إلى كشف الفرق`);
    }
    setModalOpen(false);
  };

  const handleDelete = (m: TeamMember) => {
    const ok = window.confirm(`هل تريد حذف "${m.nameAr || m.nameEn}" من كشف الفرق؟`);
    if (!ok) return;
    onMutate((prev) => ({
      ...prev,
      teamRoster: (prev.teamRoster || []).filter((x) => x.id !== m.id),
    }));
    notify(`تم حذف "${m.nameAr || m.nameEn}" من الكشف`);
  };

  const handleExportExcel = () => {
    const rows = roster.map((m) => ({
      Aux: m.aux,
      'Name AR': m.nameAr,
      'Name EN': m.nameEn,
      'Branch EN': m.branchEn,
      Branch: m.branch,
      Role: m.role,
      'Assigned Team': m.assignedTeam,
      Status: m.status,
      Notes: m.notes,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 12 },
      { wch: 24 },
      { wch: 28 },
      { wch: 18 },
      { wch: 16 },
      { wch: 20 },
      { wch: 20 },
      { wch: 12 },
      { wch: 24 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Team_Roster');
    XLSX.writeFile(wb, `Nusuk_1448H_Team_Roster_${new Date().toISOString().slice(0, 10)}.xlsx`);
    notify('✓ تم تصدير كشف الفرق والأشخاص كملف Excel');
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
      const parsed: TeamMember[] = rows
        .filter((r) => String(r['Name AR'] || r['Name EN'] || '').trim() !== '')
        .map((r, i) => {
          const nameAr = String(r['Name AR'] || '').trim();
          const nameEn = String(r['Name EN'] || '').trim();
          const branch = String(r['Branch'] || 'القيادة ومكة').trim() || 'القيادة ومكة';
          const branchEn = String(r['Branch EN'] || 'Makkah / Leadership').trim() || 'Makkah / Leadership';
          const isCand = nameEn.toLowerCase().includes('candidate') || nameAr.includes('موظف جديد');
          return {
            id: `tm-imp-${Date.now()}-${i}`,
            aux: String(r['Aux'] || '').trim(),
            nameAr: nameAr || nameEn,
            nameEn: nameEn || nameAr,
            branch,
            branchEn,
            role: String(r['Role'] || (isCand ? 'مرشح جديد' : 'فني ميداني')).trim(),
            assignedTeam: String(r['Assigned Team'] || (isCand ? 'قيد التوزيع' : `فريق ${branch}`)).trim(),
            status: (String(r['Status'] || (isCand ? 'candidate' : 'active')) as TeamMember['status']) || 'active',
            notes: String(r['Notes'] || '').trim(),
          };
        });
      if (parsed.length > 0) {
        onMutate((prev) => ({ ...prev, teamRoster: parsed }));
        notify(`✓ تم استيراد وتحديث ${parsed.length} شخصًا من الملف ${file.name}`);
      }
    } catch {
      notify('تعذر قراءة ملف Excel — تأكد من أعمدة Aux, Name AR, Name EN, Branch');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5 animate-enter">
      {/* Header & Action Bar */}
      <div className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full accent-soft-bg accent-text text-xs font-black">
            <Users className="w-3.5 h-3.5" />
            {isEn ? 'Full Team Roster (Add / Edit / Delete)' : 'كشف الفرق والأشخاص الفعلي (قابل للإضافة والتعديل والحذف)'}
          </div>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {isEn
              ? `Technicians, Supervisors & New Candidates (${stats.total} People)`
              : `دليل الفنيين والمشرفين والمرشحين الجدد (${stats.total} فردًا)`}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEn
              ? 'Updated Plan: 19 Teams / 73 Techs / 9 Engineers — Edit any person or replace a NEW Candidate slot in 1 click.'
              : 'الخطة المحدّثة: 19 فريقًا / 73 فنيًا / 9 مهندسين (وإجمالي تخطيطي 20 فريقًا) — عدّل أي اسم أو استبدل «موظف جديد» بضغطة واحدة.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={openAdd}
            className="px-4 py-2.5 rounded-xl accent-bg text-white text-xs font-black shadow-md inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> {isEn ? 'Add Person' : 'إضافة شخص جديد'}
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 accent-text" /> {isEn ? 'Export Excel' : 'تصدير Excel'}
          </button>
          <input ref={importRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportExcel} className="hidden" />
          <button
            onClick={() => importRef.current?.click()}
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:border-emerald-500"
          >
            <Upload className="w-4 h-4" /> {isEn ? 'Import Excel' : 'استيراد Excel'}
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-2xl px-4 py-2.5 bg-emerald-600 text-white text-xs font-bold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      {/* Clean Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: isEn ? 'Total Roster' : 'إجمالي الكشف', val: stats.total, color: 'text-slate-900 dark:text-white' },
          { label: isEn ? 'Active Staff' : 'الموظفون الحاليون', val: stats.active, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: isEn ? 'Candidate Slots' : 'مرشحون جدد (شواغر)', val: stats.candidates, color: 'text-amber-600 dark:text-amber-400' },
          { label: isEn ? 'Riyadh Branch' : 'فرع الرياض', val: stats.riyadh, color: 'accent-text' },
          { label: isEn ? 'Jeddah Branch' : 'فرع جدة', val: stats.jeddah, color: 'text-sky-600 dark:text-sky-400' },
          { label: isEn ? 'Dammam + Makkah' : 'دمام + القيادة ومكة', val: `${stats.dammam} + ${stats.makkah}`, color: 'text-indigo-600 dark:text-indigo-400' },
        ].map((k) => (
          <div
            key={k.label}
            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center"
          >
            <div className={`text-2xl font-black ${k.color}`}>{k.val}</div>
            <div className="text-[11px] font-bold text-slate-500 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Filters & Instant Search */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: isEn ? `All Branches (${stats.total})` : `كل الفروع (${stats.total})` },
            { id: 'الرياض', label: isEn ? `Riyadh (${stats.riyadh})` : `الرياض (${stats.riyadh})` },
            { id: 'جدة', label: isEn ? `Jeddah (${stats.jeddah})` : `جدة (${stats.jeddah})` },
            { id: 'دمام', label: isEn ? `Dammam (${stats.dammam})` : `دمام (${stats.dammam})` },
            { id: 'القيادة ومكة', label: isEn ? `Makkah & Leads (${stats.makkah})` : `القيادة ومكة (${stats.makkah})` },
          ].map((b) => (
            <button
              key={b.id}
              onClick={() => setBranchFilter(b.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                branchFilter === b.id
                  ? 'accent-bg text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
            {[
              { id: 'all' as const, label: isEn ? 'All' : 'الكل' },
              { id: 'active' as const, label: isEn ? 'Active' : 'حاليون' },
              { id: 'candidate' as const, label: isEn ? 'Candidates' : 'مرشحون جدد' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setStatusFilter(s.id)}
                className={`px-2.5 py-1 rounded-lg ${
                  statusFilter === s.id ? 'accent-bg text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالاسم العربي/الإنجليزي أو Aux..."
              className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Clean Interactive Roster Table */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-300 font-extrabold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-3">Aux</th>
                <th className="py-3 px-3">الاسم بالعربية</th>
                <th className="py-3 px-3">Name (EN)</th>
                <th className="py-3 px-3">الفرع</th>
                <th className="py-3 px-3">الدور / الفريق</th>
                <th className="py-3 px-3">الحالة</th>
                <th className="py-3 px-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-500">{m.aux || '—'}</td>
                  <td className="py-2.5 px-3 font-extrabold text-slate-900 dark:text-white">{m.nameAr}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300" dir="ltr">
                    {m.nameEn}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-[11px]">
                      {m.branch}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-800 dark:text-slate-200">{m.role}</div>
                    <div className="text-[10px] text-slate-400">{m.assignedTeam}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    {m.status === 'active' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                        <UserCheck className="w-3 h-3" /> نشط
                      </span>
                    ) : m.status === 'candidate' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-black">
                        <UserPlus className="w-3 h-3" /> مرشح جديد
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-black">
                        إجازة / مؤجل
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => openEdit(m)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white transition"
                        title="تعديل بيانات الشخص"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(m)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-600 hover:text-white transition"
                        title="حذف الشخص من الكشف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    لا توجد نتائج مطابقة للبحث الحالي.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Person Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-4 animate-enter"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="font-black text-base text-slate-900 dark:text-white">
                {editingId ? 'تعديل بيانات عضو الفريق' : 'إضافة شخص جديد لكشف الفرق'}
              </h4>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="font-bold">
                رقم الموظف (Aux)
                <input
                  value={form.aux}
                  onChange={(e) => setForm((f) => ({ ...f, aux: e.target.value }))}
                  placeholder="مثال: 1012"
                  dir="ltr"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </label>

              <label className="font-bold">
                الفرع
                <select
                  value={form.branch}
                  onChange={(e) => {
                    const match = BRANCH_OPTIONS.find((b) => b.ar === e.target.value);
                    setForm((f) => ({ ...f, branch: e.target.value, branchEn: match?.en || e.target.value }));
                  }}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  {BRANCH_OPTIONS.map((b) => (
                    <option key={b.ar} value={b.ar}>
                      {b.ar} ({b.en})
                    </option>
                  ))}
                </select>
              </label>

              <label className="font-bold">
                الاسم بالعربية *
                <input
                  required
                  value={form.nameAr}
                  onChange={(e) => setForm((f) => ({ ...f, nameAr: e.target.value }))}
                  placeholder="مثال: كمال مصطفى"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <label className="font-bold">
                الاسم بالإنجليزية (Name EN)
                <input
                  value={form.nameEn}
                  onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                  placeholder="Kamal Mostafa"
                  dir="ltr"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </label>

              <label className="font-bold">
                الدور الوظيفي
                <input
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  placeholder="فني ميداني / مشرف / مهندس"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <label className="font-bold">
                الفريق المُعيّن له
                <input
                  value={form.assignedTeam}
                  onChange={(e) => setForm((f) => ({ ...f, assignedTeam: e.target.value }))}
                  placeholder="مثال: فريق 1 - الحرم"
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <label className="font-bold sm:col-span-2">
                الحالة
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TeamMember['status'] }))}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="active">نشط (موظف حالي)</option>
                  <option value="candidate">مرشح جديد (NEW Candidate)</option>
                  <option value="on_leave">إجازة / مؤجل</option>
                </select>
              </label>

              <label className="font-bold sm:col-span-2">
                ملاحظات (اختياري)
                <input
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="رقم جوال، تصريح دخول، أو ملاحظة..."
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                إلغاء
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl accent-bg text-white text-xs font-black shadow-md">
                {editingId ? 'حفظ التعديل' : 'إضافة للكشف'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
