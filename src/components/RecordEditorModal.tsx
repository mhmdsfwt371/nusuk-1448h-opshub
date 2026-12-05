import React, { useEffect, useState } from 'react';
import { Save, X } from 'lucide-react';

export type FieldType = 'text' | 'number' | 'date' | 'textarea' | 'select' | 'checkbox';

export interface EditorField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  dir?: 'rtl' | 'ltr';
  colSpan?: 1 | 2;
}

interface Props {
  open: boolean;
  title: string;
  subtitle?: string;
  fields: EditorField[];
  initialValues: Record<string, unknown>;
  onClose: () => void;
  onSave: (values: Record<string, unknown>) => void;
}

export const RecordEditorModal: React.FC<Props> = ({
  open,
  title,
  subtitle,
  fields,
  initialValues,
  onClose,
  onSave,
}) => {
  const [values, setValues] = useState<Record<string, unknown>>(initialValues);

  useEffect(() => {
    if (open) {
      setValues({ ...initialValues });
    }
  }, [open, initialValues]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: Record<string, unknown> = { ...values };
    fields.forEach((f) => {
      if (f.type === 'number') {
        const raw = cleaned[f.key];
        cleaned[f.key] = raw === '' || raw === null || raw === undefined ? 0 : Number(raw);
      } else if (f.type === 'checkbox') {
        cleaned[f.key] = Boolean(cleaned[f.key]);
      } else {
        cleaned[f.key] = String(cleaned[f.key] ?? '').trim();
      }
    });
    onSave(cleaned);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          {fields.map((f) => {
            const val = values[f.key];
            const spanClass = f.colSpan === 2 || f.type === 'textarea' ? 'sm:col-span-2' : '';

            if (f.type === 'checkbox') {
              return (
                <label
                  key={f.key}
                  className={`${spanClass} flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 cursor-pointer font-semibold`}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.checked })}
                    className="w-4 h-4 accent-emerald-600 rounded"
                  />
                  <span>{f.label}</span>
                </label>
              );
            }

            return (
              <div key={f.key} className={spanClass}>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {f.label}
                  {f.required && <span className="text-rose-500 mr-1">*</span>}
                </label>

                {f.type === 'textarea' ? (
                  <textarea
                    rows={3}
                    required={f.required}
                    placeholder={f.placeholder}
                    dir={f.dir}
                    value={String(val ?? '')}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                ) : f.type === 'select' ? (
                  <select
                    required={f.required}
                    value={String(val ?? f.options?.[0]?.value ?? '')}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {f.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type}
                    required={f.required}
                    placeholder={f.placeholder}
                    dir={f.dir ?? (f.type === 'date' || f.type === 'number' ? 'ltr' : undefined)}
                    value={val === null || val === undefined ? '' : String(val)}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                      f.dir === 'ltr' || f.type === 'number' || f.type === 'date' ? 'font-mono' : ''
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/60 dark:bg-slate-900/50 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm"
          >
            <Save className="w-4 h-4" />
            حفظ البيانات
          </button>
        </div>
      </form>
    </div>
  );
};
