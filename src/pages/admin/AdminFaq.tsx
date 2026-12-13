import { HelpCircle, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FaqEditor } from '@/src/components/admin/FaqEditor';
import { useSettings } from '@/src/hooks/useSettings';
import { useToast } from '@/src/hooks/useToast';
import { db } from '@/src/services';
import type { FaqQuestion } from '@/src/types';

export function AdminFaq({ reload }: { reload: () => Promise<void> }) {
  const { settings, refresh } = useSettings();
  const { notify } = useToast();
  const [faq, setFaq] = useState<FaqQuestion[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) setFaq(settings.faq);
  }, [settings]);

  if (!settings) return null;

  const save = async () => {
    setSaving(true);
    try {
      await db.saveSettings({ ...settings, faq });
      await refresh();
      await reload();
      notify('Questions fréquentes enregistrées et publiées !');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[#F4C7D3]/80 bg-[#FCE8EE] text-[#7E1E3C]">
            <HelpCircle className="size-5" />
          </span>
          <div>
            <h2 className="font-serif text-[24px] font-bold text-[#3D1220] sm:text-[28px]">
              Questions Fréquentes (FAQ)
            </h2>
            <p className="mt-1 text-[13px] text-[#8a6470]">
              Modifiez, ordonnez ou ajoutez les questions affichées sur la page FAQ de la boutique.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void save()}
          className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
        >
          <Save className="size-4" />
          <span>{saving ? 'Enregistrement…' : 'Enregistrer la FAQ'}</span>
        </button>
      </div>

      <div className="rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:p-6">
        <FaqEditor faq={faq} onChange={setFaq} />
      </div>
    </div>
  );
}
