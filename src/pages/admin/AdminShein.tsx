import { useMemo, useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { AmountField } from '@/src/components/admin/AmountField';
import { CoordonneesEditor } from '@/src/components/admin/CoordonneesEditor';
import { ExportButton } from '@/src/components/admin/ExportButton';
import { FiltreListe, sansAccent } from '@/src/components/admin/FiltreListe';
import { Badge } from '@/src/components/ui/Badge';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Select } from '@/src/components/ui/Field';
import { useToast } from '@/src/hooks/useToast';
import { useTrash } from '@/src/hooks/useTrash';
import { TrashBar } from '@/src/components/admin/TrashBar';
import { cn } from '@/src/lib/cn';
import { formatDateTime, formatFcfa, prettyPhone } from '@/src/lib/format';
import { SHEIN_STATUS_LABEL, SHEIN_STEPS, nextSheinStatus } from '@/src/lib/orderStatus';
import { SITE_URL } from '@/src/config/site';
import { buildStatusMessage, isWhatsappConfigured, whatsappLink } from '@/src/lib/whatsapp';
import { sheinCsv } from '@/src/lib/exportCsv';
import { db } from '@/src/services';
import type { Grouping, SheinRequest, SheinStatus } from '@/src/types';

type FiltreDemande = 'toutes' | 'a_chiffrer' | 'en_cours' | 'terminees';

const FILTRES: ReadonlyArray<{ id: FiltreDemande; label: string }> = [
  { id: 'toutes', label: 'Toutes' },
  { id: 'a_chiffrer', label: 'À chiffrer' },
  { id: 'en_cours', label: 'En cours' },
  { id: 'terminees', label: 'Terminées' },
];

const PLATFORM_LABEL: Record<NonNullable<SheinRequest['platform']>, string> = {
  shein: 'SHEIN',
  alibaba: 'ALIBABA',
  temu: 'TEMU',
  '1688': '1688',
  amazon: 'AMAZON',
  mixed: 'Multi-boutiques',
};

function correspondFiltre(request: SheinRequest, filtre: FiltreDemande): boolean {
  switch (filtre) {
    case 'a_chiffrer':
      return request.status === 'received';
    case 'en_cours':
      return ['quoted', 'payment_confirmed', 'grouped', 'in_transit', 'arrived', 'ready'].includes(
        request.status,
      );
    case 'terminees':
      return request.status === 'delivered' || request.status === 'cancelled';
    default:
      return true;
  }
}

