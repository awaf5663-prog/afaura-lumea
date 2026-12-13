import { PackageCheck, PackageSearch, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NoeudFleur } from '@/src/components/brand/NoeudFleur';
import { SceneLivraison3D } from '@/src/components/brand/SceneLivraison3D';
import { WhatsAppLink } from '@/src/components/whatsapp/WhatsAppLink';
import { QuoteSummary } from '@/src/components/shein/QuoteSummary';
import { StatusTimeline } from '@/src/components/order/StatusTimeline';
import { ErrorText, FormRow, Input, Label } from '@/src/components/ui/Field';
import { SERVICES_ET } from '@/src/config/site';
import { formatDateTime, formatFcfa, isValidSenegalPhone } from '@/src/lib/format';
import {
  ORDER_STEPS,
  PAYMENT_STATUS_LABEL,
  SHEIN_STATUS_LABEL,
  SHEIN_STEPS,
} from '@/src/lib/orderStatus';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { STORAGE_KEYS, readJson } from '@/src/lib/storage';
import { buildTrackingMessage } from '@/src/lib/whatsapp';
import { db } from '@/src/services';
import type { Order, SheinRequest } from '@/src/types';

type Result = { kind: 'order'; data: Order } | { kind: 'shein'; data: SheinRequest };

export function TrackingPage() {
  const { search } = useRouter();

  const [reference, setReference] = useState(search.get('numero') ?? '');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ reference?: string; phone?: string }>({});
  const [result, setResult] = useState<Result | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);

  useSeo({
    title: 'Suivre ma commande',
    description:
      'Entrez votre numéro de commande ou de demande SHEIN et votre numéro WhatsApp pour connaître l’avancement.',
  });

  useEffect(() => {
    const orders = readJson<Array<{ orderNumber: string }>>(STORAGE_KEYS.myOrders, []).map(
      (o) => o.orderNumber,
    );
    const shein = readJson<Array<{ requestNumber: string }>>(STORAGE_KEYS.myShein, []).map(
      (s) => s.requestNumber,
    );
    setRecent([...orders, ...shein].slice(0, 6));
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!reference.trim()) next.reference = 'Entrez le numéro reçu à la commande.';
    if (!phone.trim()) next.phone = 'Entrez le numéro WhatsApp utilisé pour commander.';
    else if (!isValidSenegalPhone(phone)) next.phone = 'Numéro invalide.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setNotFound(false);
    setResult(null);
    try {
      const ref = reference.trim().toUpperCase();
      if (ref.startsWith('SHEIN')) {
        const found = await db.findSheinRequest(ref, phone);
        if (found) setResult({ kind: 'shein', data: found });
        else setNotFound(true);
      } else {
        const found = await db.findOrder(ref, phone);
        if (found) setResult({ kind: 'order', data: found });
        else setNotFound(true);
      }
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page pt-6 pb-4 sm:pt-8 sm:pb-6">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* En-tête rose satiné (entre rose clair et rose foncé) avec nœud fleuri */}
        <div className="relative pt-3">
          <NoeudFleur className="pointer-events-none absolute -top-0.5 left-1/2 z-20 h-8 w-20 -translate-x-1/2 drop-shadow-[0_4px_8px_rgba(88,17,39,0.22)]" />
          <section className="relative isolate overflow-hidden rounded-[26px] border border-[#E296A9] bg-[linear-gradient(125deg,#F3B8CA_0%,#E28FA8_50%,#C96989_100%)] p-6 pt-7 text-[#2D0D18] shadow-[0_24px_54px_-22px_rgba(126,30,60,0.28),inset_0_1px_0_rgba(255,255,255,0.6)] sm:rounded-[34px] sm:p-9 sm:pt-10">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-14 -top-14 -z-10 size-56 rounded-full bg-white/25 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-16 left-6 -z-10 size-56 rounded-full bg-[#FCE8EE]/35 blur-3xl"
            />

            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#581127]">
              <PackageCheck className="size-3.5 text-[#581127]" />
              Suivi de colis · Boutique &amp; {SERVICES_ET}
            </p>

            <h1 className="mt-2.5 text-balance font-serif text-[28px] leading-[1.1] text-[#2D0D18] sm:text-[42px]">
              Où en est ma commande ?
            </h1>

            <p className="mt-3 max-w-xl text-[14.5px] leading-relaxed text-[#2D0D18] sm:text-[15.5px]">
              Saisissez votre référence (<strong className="font-semibold text-[#581127]">CMD-…</strong> ou{' '}
              <strong className="font-semibold text-[#581127]">SHEIN-…</strong>) et votre numéro WhatsApp
              pour suivre chaque étape en temps réel.
            </p>
          </section>
        </div>

        {/* Scène animée 3D : mise en carton, chargement dans la voiture qui décolle et disparaît */}
        <SceneLivraison3D />

        {/* Formulaire de recherche */}
        <form
          onSubmit={submit}
          className="rounded-[26px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_14px_34px_-16px_rgba(88,17,39,0.12)] sm:p-7"
        >
          <div className="grid gap-x-5 sm:grid-cols-2">
            <FormRow>
              <Label htmlFor="reference">Numéro de commande</Label>
              <Input
                id="reference"
                value={reference}
                onChange={(e) => {
                  setReference(e.target.value);
                  setErrors((prev) => ({ ...prev, reference: undefined }));
                }}
                placeholder="CMD-2026-00001"
                autoCapitalize="characters"
                error={errors.reference}
              />
              <ErrorText>{errors.reference}</ErrorText>
            </FormRow>
            <FormRow>
              <Label htmlFor="track-phone">Numéro WhatsApp</Label>
              <Input
                id="track-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder="77 123 45 67"
                error={errors.phone}
              />
              <ErrorText>{errors.phone}</ErrorText>
            </FormRow>
          </div>

          {recent.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-[#FAF3F4] px-3.5 py-2.5">
              <span className="text-[12px] font-medium text-[#8A6470]">Récentes sur cet appareil :</span>
              {recent.map((ref) => (
                <button
                  key={ref}
                  type="button"
                  onClick={() => setReference(ref)}
                  className="press cursor-pointer rounded-full border border-[#F4C7D3] bg-white px-3 py-1 text-[12px] font-semibold tabular-nums text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FCE8EE]"
                >
                  {ref}
                </button>
              ))}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="button-3d-rose-fonce flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[13.5px] font-bold uppercase tracking-wider text-white shadow-md disabled:opacity-60"
          >
            <Search className="size-4" />
            <span>{loading ? 'Recherche en cours…' : 'Consulter le suivi'}</span>
          </button>
        </form>

        {notFound && (
          <div className="animate-fade rounded-[24px] border border-[#F4C7D3] bg-white p-6 shadow-xs">
            <p className="font-serif text-[19px] font-semibold text-[#581127]">
              Aucune commande trouvée
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-[#541225]/85">
              Vérifiez la référence et le numéro WhatsApp saisi. Si vous avez commandé directement par
              message privé plutôt que sur le site, écrivez-nous sur WhatsApp pour connaître son avancée.
            </p>
            <WhatsAppLink
              message={buildTrackingMessage(reference.trim().toUpperCase())}
              className="mt-4 h-11 w-auto px-6 text-[13.5px]"
            >
              Vérifier sur WhatsApp
            </WhatsAppLink>
          </div>
        )}

        {result?.kind === 'order' && (
          <ResultCard
            title={result.data.orderNumber}
            createdAt={result.data.createdAt}
            rows={[
              [
                'Montant',
                `${formatFcfa(result.data.total)}${result.data.deliveryFee === null ? ' + livraison' : ''}`,
              ],
              ...(result.data.serviceFee > 0
                ? [['Frais de traitement', formatFcfa(result.data.serviceFee)] as [string, string]]
                : []),
              ['Livraison', result.data.deliveryLabel],
              [
                'Paiement',
                `${result.data.paymentMethodLabel} — ${PAYMENT_STATUS_LABEL[result.data.paymentStatus]}`,
              ],
            ]}
          >
            <StatusTimeline
              steps={ORDER_STEPS}
              currentId={result.data.orderStatus}
              cancelled={result.data.orderStatus === 'cancelled'}
            />
          </ResultCard>
        )}

        {result?.kind === 'shein' && (
          <ResultCard
            title={result.data.requestNumber}
            createdAt={result.data.createdAt}
            rows={[
              ['Articles', String(result.data.items.length)],
              [
                'Montant confirmé',
                result.data.quotedTotal === null
                  ? 'En cours de vérification'
                  : formatFcfa(result.data.quotedTotal),
              ],
              ['Étape actuelle', SHEIN_STATUS_LABEL[result.data.status]],
            ]}
          >
            <StatusTimeline
              steps={SHEIN_STEPS}
              currentId={result.data.status}
              cancelled={result.data.status === 'cancelled'}
            />

            {result.data.quotedTotal === null && result.data.quote && (
              <div className="mt-6">
                <QuoteSummary quote={result.data.quote} title="Estimation en attente de validation" />
              </div>
            )}
          </ResultCard>
        )}

        {!result && !notFound && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#F4C7D3]/60 bg-white/85 px-5 py-4 text-[13px] leading-relaxed text-[#541225]/85">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
            <div>
              <p className="font-semibold text-[#581127]">Suivi mis à jour par notre équipe</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[#8A6470]">
                <PackageSearch className="size-3.5 shrink-0" />
                Chaque étape affichée correspond à l’état réel de votre colis jusqu’à la remise.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultCard({
  title,
  createdAt,
  rows,
  children,
}: {
  title: string;
  createdAt: string;
  rows: Array<[string, string]>;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-fade rounded-[26px] border border-[#F4C7D3]/80 bg-white p-6 shadow-[0_14px_34px_-16px_rgba(88,17,39,0.12)] sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="eyebrow">Commande trouvée</p>
          <h2 className="mt-1 font-display text-[26px] font-medium text-[#2D0D18]">{title}</h2>
        </div>
        <p className="text-[12.5px] tabular-nums text-[#8A6470]">
          Créée le {formatDateTime(createdAt)}
        </p>
      </div>

      <dl className="mt-5 space-y-2.5 border-y border-[#F4C7D3]/60 py-4 text-[14px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-[#8A6470]">{label}</dt>
            <dd className="text-right font-medium tabular-nums text-[#2D0D18]">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">{children}</div>
    </div>
  );
}
