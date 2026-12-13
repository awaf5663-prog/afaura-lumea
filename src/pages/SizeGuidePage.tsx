import { Info, Ruler, Scale, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AFFICHE_MESURES,
  AFFICHE_MORPHOLOGIES,
  Affiche,
  LesMorphologies,
} from '@/src/components/guide/GuideMesures';
import { FormRow, Input, Label } from '@/src/components/ui/Field';
import { WhatsAppLink } from '@/src/components/whatsapp/WhatsAppLink';
import { RAPPEL_MESURES } from '@/src/config/morphologies';
import {
  HOW_TO_MEASURE,
  SIZE_CHART,
  measurementsMessage,
  suggestFromHeightWeight,
  suggestFromMeasurements,
  type Fit,
  type SizeSuggestion,
} from '@/src/config/sizeGuide';
import { cn } from '@/src/lib/cn';
import { useSeo } from '@/src/lib/seo';

type Methode = 'mesures' | 'taille-poids';

const nombre = (valeur: string): number | null => {
  const n = Number(valeur.replace(',', '.'));
  return valeur.trim() === '' || !Number.isFinite(n) || n <= 0 ? null : n;
};

export function SizeGuidePage() {
  const [methode, setMethode] = useState<Methode>('mesures');
  const [prenom, setPrenom] = useState('');
  const [bust, setBust] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');

  useSeo({
    title: 'Guide des tailles et des morphologies — Espace AFAURA',
    description:
      'Prenez vos mesures, identifiez votre morphologie et trouvez votre taille exacte de haut, pantalon et robe.',
  });

  const mesures = {
    bust: nombre(bust),
    waist: nombre(waist),
    hips: nombre(hips),
    height: nombre(height),
    weight: nombre(weight),
  };

  const suggestion: SizeSuggestion | null = useMemo(() => {
    if (methode === 'mesures') {
      if (!mesures.bust && !mesures.waist && !mesures.hips) return null;
      return suggestFromMeasurements(mesures);
    }
    if (!mesures.height || !mesures.weight) return null;
    return suggestFromHeightWeight(mesures.height, mesures.weight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methode, bust, waist, hips, height, weight]);

  return (
    <div className="container-page py-6 sm:py-10">
      {/* ── 1. En-tête bordeaux signature ── */}
      <div className="cadre-3d-bordeaux relative isolate overflow-hidden rounded-[26px] p-6 text-white sm:rounded-[34px] sm:p-8 lg:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_86%_16%,rgba(226,150,169,0.28),transparent_48%),radial-gradient(circle_at_12%_86%,rgba(251,146,60,0.2),transparent_48%)]"
        />
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FCE8EE]">
          <Ruler className="size-3.5 text-[#F4C7D3]" />
          <span>Guide des tailles &amp; morphologies</span>
        </p>
        <h1 className="mt-2.5 max-w-2xl text-balance font-serif text-[32px] leading-[1.08] text-white sm:text-[46px]">
          Trouver ma taille en toute confiance
        </h1>
        <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-[#FCE8EE]/95 sm:text-[15.5px]">
          Avec un mètre ruban, obtenez votre correspondance exacte en quelques secondes. Sans mètre ruban, votre taille et votre poids donnent une première estimation fiable.
        </p>
      </div>

      {/* ── Avertissement important ── */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#F4C7D3]/80 bg-white px-5 py-4 text-[13px] leading-relaxed text-[#4A2030] shadow-2xs">
        <Info className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
        <span>
          <strong className="font-semibold text-[#581127]">À lire avant de commander :</strong> ce
          guide suit les correspondances européennes de référence. Comme les coupes varient d’un
          article à l’autre, vérifiez toujours le tableau spécifique sur la fiche produit et
          écrivez-nous sur WhatsApp au moindre doute.
        </span>
      </div>

      {/* ── 2. Calculateur de taille ── */}
      <section className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_20px_48px_-24px_rgba(88,17,39,0.18)] sm:p-7 lg:col-span-8">
          {/* Sélecteur segmenté de méthode */}
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4] p-1.5">
            {(
              [
                ['mesures', 'Je prends mes mesures', Ruler],
                ['taille-poids', 'Taille et poids', Scale],
              ] as Array<[Methode, string, typeof Ruler]>
            ).map(([id, label, Icon]) => {
              const active = methode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethode(id)}
                  className={cn(
                    'press inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-[13px] font-semibold transition-all',
                    active
                      ? 'bg-[#581127] text-white shadow-xs'
                      : 'text-[#4A2030] hover:bg-white/70',
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <FormRow>
              <Label htmlFor="g-prenom" hint="(pour personnaliser votre message WhatsApp)">
                Votre prénom
              </Label>
              <Input
                id="g-prenom"
                value={prenom}
                placeholder="Ex : Aïcha"
                autoComplete="given-name"
                onChange={(e) => setPrenom(e.target.value)}
              />
            </FormRow>
          </div>

          <div className="my-5 border-t border-[#F4C7D3]/55" />

          {methode === 'mesures' ? (
            <>
              <h2 className="font-serif text-[22px] font-medium text-[#2D0D18]">Vos mesures (cm)</h2>
              <p className="mt-1 text-[13px] text-[#6E4956]">
                En centimètres, par-dessus des sous-vêtements, sans serrer le mètre ruban.
              </p>
              <div className="mt-4 grid gap-x-4 sm:grid-cols-3">
                <FormRow>
                  <Label htmlFor="g-bust">Tour de poitrine (cm)</Label>
                  <Input
                    id="g-bust"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={40}
                    value={bust}
                    onChange={(e) => setBust(e.target.value)}
                    placeholder="92"
                  />
                </FormRow>
                <FormRow>
                  <Label htmlFor="g-waist">Tour de taille (cm)</Label>
                  <Input
                    id="g-waist"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={40}
                    value={waist}
                    onChange={(e) => setWaist(e.target.value)}
                    placeholder="74"
                  />
                </FormRow>
                <FormRow>
                  <Label htmlFor="g-hips">Tour de hanches (cm)</Label>
                  <Input
                    id="g-hips"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={40}
                    value={hips}
                    onChange={(e) => setHips(e.target.value)}
                    placeholder="100"
                  />
                </FormRow>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-serif text-[22px] font-medium text-[#2D0D18]">Taille et poids</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-[#6E4956]">
                Sans mètre ruban, nous estimons vos mensurations depuis votre stature. Le résultat reste une première indication.
              </p>
              <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
                <FormRow>
                  <Label htmlFor="g-height" hint="(1 m 65 = 165)">
                    Votre taille (cm)
                  </Label>
                  <Input
                    id="g-height"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={120}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder="165"
                  />
                </FormRow>
                <FormRow>
                  <Label htmlFor="g-weight">Votre poids (kg)</Label>
                  <Input
                    id="g-weight"
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min={30}
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="62"
                  />
                </FormRow>
              </div>
            </>
          )}

          {suggestion ? (
            <div className="animate-fade mt-6 border-t border-[#F4C7D3]/60 pt-6">
              <p className="eyebrow">
                {suggestion.confidence === 'measured' ? 'Taille conseillée' : 'Taille estimée'}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Resultat titre="Haut, chemise, top" fit={suggestion.top} />
                <Resultat titre="Pantalon, jupe" fit={suggestion.bottom} />
                <Resultat titre="Robe, ensemble" fit={suggestion.dress} />
              </div>

              {suggestion.confidence === 'estimated' && suggestion.used.bust && (
                <p className="mt-3.5 rounded-2xl border border-[#F4C7D3]/65 bg-[#FAF3F4] px-4 py-3 text-[12.5px] leading-relaxed text-[#4A2030]">
                  Mensurations estimées : poitrine ~{suggestion.used.bust} cm · taille ~
                  {suggestion.used.waist} cm · hanches ~{suggestion.used.hips} cm.
                </p>
              )}

              {suggestion.notes.map((note) => (
                <p
                  key={note}
                  className="mt-3 flex items-start gap-2 text-[12.5px] leading-relaxed text-[#4A2030]"
                >
                  <Info className="mt-0.5 size-3.5 shrink-0 text-[#7E1E3C]" />
                  <span>{note}</span>
                </p>
              ))}

              <div className="mt-5">
                <WhatsAppLink
                  message={measurementsMessage({
                    name: prenom,
                    ...(methode === 'taille-poids'
                      ? { height: mesures.height, weight: mesures.weight }
                      : {}),
                    suggestion,
                  })}
                >
                  Envoyer mes mesures sur WhatsApp
                </WhatsAppLink>
                <p className="mt-2.5 text-center text-[12px] text-[#6E4956]">
                  Nous conservons vos mesures pour vos prochaines commandes.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-[#F4C7D3] bg-[#FAF3F4]/60 p-4 text-center text-[13px] text-[#6E4956]">
              Renseignez vos mesures ci-dessus pour afficher immédiatement vos tailles conseillées (coupe ajustée et coupe ample).
            </div>
          )}
        </div>

        {/* Colonne d'aide rapide à droite sur desktop */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-[24px] border border-[#F4C7D3]/80 bg-white p-5 shadow-2xs">
            <p className="eyebrow">Conseil d’ajustement</p>
            <h3 className="mt-1 font-serif text-[20px] font-medium text-[#2D0D18]">
              Entre deux tailles&nbsp;?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#4A2030]">
              Privilégiez toujours la taille supérieure : un vêtement légèrement ample se porte facilement ou se reprend, tandis qu’une coupe trop étroite reste inconfortable.
            </p>
          </div>

          <div className="rounded-[24px] border border-[#F4C7D3]/80 bg-[#FAF3F4]/80 p-5">
            <p className="eyebrow">Astuce sans mètre ruban</p>
            <p className="mt-2 text-[13px] leading-relaxed text-[#4A2030]">
              Utilisez un ruban ou une ficelle fine, marquez le repère au stylo puis mesurez simplement la longueur obtenue avec une règle classique.
            </p>
          </div>
        </aside>
      </section>

      {/* ── 3. Comment se mesurer ── */}
      <section className="mt-12">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Étape par étape</p>
            <h2 className="mt-1 flex items-center gap-2.5 font-serif text-[26px] font-medium text-[#2D0D18] sm:text-[32px]">
              <Ruler className="size-6 text-[#7E1E3C]" />
              <span>Comment bien prendre ses mesures</span>
            </h2>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_TO_MEASURE.map((m, idx) => (
            <div
              key={m.id}
              className="rounded-[22px] border border-[#F4C7D3]/80 bg-white p-5 shadow-2xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#581127] text-[11.5px] font-bold tabular-nums text-white">
                  0{idx + 1}
                </span>
                <p className="text-[15px] font-bold text-[#2D0D18]">{m.label}</p>
              </div>
              <p className="mt-2.5 text-[13px] leading-relaxed text-[#6E4956]">{m.hint}</p>
            </div>
          ))}
        </div>

        <p className="mt-4 rounded-2xl border border-[#F4C7D3]/70 bg-[#FAF3F4] px-4 py-3 text-[13px] leading-relaxed text-[#4A2030]">
          <strong className="font-semibold text-[#581127]">Rappel :</strong> {RAPPEL_MESURES}
        </p>

        <div className="mt-5 max-w-3xl">
          <Affiche
            src={AFFICHE_MESURES}
            alt="Guide des mesures Afaura Luméa : buste, taille et hanches, avec la façon de placer le mètre."
            legende="Affiche — Guide des mesures Afaura Luméa"
          />
        </div>
      </section>

      {/* ── 4. Morphologies ── */}
      <section className="mt-12">
        <p className="eyebrow">Styles &amp; coupes</p>
        <h2 className="mt-1 flex items-center gap-2.5 font-serif text-[26px] font-medium text-[#2D0D18] sm:text-[32px]">
          <Sparkles className="size-6 text-[#7E1E3C]" strokeWidth={1.8} />
          <span>Identifier sa morphologie</span>
        </h2>
        <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-[#6E4956]">
          Une morphologie n’est ni une taille ni une contrainte : c’est une aide pratique pour repérer les coupes qui vous mettent naturellement en valeur.
        </p>

        <div className="mt-5">
          <LesMorphologies />
        </div>

        <div className="mt-6 max-w-3xl">
          <Affiche
            src={AFFICHE_MORPHOLOGIES}
            alt="Guide des morphologies Afaura Luméa : sablier, triangle, ronde, rectangle et triangle inversé, avec un conseil de style pour chacune."
            legende="Affiche — Guide des morphologies Afaura Luméa"
          />
        </div>
      </section>

      {/* ── 5. Tableau complet des tailles ── */}
      <section className="mt-12">
        <p className="eyebrow">Correspondances</p>
        <h2 className="mt-1 font-serif text-[26px] font-medium text-[#2D0D18] sm:text-[32px]">
          Tableau des tailles (en cm)
        </h2>
        <p className="mt-1 text-[13px] text-[#6E4956]">
          Mesures du corps de référence alignées sur les fiches internationales et tailles françaises.
        </p>

        <div className="mt-4 overflow-x-auto rounded-[24px] border border-[#F4C7D3]/85 bg-white shadow-[0_14px_34px_-22px_rgba(88,17,39,0.18)]">
          <table className="w-full min-w-[540px] border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-[#F4C7D3] bg-[#FAF3F4] text-left text-[12px] font-bold uppercase tracking-[0.1em] text-[#581127]">
                <th className="px-5 py-3.5">Taille</th>
                <th className="px-5 py-3.5">Équiv. FR</th>
                <th className="px-5 py-3.5">Poitrine</th>
                <th className="px-5 py-3.5">Taille</th>
                <th className="px-5 py-3.5">Hanches</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4C7D3]/50 tabular-nums">
              {SIZE_CHART.map((row) => (
                <tr key={row.label} className="transition-colors hover:bg-[#FAF3F4]/60">
                  <td className="px-5 py-3.5 font-bold text-[#581127]">{row.label}</td>
                  <td className="px-5 py-3.5 font-medium text-[#2D0D18]">{row.fr}</td>
                  <td className="px-5 py-3.5 text-[#4A2030]">
                    {row.bust[0]}–{row.bust[1]} cm
                  </td>
                  <td className="px-5 py-3.5 text-[#4A2030]">
                    {row.waist[0]}–{row.waist[1]} cm
                  </td>
                  <td className="px-5 py-3.5 text-[#4A2030]">
                    {row.hips[0]}–{row.hips[1]} cm
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Resultat({ titre, fit }: { titre: string; fit: Fit }) {
  return (
    <div className="rounded-2xl border border-[#F4C7D3]/80 bg-[#FAF3F4]/70 p-4 text-center">
      <p className="text-[12px] font-semibold text-[#581127]">{titre}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div>
          <p className="font-serif text-[26px] font-semibold leading-none text-[#2D0D18]">
            {fit.fitted ? fit.fitted.label : '—'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#6E4956]">
            {fit.fitted ? `Ajusté · FR ${fit.fitted.fr}` : 'À préciser'}
          </p>
        </div>
        <div className="border-l border-[#F4C7D3]/70 pl-2">
          <p className="font-serif text-[26px] font-semibold leading-none text-[#7E1E3C]">
            {fit.loose ? fit.loose.label : '—'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#6E4956]">
            {fit.loose ? `Ample · FR ${fit.loose.fr}` : 'À préciser'}
          </p>
        </div>
      </div>
    </div>
  );
}
