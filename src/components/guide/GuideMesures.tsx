import { ArrowUpRight, Ruler, Sparkles } from 'lucide-react';
import { useState } from 'react';
import afficheMesures from '@/src/assets/guides/guide-mesures.webp';
import afficheMorphologies from '@/src/assets/guides/guide-morphologies.webp';
import { Button } from '@/src/components/ui/Button';
import { Sheet } from '@/src/components/ui/Sheet';
import {
  MESURES_AFFICHE,
  MORPHOLOGIES,
  RAPPEL_MESURES,
  RAPPEL_MORPHOLOGIE,
} from '@/src/config/morphologies';

export const AFFICHE_MESURES = afficheMesures;
export const AFFICHE_MORPHOLOGIES = afficheMorphologies;

/** Une affiche, présentée dans un cadre épuré avec ouverture en grand. */
export function Affiche({
  src,
  alt,
  legende,
}: {
  src: string;
  alt: string;
  legende: string;
}) {
  return (
    <figure className="overflow-hidden rounded-[22px] border border-[#F4C7D3]/80 bg-white shadow-[0_14px_34px_-22px_rgba(88,17,39,0.2)]">
      <div className="bg-[#FAF3F4]/50 p-2 sm:p-3">
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="w-full rounded-[16px] object-contain"
        />
      </div>
      <figcaption className="flex items-center justify-between gap-3 border-t border-[#F4C7D3]/60 px-4 py-3 text-[12.5px] text-[#6E4956]">
        <span className="font-medium text-[#2D0D18]">{legende}</span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#7E1E3C] underline underline-offset-4 hover:text-[#581127]"
        >
          <span>Agrandir l’affiche</span>
          <ArrowUpRight className="size-3.5" />
        </a>
      </figcaption>
    </figure>
  );
}

/** Les trois mesures, en toutes lettres. */
export function CommentMesurer({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      <p className="text-[13.5px] leading-relaxed text-[#4A2030]">
        Pour un ajustement parfait, prenez vos mesures directement sur votre corps, sans serrer le mètre.
      </p>
      <ul className={compact ? 'mt-3 space-y-2.5' : 'mt-4 grid gap-3.5 sm:grid-cols-3'}>
        {MESURES_AFFICHE.map((mesure, idx) => (
          <li
            key={mesure.id}
            className="rounded-2xl border border-[#F4C7D3]/75 bg-white p-4 shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#581127] text-[11px] font-bold tabular-nums text-white">
                0{idx + 1}
              </span>
              <p className="text-[14.5px] font-bold text-[#2D0D18]">{mesure.nom}</p>
            </div>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[#6E4956]">{mesure.hint}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3.5 rounded-2xl border border-[#F4C7D3]/65 bg-[#FAF3F4] px-4 py-3 text-[12.5px] leading-relaxed text-[#4A2030]">
        <strong className="font-semibold text-[#581127]">Rappel :</strong> {RAPPEL_MESURES}
      </p>
    </div>
  );
}

/** Les cinq morphologies, cartes raffinées Espace AFAURA. */
export function LesMorphologies({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      <p className="text-[13.5px] leading-relaxed text-[#4A2030]">
        Connaître votre morphologie aide à choisir des coupes qui mettent votre silhouette en valeur et dans lesquelles vous vous sentez à l’aise.
      </p>
      <ul className={compact ? 'mt-3 space-y-3' : 'mt-4 grid gap-4 sm:grid-cols-2'}>
        {MORPHOLOGIES.map((m, idx) => (
          <li
            key={m.id}
            className="flex flex-col justify-between rounded-[22px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_12px_30px_-22px_rgba(88,17,39,0.2)]"
          >
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-serif text-[20px] font-medium text-[#2D0D18]">
                  {m.nom}
                </h3>
                <span className="text-[11.5px] font-medium text-[#8A6470]">
                  0{idx + 1} · {m.anglais}
                </span>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-[#4A2030]">{m.silhouette}</p>
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="rounded-xl bg-[#FAF3F4] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#2D0D18]">
                <span className="font-semibold text-[#7E1E3C]">Conseil coupe : </span>
                {m.conseil}
              </div>
              <p className="flex items-center gap-1.5 text-[12px] italic text-[#7E1E3C]">
                <Sparkles className="size-3.5 shrink-0" strokeWidth={1.8} />
                <span>{m.mot}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-2xl border border-[#F4C7D3]/65 bg-[#FAF3F4] px-4 py-3 text-[12.5px] leading-relaxed text-[#4A2030]">
        <strong className="font-semibold text-[#581127]">À retenir :</strong> {RAPPEL_MORPHOLOGIE}
      </p>
    </div>
  );
}

/** Le guide entier dans un panneau tiroir sans quitter le formulaire en cours. */
export function PanneauGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      side="bottom"
      title="Vos mesures et votre morphologie"
      footer={
        <Button full onClick={onClose}>
          J’ai vérifié, je continue
        </Button>
      }
    >
      <section>
        <h3 className="flex items-center gap-2 font-serif text-[20px] font-medium text-[#2D0D18]">
          <Ruler className="size-4 text-[#7E1E3C]" strokeWidth={1.8} />
          <span>Comment prendre vos mesures</span>
        </h3>
        <div className="mt-3">
          <CommentMesurer compact />
        </div>
        <div className="mt-4">
          <Affiche
            src={afficheMesures}
            alt="Guide des mesures Afaura Luméa : buste, taille et hanches, avec la façon de placer le mètre."
            legende="Affiche — Guide des mesures"
          />
        </div>
      </section>

      <section className="mt-8">
        <h3 className="font-serif text-[20px] font-medium text-[#2D0D18]">
          Identifiez votre morphologie
        </h3>
        <div className="mt-3">
          <LesMorphologies compact />
        </div>
        <div className="mt-4">
          <Affiche
            src={afficheMorphologies}
            alt="Guide des morphologies Afaura Luméa : sablier, triangle, ronde, rectangle et triangle inversé, avec un conseil de style pour chacune."
            legende="Affiche — Guide des morphologies"
          />
        </div>
      </section>
    </Sheet>
  );
}

/**
 * Le rappel posé juste avant le bouton d'envoi.
 */
export function RappelMesures({ contexte }: { contexte: 'boutique' | 'shein' }) {
  const [ouvert, setOuvert] = useState(false);

  return (
    <>
      <div className="rounded-2xl border border-[#F4C7D3]/80 bg-[#FAF3F4]/85 p-4">
        <p className="flex items-center gap-2 text-[14px] font-bold text-[#2D0D18]">
          <Ruler className="size-4 text-[#7E1E3C]" strokeWidth={2} />
          <span>Avant de valider : vérifiez votre taille</span>
        </p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4A2030]">
          {contexte === 'shein'
            ? "Les coupes varient d’un article à l’autre. Prenez vos mesures et comparez-les au tableau de l’article avant d’envoyer votre panier."
            : 'Une pièce est commandée pour vous : vérifiez la taille choisie avec vos mesures avant de valider.'}
        </p>
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="press mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#7E1E3C]/30 bg-white px-4 py-2 text-[12.5px] font-semibold text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FCE8EE]"
        >
          <Ruler className="size-3.5 text-[#7E1E3C]" strokeWidth={2} />
          <span>Guide des mesures &amp; morphologies</span>
        </button>
      </div>

      <PanneauGuide open={ouvert} onClose={() => setOuvert(false)} />
    </>
  );
}
