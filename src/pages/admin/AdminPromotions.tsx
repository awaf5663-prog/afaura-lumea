import { ChevronDown, Sparkles, Tag, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PromotionEditor } from '@/src/components/admin/PromotionEditor';
import { useSettings } from '@/src/hooks/useSettings';
import { useToast } from '@/src/hooks/useToast';
import { cn } from '@/src/lib/cn';
import { db } from '@/src/services';
import type { Grouping, Promotion } from '@/src/types';

const GLOBAL_PROMO_ID = 'promo-globale-site';

function findGlobalPromo(promotions: Promotion[]): Promotion | undefined {
  return promotions.find((p) => p.id === GLOBAL_PROMO_ID);
}

function readPercent(promo?: Promotion): number {
  if (!promo) return 10;
  if (promo.effect.type === 'percent_by_quantity') {
    return promo.effect.tiers[0]?.percent ?? 10;
  }
  return 10;
}

export function AdminPromotions({
  groupings,
  reload,
}: {
  groupings: Grouping[];
  reload: () => Promise<void>;
}) {
  const { settings, refresh } = useSettings();
  const { notify } = useToast();

  const existingGlobal = settings ? findGlobalPromo(settings.promotions) : undefined;

  const [enabled, setEnabled] = useState(false);
  const [title, setTitle] = useState('Offre Découverte AFAURA');
  const [percent, setPercent] = useState(10);
  const [code, setCode] = useState('AFAURA10');
  const [badge, setBadge] = useState('Offre Exclusive');
  const [bannerMessage, setBannerMessage] = useState(
    'Profitez de -10% de réduction immédiate avec le code AFAURA10 !',
  );
  const [otherPromos, setOtherPromos] = useState<Promotion[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    const g = findGlobalPromo(settings.promotions);
    setEnabled(Boolean(g?.active));
    if (g) {
      setTitle(g.label || 'Offre Découverte AFAURA');
      setPercent(readPercent(g));
      setCode(g.code || '');
      setBadge(g.description || 'Offre Exclusive');
    }
    setBannerMessage(
      settings.announcement ||
        (g
          ? `Profitez de -${readPercent(g)}% de réduction immédiate${g.code ? ` avec le code ${g.code}` : ''} !`
          : 'Profitez de -10% de réduction immédiate avec le code AFAURA10 !'),
    );
    setOtherPromos(settings.promotions.filter((p) => p.id !== GLOBAL_PROMO_ID));
  }, [settings]);

  if (!settings) return null;

  const persistGlobal = async (
    nextEnabled: boolean,
    opts?: {
      nextTitle?: string;
      nextPercent?: number;
      nextCode?: string;
      nextBadge?: string;
      nextBanner?: string;
      nextOthers?: Promotion[];
    },
  ) => {
    setSaving(true);
    try {
      const t = (opts?.nextTitle ?? title).trim() || 'Offre AFAURA';
      const pct = Math.max(0, Math.min(90, Number(opts?.nextPercent ?? percent) || 0));
      const c = (opts?.nextCode ?? code).trim().toUpperCase();
      const b = (opts?.nextBadge ?? badge).trim() || 'Offre Exclusive';
      const msg = (opts?.nextBanner ?? bannerMessage).trim();
      const others = opts?.nextOthers ?? otherPromos;

      const globalPromo: Promotion = {
        id: GLOBAL_PROMO_ID,
        label: t,
        description: b,
        active: nextEnabled,
        scope: 'all',
        code: c,
        studentOnly: false,
        startsAt: null,
        endsAt: null,
        minSubtotal: null,
        groupingIds: [],
        deliveryOptionIds: [],
        effect: {
          type: 'percent_by_quantity',
          categories: [],
          tiers: [{ minQuantity: 1, percent: pct }],
        },
      };

      const nextAnnouncement = nextEnabled
        ? msg || `Profitez de -${pct}% de réduction${c ? ` avec le code ${c}` : ''} !`
        : settings.announcement === msg
          ? ''
          : settings.announcement;

      await db.saveSettings({
        ...settings,
        announcement: nextAnnouncement,
        promotions: [globalPromo, ...others],
      });
      await refresh();
      await reload();
      setEnabled(nextEnabled);
      notify(nextEnabled ? 'Promotion activée et diffusée en direct !' : 'Paramètres promo enregistrés.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (presetTitle: string, presetPct: number, presetCode: string, presetBadge: string) => {
    const nextMsg = `Profitez de -${presetPct}% de réduction immédiate avec le code ${presetCode} !`;
    setTitle(presetTitle);
    setPercent(presetPct);
    setCode(presetCode);
    setBadge(presetBadge);
    setBannerMessage(nextMsg);
    void persistGlobal(true, {
      nextTitle: presetTitle,
      nextPercent: presetPct,
      nextCode: presetCode,
      nextBadge: presetBadge,
      nextBanner: nextMsg,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <h2 className="font-serif text-[26px] font-bold text-[#3D1220] sm:text-[30px]">
          Gestion des Promotions &amp; Offres Spéciales
        </h2>
        <p className="mt-1 text-[13.5px] text-[#8a6470]">
          Activez, créez ou désactivez les promotions globales ou ciblées sur votre catalogue en toute autonomie.
        </p>
      </div>

      {/* Statut Promotion du Site */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:px-6">
        <div className="flex items-center gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[#F4C7D3]/80 bg-[#FAF3F4] text-[#7E1E3C]">
            <Zap className="size-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-serif text-[18px] font-bold text-[#3D1220]">
                Statut Promotion du Site
              </h3>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider',
                  enabled
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-[#FAF3F4] text-[#8a6470]',
                )}
              >
                {enabled ? 'ACTIVÉE' : 'DÉSACTIVÉE'}
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-[#8a6470]">
              {enabled
                ? `${title} (-${percent}%)${code ? ` · Code : ${code}` : ' · Automatique'}`
                : "Aucune offre promotionnelle globale n'est appliquée actuellement."}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => void persistGlobal(!enabled)}
          className={cn(
            'press inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-colors disabled:opacity-50',
            enabled
              ? 'bg-[#581127] hover:bg-[#3D1220]'
              : 'bg-[#059669] hover:bg-[#047857]',
          )}
        >
          <Zap className="size-4" />
          <span>{enabled ? 'Désactiver la promotion' : 'Activer la promotion'}</span>
        </button>
      </div>

      {/* Paramètres de l'Offre Promotionnelle */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void persistGlobal(enabled);
        }}
        className="rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:p-7"
      >
        <div className="flex items-center gap-2 border-b border-[#F4C7D3]/50 pb-4">
          <Tag className="size-4.5 text-[#7E1E3C]" />
          <h3 className="font-serif text-[19px] font-bold text-[#3D1220]">
            Paramètres de l'Offre Promotionnelle
          </h3>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[12.5px] font-semibold text-[#541225]">Titre de la promotion</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Offre Découverte AFAURA"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3.5 text-[14px] text-[#3D1220] outline-none transition-colors focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-semibold text-[#541225]">Pourcentage de réduction (%)</span>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={90}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3.5 text-[14px] tabular-nums text-[#3D1220] outline-none transition-colors focus:border-[#7E1E3C] focus:bg-white"
              />
              <span className="text-[14px] font-bold text-[#581127]">%</span>
            </div>
          </label>

          <label className="block">
            <span className="text-[12.5px] font-semibold text-[#541225]">
              Code Promo (Optionnel pour le panier)
            </span>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="AFAURA10"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3.5 text-[14px] font-bold uppercase tracking-wide text-[#3D1220] outline-none transition-colors focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-semibold text-[#541225]">Badge de mise en avant</span>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="Offre Exclusive"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3.5 text-[14px] text-[#3D1220] outline-none transition-colors focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-[12.5px] font-semibold text-[#541225]">
              Message de la bannière promotionnelle en haut du site
            </span>
            <input
              type="text"
              value={bannerMessage}
              onChange={(e) => setBannerMessage(e.target.value)}
              placeholder="Profitez de -10% de réduction immédiate avec le code AFAURA10 !"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3.5 text-[14px] text-[#3D1220] outline-none transition-colors focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>
        </div>

        {/* Offres clé en main */}
        <div className="mt-5">
          <p className="text-[12.5px] font-medium text-[#8a6470]">
            Créer rapidement une offre clé en main :
          </p>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => applyPreset('Offre Découverte AFAURA', 10, 'AFAURA10', 'Offre Exclusive')}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-2 text-[12.5px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
              >
                <Sparkles className="size-3.5 text-[#7E1E3C]" />
                Offre -10% (Code: AFAURA10)
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => applyPreset('Vente Flash AFAURA', 15, 'FLASH15', 'Vente Flash')}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-2 text-[12.5px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
              >
                <Zap className="size-3.5 text-amber-500" />
                Vente Flash -15% (Code: FLASH15)
              </button>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => void persistGlobal(false)}
              className="press cursor-pointer rounded-full border border-[#E8DCE0] bg-[#FAF3F4] px-4 py-2 text-[12.5px] font-semibold text-[#541225] transition-colors hover:bg-[#FCE8EE]"
            >
              Désactiver
            </button>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-[#F4C7D3]/50 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="button-3d-rose-fonce press cursor-pointer rounded-full px-6 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            {saving ? 'Enregistrement…' : 'Enregistrer les paramètres promo'}
          </button>
        </div>
      </form>

      {/* Offres ciblées & paliers par quantité conservés */}
      <div className="rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-xs">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
        >
          <div>
            <p className="eyebrow">Règles avancées ({otherPromos.length})</p>
            <h3 className="mt-0.5 font-serif text-[18px] font-bold text-[#3D1220]">
              Offres ciblées, paliers voiles &amp; livraison offerte
            </h3>
          </div>
          <ChevronDown
            className={cn(
              'size-5 text-[#7E1E3C] transition-transform',
              showAdvanced && 'rotate-180',
            )}
          />
        </button>

        {showAdvanced && (
          <div className="mt-5 border-t border-[#F4C7D3]/50 pt-5">
            <PromotionEditor
              promotions={otherPromos}
              deliveryOptions={settings.pricing.deliveryOptions}
              groupings={groupings}
              onChange={setOtherPromos}
            />
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => void persistGlobal(enabled, { nextOthers: otherPromos })}
                className="button-3d-rose-fonce press cursor-pointer rounded-full px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
              >
                Enregistrer les règles avancées
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
