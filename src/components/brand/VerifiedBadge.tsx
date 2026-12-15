import { ShieldCheck } from 'lucide-react';
import { cn } from '@/src/lib/cn';

/**
 * Sceau bleu vérifié officiel d'Espace AFAURA (type badge certifié).
 * Utilisable en simple icône à côté du nom de marque, en pastille compacte
 * ou en encadré de réassurance sur les fiches produits, le panier et le pied de page.
 */
export function BlueVerifiedMark({
  className = 'size-4 sm:size-[18px]',
  title = 'Site officiel vérifié & protégé — Espace AFAURA',
}: {
  className?: string;
  title?: string;
}) {
  return (
    <span className="inline-flex shrink-0 items-center" title={title} aria-label={title}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M12 1.5l2.62 1.98 3.25-.38 1.24 3.04 2.84 1.64-.64 3.22 1.69 2.8-2.26 2.38.07 3.28-3.13.97-1.46 2.94-3.22-.55-2.66 1.93-2.66-1.93-3.22.55-1.46-2.94-3.13-.97.07-3.28L1 13.8l1.69-2.8-.64-3.22 2.84-1.64L6.13 3.1l3.25.38L12 1.5z"
          fill="#1D9BF0"
        />
        <path
          d="M8.6 12.2l2.3 2.35 4.75-5.1"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function VerifiedTrustBanner({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <div
        className={cn(
          'flex items-start gap-2.5 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/85 px-3.5 py-2.5 text-[#1E3A8A]',
          className,
        )}
      >
        <BlueVerifiedMark className="mt-0.5 size-4.5 shrink-0" />
        <div className="min-w-0 text-[12px] leading-snug">
          <p className="font-bold text-[#1E3A8A]">
            Boutique vérifiée &amp; commande protégée
          </p>
          <p className="mt-0.5 text-[#1E40AF]/90">
            Articles et appareils contrôlés avant remise · Confirmation sur WhatsApp avant paiement.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-2xl border border-[#BFDBFE] bg-[linear-gradient(135deg,#EFF6FF_0%,#FFFFFF_100%)] p-4 shadow-[0_10px_26px_-18px_rgba(29,155,240,0.35)] sm:flex-row sm:items-center sm:justify-between sm:px-5',
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-xs ring-1 ring-[#BFDBFE]">
          <BlueVerifiedMark className="size-6" />
        </div>
        <div>
          <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#1E3A8A]">
            <span>Boutique Officielle Vérifiée &amp; Protégée</span>
          </p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#1E40AF]/90">
            Commandez en toute confiance (voiles, abayas, téléphones, ordinateurs &amp; matériels) : vérification avant remise, paiement sécurisé (Wave, Orange Money ou espèces) et suivi par numéro de commande.
          </p>
        </div>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#93C5FD] bg-white px-3 py-1 text-[11.5px] font-semibold text-[#1D4ED8] sm:self-center">
        <ShieldCheck className="size-3.5 text-[#1D9BF0]" />
        <span>100 % Fiable</span>
      </span>
    </div>
  );
}