export function AdminShein({
  requests,
  reload,
  groupings = [],
  newSince = '',
}: {
  requests: SheinRequest[];
  reload: () => Promise<void>;
  groupings?: Grouping[];
  /** Date de la dernière visite : les demandes arrivées après sont signalées. */
  newSince?: string;
}) {
  const { notify } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<FiltreDemande>('toutes');

  const trash = useTrash({
    lignes: requests,
    nom: 'demande',
    mettreCorbeille: (ids, trashed) => db.updateSheinTrash(ids, trashed),
    supprimer: (ids) => db.deleteSheinRequests(ids),
    reload,
  });
  const visibles = trash.visibles;

  const comptes = useMemo(() => {
    const c: Record<string, number> = {};
    for (const f of FILTRES) c[f.id] = visibles.filter((r) => correspondFiltre(r, f.id)).length;
    return c;
  }, [visibles]);

  const affichees = useMemo(() => {
    const q = sansAccent(recherche.trim());
    return visibles.filter((r) => {
      if (!correspondFiltre(r, filtre)) return false;
      if (!q) return true;
      return (
        sansAccent(r.requestNumber).includes(q) ||
        sansAccent(r.customerName).includes(q) ||
        sansAccent(r.phone).includes(q) ||
        sansAccent(r.city ?? '').includes(q) ||
        sansAccent(r.note ?? '').includes(q) ||
        sansAccent(r.platform ?? '').includes(q)
      );
    });
  }, [visibles, filtre, recherche]);

  const patch = async (request: SheinRequest, changes: Parameters<typeof db.updateSheinRequest>[1]) => {
    setBusy(request.id);
    try {
      await db.updateSheinRequest(request.id, changes);
      await reload();
      notify('Demande mise à jour');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Mise à jour impossible.', 'error');
    } finally {
      setBusy(null);
    }
  };

  if (requests.length === 0) {
    return (
      <EmptyState
        title="Aucune demande de groupage"
        description="Les demandes envoyées via le formulaire apparaissent ici, avec les liens et les captures."
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Services · Groupages</p>
          <h2 className="mt-0.5 font-serif text-[26px] font-bold text-[#3D1220]">
            {trash.vueCorbeille ? 'Corbeille' : 'Demandes de groupage'} ({visibles.length})
          </h2>
        </div>
        <ExportButton label="Exporter pour Excel" build={() => sheinCsv(affichees)} />
      </div>

      <TrashBar
        nom="demande"
        vueCorbeille={trash.vueCorbeille}
        onChangerVue={trash.changerVue}
        nombreCorbeille={trash.nombreCorbeille}
        selection={trash.selection}
        total={visibles.length}
        onToutSelectionner={trash.toutSelectionner}
        onEffacerSelection={trash.effacerSelection}
        onMettreCorbeille={trash.mettreALaCorbeille}
        onRestaurer={trash.restaurer}
        onSupprimer={trash.supprimerDefinitivement}
        occupe={trash.occupe}
      />

      {visibles.length > 0 && (
        <FiltreListe
          recherche={recherche}
          onRecherche={setRecherche}
          placeholder="Chercher par numéro, cliente, ville, téléphone ou plateforme…"
          filtres={FILTRES}
          filtre={filtre}
          onFiltre={setFiltre}
          comptes={comptes}
          resultat={
            recherche.trim() || filtre !== 'toutes'
              ? `${affichees.length} demande${affichees.length > 1 ? 's' : ''} sur ${visibles.length}`
              : undefined
          }
        />
      )}

      {visibles.length === 0 && (
        <p className="mt-8 text-[13.5px] text-stone">
          {trash.vueCorbeille
            ? 'La corbeille est vide.'
            : 'Aucune demande en cours. Regardez dans la corbeille si vous en cherchez une.'}
        </p>
      )}

      {visibles.length > 0 && affichees.length === 0 && (
        <p className="mt-8 text-[13.5px] text-stone">Aucune demande ne correspond à cette recherche.</p>
      )}

      <ul className="mt-6 space-y-4">
        {affichees.map((request) => (
          <li
            key={request.id}
            className={cn(
              'rounded-[22px] border bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] transition-colors',
              newSince && request.createdAt > newSince ? 'border-[#7E1E3C]' : 'border-[#F4C7D3]/85',
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  aria-label={`Sélectionner ${request.requestNumber}`}
                  className="mt-1.5 size-4 shrink-0 accent-[#7E1E3C]"
                  checked={trash.selection.includes(request.id)}
                  onChange={() => trash.basculer(request.id)}
                />
                <div>
                <p className="font-serif text-[20px] font-bold text-[#3D1220]">
                  {request.requestNumber}
                  {newSince && request.createdAt > newSince && (
                    <span className="ml-2 align-middle rounded-full bg-[#7E1E3C] px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-white">
                      NOUVEAU
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[#8a6470]">{formatDateTime(request.createdAt)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {request.platform && (
                  <Badge tone="accent">{PLATFORM_LABEL[request.platform]}</Badge>
                )}
                {(request.platform === 'alibaba' ||
                  request.platform === 'temu' ||
                  request.platform === '1688' ||
                  request.platform === 'mixed') &&
                  request.alibabaTransitMode && (
                    <Badge tone="neutral">
                      {request.platform === 'temu'
                        ? request.alibabaTransitMode === 'temu_express'
                          ? 'TEMU Express (12 500 F/kg)'
                          : request.alibabaTransitMode === 'fret_maritime'
                            ? 'Voie maritime (10 500 F/kg)'
                            : 'Voie aérienne (10 000 F/kg)'
                        : request.alibabaTransitMode === 'express_avion'
                          ? 'Fret Aérien'
                          : request.alibabaTransitMode === 'alibaba_express'
                            ? 'Alibaba Express'
                            : 'Fret Maritime'}
                    </Badge>
                  )}
                <Badge tone="neutral">{SHEIN_STATUS_LABEL[request.status]}</Badge>
                <Badge tone={request.groupingId ? 'accent' : 'neutral'}>
                  {groupings.find((g) => g.id === request.groupingId)?.reference ?? 'Sans groupage'}
                </Badge>
              </div>
            </div>

            <div className="mt-4 border-t border-line pt-4 text-[13.5px]">
              <p className="font-medium">{request.customerName}</p>
              {isWhatsappConfigured(request.phone) ? (
                <a
                  href={whatsappLink(
                    request.phone,
                    `Bonjour, au sujet de votre demande ${request.requestNumber}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-mauve underline underline-offset-2"
                >
                  {prettyPhone(request.phone)}
                </a>
              ) : (
                <p className="text-stone">{request.phone}</p>
              )}
              {request.city && <p className="mt-1 text-stone">Ville : {request.city}</p>}
              {request.currencyAmount != null && request.currencyAmount > 0 && (
                <p className="mt-1 text-stone">
                  Panier déclaré : {request.currencyAmount} $ USD
                  {request.usdRateApplied ? ` (taux 1$ = ${request.usdRateApplied} F)` : ''}
                </p>
              )}
              {request.note && <p className="mt-2 italic text-stone">« {request.note} »</p>}
            </div>

            <ul className="mt-4 space-y-3 border-t border-line pt-4">
              {request.items.map((item, index) => (
                <li key={index} className="flex gap-3 text-[13px]">
                  {item.screenshotData && (
                    <a href={item.screenshotData} target="_blank" rel="noopener noreferrer">
                      <img
                        src={item.screenshotData}
                        alt=""
                        className="size-16 rounded-[--radius-xs] object-cover"
                      />
                    </a>
                  )}
                  <div className="min-w-0">
                    <p className="font-medium">{item.reference || `Article ${index + 1}`}</p>
                    <p className="text-stone">
                      {[
                        item.size && `Taille ${item.size}`,
                        item.color && `Couleur ${item.color}`,
                        `Qté ${item.quantity}`,
                        item.displayedPrice && `Prix affiché : ${item.displayedPrice}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {item.productUrl && (
                      <a
                        href={item.productUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="block truncate text-[12px] text-mauve underline underline-offset-2"
                      >
                        {item.productUrl}
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {request.quote && (
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line pt-4 text-[12.5px] sm:grid-cols-4">
                <QuoteStat label="Articles déclarés" value={request.quote.itemsSubtotal} />
                <QuoteStat label="Frais de traitement" value={request.quote.serviceFee} />
                <QuoteStat label={request.quote.deliveryLabel || 'Livraison'} value={request.quote.deliveryFee} />
                <QuoteStat label="Total estimé" value={request.quote.total} emphasis />
              </dl>
            )}

            <div className="mt-4 border-t border-line pt-4">
              <CoordonneesEditor
                reference={`Demande ${request.requestNumber}`}
                avecAdresse={false}
                avecVille
                disabled={busy === request.id}
                valeur={{
                  customerName: request.customerName,
                  phone: request.phone,
                  city: request.city,
                  note: request.note,
                }}
                onSave={(c) =>
                  patch(request, {
                    customerName: c.customerName,
                    phone: c.phone,
                    city: c.city,
                    note: c.note,
                  })
                }
              />
            </div>

            <Workflow request={request} busy={busy === request.id} patch={patch} />
          </li>
        ))}
      </ul>
    </div>
  );
}


/**
 * Le parcours d'une demande, du côté de la boutique.
 *
 * Le site n'avance jamais tout seul : c'est ici qu'on enregistre le montant
 * annoncé sur WhatsApp puis qu'on fait passer la demande d'une étape à la
 * suivante. La page de suivi de la cliente lit exactement cet état.
 */
function Workflow({
  request,
  busy,
  patch,
}: {
  request: SheinRequest;
  busy: boolean;
  patch: (
    request: SheinRequest,
    changes: Parameters<typeof db.updateSheinRequest>[1],
  ) => Promise<void>;
}) {
  const stepIndex = SHEIN_STEPS.findIndex((step) => step.id === request.status);
  const step = SHEIN_STEPS[stepIndex];
  const next = nextSheinStatus(request.status);
  const nextStep = SHEIN_STEPS.find((s) => s.id === next);
  const cancelled = request.status === 'cancelled';

  // On ne propose « Montant confirmé » qu'une fois le montant réellement saisi :
  // annoncer l'étape sans le chiffre ne veut rien dire pour la cliente.
  const blockedByAmount = next === 'quoted' && request.quotedTotal === null;

  const message = step
    ? buildStatusMessage({
        reference: request.requestNumber,
        customerName: request.customerName,
        stepLabel: step.label,
        stepHint: step.hint,
        amount: request.quotedTotal === null ? null : formatFcfa(request.quotedTotal),
        trackingUrl: `${SITE_URL}/suivi`,
      })
    : '';

  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <AmountField
          label="Montant confirmé (FCFA)"
          value={request.quotedTotal}
          placeholder="Non communiqué"
          disabled={busy}
          onSave={(value) => void patch(request, { quotedTotal: value })}
          hint={
            request.quotedTotal === null
              ? 'À renseigner après vérification des articles.'
              : `Annoncé à la cliente : ${formatFcfa(request.quotedTotal)}`
          }
        />

        <label className="text-[12.5px] text-stone">
          Étape {stepIndex >= 0 && `(${stepIndex + 1} sur ${SHEIN_STEPS.length})`}
          <Select
            className="mt-1"
            disabled={busy}
            value={request.status}
            onChange={(e) => void patch(request, { status: e.target.value as SheinStatus })}
          >
            {Object.entries(SHEIN_STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {next && !cancelled && (
          <button
            type="button"
            disabled={busy || blockedByAmount}
            onClick={() => void patch(request, { status: next })}
            className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Passer à « {nextStep?.label} »
            <ArrowRight className="size-3.5" />
          </button>
        )}

        {isWhatsappConfigured(request.phone) && step && (
          <a
            href={whatsappLink(request.phone, message)}
            target="_blank"
            rel="noopener noreferrer"
            className="press inline-flex items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-2.5 text-[12.5px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
          >
            <MessageCircle className="size-3.5 text-[#7E1E3C]" />
            Prévenir la cliente
          </a>
        )}
      </div>

      {blockedByAmount && (
        <p className="mt-2 text-[12px] text-stone">
          Renseignez d'abord le montant : c'est lui que la cliente attend à cette étape.
        </p>
      )}

      {!next && !cancelled && (
        <p className="mt-2 text-[12px] text-stone">Dernière étape du parcours.</p>
      )}

      <p className="mt-3 text-[12px] leading-relaxed text-stone">
        La cliente ne reçoit rien automatiquement : le site enregistre l'étape, et « Prévenir la
        cliente » ouvre WhatsApp avec le message déjà écrit. Elle retrouve la même étape sur la page
        Suivi avec son numéro et son téléphone.
      </p>
    </div>
  );
}

function QuoteStat({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: number | null;
  emphasis?: boolean;
}) {
  return (
    <div>
      <dt className="text-[10.5px] uppercase tracking-[0.1em] text-stone">{label}</dt>
      <dd className={emphasis ? 'mt-0.5 font-medium tabular-nums' : 'mt-0.5 tabular-nums'}>
        {value === null ? <span className="text-stone">à confirmer</span> : formatFcfa(value)}
      </dd>
    </div>
  );
}
