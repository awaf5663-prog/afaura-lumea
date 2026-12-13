import { useMemo, useState } from 'react';
import { ArrowRight, FileText, MessageCircle, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { AmountField } from '@/src/components/admin/AmountField';
import { CoordonneesEditor } from '@/src/components/admin/CoordonneesEditor';
import { ExportButton } from '@/src/components/admin/ExportButton';
import { Badge } from '@/src/components/ui/Badge';
import { Select } from '@/src/components/ui/Field';
import { useToast } from '@/src/hooks/useToast';
import { useTrash } from '@/src/hooks/useTrash';
import { TrashBar } from '@/src/components/admin/TrashBar';
import { sansAccent } from '@/src/components/admin/FiltreListe';
import { cn } from '@/src/lib/cn';
import { formatDateTime, formatFcfa, prettyPhone } from '@/src/lib/format';
import { ORDER_STATUS_LABEL, ORDER_STEPS, PAYMENT_STATUS_LABEL, nextOrderStatus } from '@/src/lib/orderStatus';
import { DELIVERY_ZONES, PAYMENT_METHODS, SITE_URL } from '@/src/config/site';
import { buildStatusMessage, isWhatsappConfigured, whatsappLink } from '@/src/lib/whatsapp';
import { ordersCsv } from '@/src/lib/exportCsv';
import { db } from '@/src/services';
import type { Order, OrderStatus, PaymentStatus, Product } from '@/src/types';

const STATUS_FILTER_PILLS: Array<{ id: 'toutes' | OrderStatus; label: string }> = [
  { id: 'toutes', label: 'Tous' },
  { id: 'received', label: 'En attente' },
  { id: 'payment_confirmed', label: 'Confirmée' },
  { id: 'grouped', label: 'En préparation' },
  { id: 'in_transit', label: 'Expédiée' },
  { id: 'delivered', label: 'Livrée' },
  { id: 'cancelled', label: 'Annulée' },
];

export function AdminOrders({
  orders,
  products = [],
  reload,
  onOpenDocuments,
  newSince = '',
}: {
  orders: Order[];
  products?: Product[];
  reload: () => Promise<void>;
  onOpenDocuments?: () => void;
  /** Date de la dernière visite : les commandes arrivées après sont signalées. */
  newSince?: string;
}) {
  const { notify } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);

  const trash = useTrash({
    lignes: orders,
    nom: 'commande',
    mettreCorbeille: (ids, trashed) => db.updateOrdersTrash(ids, trashed),
    supprimer: (ids) => db.deleteOrders(ids),
    reload,
  });
  const nonFiltrees = trash.visibles;

  const [recherche, setRecherche] = useState('');
  const [etape, setEtape] = useState<'toutes' | OrderStatus>('toutes');

  const visibles = useMemo(() => {
    const terme = sansAccent(recherche.trim());
    return nonFiltrees.filter((o) => {
      if (etape !== 'toutes' && o.orderStatus !== etape) return false;
      if (!terme) return true;
      return sansAccent(`${o.orderNumber} ${o.customerName} ${o.phone}`).includes(terme);
    });
  }, [nonFiltrees, recherche, etape]);

  const patch = async (order: Order, changes: Parameters<typeof db.updateOrder>[1]) => {
    setBusy(order.id);
    try {
      await db.updateOrder(order.id, changes);
      await reload();
      notify('Commande mise à jour');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Mise à jour impossible.', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* En-tête Commandes Reçues */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-[26px] font-bold text-[#3D1220] sm:text-[30px]">
            {trash.vueCorbeille
              ? `Corbeille Commandes (${trash.nombreCorbeille})`
              : `Commandes Reçues (${nonFiltrees.length})`}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[#8a6470]">
            Gérez les commandes reçues via le site web, WhatsApp ou en boutique.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenDocuments && (
            <button
              type="button"
              onClick={onOpenDocuments}
              className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#581127] shadow-2xs transition-colors hover:bg-[#FCE8EE]"
            >
              <FileText className="size-3.5 text-[#7E1E3C]" />
              <span>+ Nouveau Devis / Facture</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold text-white"
          >
            <Plus className="size-4" />
            <span>Enregistrer une vente manuelle</span>
          </button>
          {visibles.length > 0 && (
            <ExportButton label="Exporter pour Excel" build={() => ordersCsv(visibles)} />
          )}
        </div>
      </div>

      {/* Barre Recherche + Filtres de Statut */}
      <div className="flex flex-col gap-3 rounded-[22px] border border-[#F4C7D3]/80 bg-white p-3.5 shadow-[0_10px_28px_-18px_rgba(126,30,60,0.12)] lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block flex-1">
          <span className="sr-only">Rechercher une commande</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8a6470]"
          />
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher par client, téléphone ou #ID..."
            className="h-10 w-full rounded-full border border-[#F4C7D3]/80 bg-[#FAF3F4]/70 pl-10 pr-4 text-[13.5px] text-[#3D1220] outline-none transition-colors placeholder:text-[#8a6470] focus:border-[#7E1E3C] focus:bg-white"
          />
        </label>

        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible lg:pb-0">
          {STATUS_FILTER_PILLS.map((pill) => {
            const active = etape === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setEtape(pill.id)}
                className={cn(
                  'press shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-all',
                  active
                    ? 'bg-[#581127] text-white shadow-xs'
                    : 'bg-[#FAF3F4] text-[#541225] hover:bg-[#FCE8EE]',
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      <TrashBar
        nom="commande"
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

      {visibles.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[24px] border border-[#F4C7D3]/80 bg-white px-6 py-16 text-center shadow-[0_12px_30px_-18px_rgba(126,30,60,0.12)]">
          <span className="grid size-14 place-items-center rounded-2xl border border-[#F4C7D3] bg-[#FFF8FA] text-[#E296A9]">
            <ShoppingBag className="size-7" strokeWidth={1.6} />
          </span>
          <h3 className="mt-4 font-serif text-[20px] font-bold text-[#3D1220]">
            {trash.vueCorbeille ? 'La corbeille est vide' : 'Aucune commande trouvée'}
          </h3>
          <p className="mt-1.5 max-w-md text-[13.5px] text-[#8a6470]">
            {trash.vueCorbeille
              ? 'Les commandes placées dans la corbeille apparaîtront ici.'
              : 'Les commandes passées par les clients sur le site catalogue apparaîtront immédiatement ici.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {visibles.map((order) => (
            <li
              key={order.id}
              className={cn(
                'rounded-[22px] border bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] transition-colors',
                newSince && order.createdAt > newSince ? 'border-[#7E1E3C]' : 'border-[#F4C7D3]/85',
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Sélectionner ${order.orderNumber}`}
                    className="mt-1.5 size-4 shrink-0 accent-[#7E1E3C]"
                    checked={trash.selection.includes(order.id)}
                    onChange={() => trash.basculer(order.id)}
                  />
                  <div>
                    <p className="font-serif text-[20px] font-bold text-[#3D1220]">
                      {order.orderNumber}
                      {newSince && order.createdAt > newSince && (
                        <span className="ml-2 align-middle rounded-full bg-[#7E1E3C] px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-white">
                          NOUVEAU
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#8a6470]">
                      {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[17px] font-semibold tabular-nums text-[#3D1220]">
                    {formatFcfa(order.total)}
                    {order.deliveryFee === null && (
                      <span className="text-[12px] font-normal text-stone"> + livraison</span>
                    )}
                  </p>
                  <Badge
                    tone={order.orderStatus === 'delivered' ? 'accent' : 'neutral'}
                    className="mt-1"
                  >
                    {ORDER_STATUS_LABEL[order.orderStatus]}
                  </Badge>
                </div>
              </div>

              <div className="mt-4 grid gap-4 border-t border-line pt-4 text-[13.5px] sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-[#3D1220]">{order.customerName}</p>
                  {isWhatsappConfigured(order.phone) ? (
                    <a
                      href={whatsappLink(
                        order.phone,
                        `Bonjour, au sujet de votre commande ${order.orderNumber}.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-mauve underline underline-offset-2"
                    >
                      {prettyPhone(order.phone)}
                    </a>
                  ) : (
                    <p className="text-stone">{order.phone}</p>
                  )}
                  <p className="mt-1 text-stone">
                    {order.deliveryLabel}
                    {order.address ? ` — ${order.address}, ${order.city}` : ''}
                  </p>
                  <p className="mt-1 text-stone">
                    {order.paymentMethodLabel} · {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                  </p>
                  {order.note && <p className="mt-2 italic text-stone">« {order.note} »</p>}
                </div>

                <ul className="space-y-1.5 text-stone">
                  {order.items.map((item, index) => (
                    <li key={index}>
                      {item.quantity} × {item.name}
                      {Object.keys(item.options).length > 0 && (
                        <span className="text-[12px]">
                          {' '}
                          (
                          {Object.entries(item.options)
                            .map(([k, v]) => `${k} : ${v}`)
                            .join(', ')}
                          )
                        </span>
                      )}{' '}
                      — {formatFcfa(item.unitPrice * item.quantity)}
                    </li>
                  ))}
                  {order.serviceFee > 0 && (
                    <li className="text-ink">
                      Frais de traitement — {formatFcfa(order.serviceFee)}
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-3">
                <label className="text-[12.5px] text-stone">
                  Statut de la commande
                  <Select
                    className="mt-1"
                    disabled={busy === order.id}
                    value={order.orderStatus}
                    onChange={(e) =>
                      void patch(order, { orderStatus: e.target.value as OrderStatus })
                    }
                  >
                    {Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </label>

                <label className="text-[12.5px] text-stone">
                  Paiement
                  <Select
                    className="mt-1"
                    disabled={busy === order.id}
                    value={order.paymentStatus}
                    onChange={(e) =>
                      void patch(order, { paymentStatus: e.target.value as PaymentStatus })
                    }
                  >
                    {Object.entries(PAYMENT_STATUS_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </label>

                <AmountField
                  label="Frais de livraison (FCFA)"
                  value={order.deliveryFee}
                  placeholder="À confirmer"
                  disabled={busy === order.id}
                  onSave={(value) => void patch(order, { deliveryFee: value })}
                  hint={
                    order.deliveryFee === null
                      ? "Renseignez les frais pour figer le total avant d'annoncer le montant."
                      : undefined
                  }
                />
              </div>

              <div className="mt-4 border-t border-line pt-4">
                <CoordonneesEditor
                  reference={`Commande ${order.orderNumber}`}
                  disabled={busy === order.id}
                  valeur={{
                    customerName: order.customerName,
                    phone: order.phone,
                    address: order.address,
                    city: order.city,
                    note: order.note,
                  }}
                  onSave={(c) => patch(order, c)}
                />
              </div>

              <OrderWorkflow order={order} busy={busy === order.id} patch={patch} />
            </li>
          ))}
        </ul>
      )}

      {manualOpen && (
        <ManualSaleModal
          products={products}
          onClose={() => setManualOpen(false)}
          onCreated={async () => {
            setManualOpen(false);
            await reload();
          }}
        />
      )}
    </div>
  );
}

function ManualSaleModal({
  products,
  onClose,
  onCreated,
}: {
  products: Product[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const { notify } = useToast();
  const activeProducts = useMemo(
    () => products.filter((p) => p.status === 'active'),
    [products],
  );

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Saint-Louis');
  const [address, setAddress] = useState('En boutique / WhatsApp');
  const [productId, setProductId] = useState(activeProducts[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [optionText, setOptionText] = useState('');
  const [deliveryZoneId, setDeliveryZoneId] = useState(DELIVERY_ZONES[0]?.id ?? 'pickup');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]?.id ?? 'wave');
  const [markPaid, setMarkPaid] = useState(true);
  const [note, setNote] = useState('Vente enregistrée manuellement (WhatsApp / Boutique)');
  const [saving, setSaving] = useState(false);

  const selectedProduct = activeProducts.find((p) => p.id === productId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !selectedProduct) {
      notify('Renseignez le nom, le téléphone et l’article.', 'error');
      return;
    }
    setSaving(true);
    try {
      const options: Record<string, string> = {};
      if (optionText.trim()) {
        options['Précision'] = optionText.trim();
      } else if (selectedProduct.variants.length > 0) {
        selectedProduct.variants.forEach((v) => {
          const first = v.options.find((o) => !(v.soldOutOptions ?? []).includes(o));
          if (first) options[v.name] = first;
        });
      }

      const created = await db.createOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: address.trim() || city.trim(),
        city: city.trim() || 'Saint-Louis',
        note: note.trim() || undefined,
        deliveryZoneId,
        paymentMethod,
        promoCode: '',
        isStudent: false,
        items: [
          {
            productId: selectedProduct.id,
            quantity: Math.max(1, quantity),
            options,
          },
        ],
      });

      if (markPaid) {
        await db.updateOrder(created.id, {
          paymentStatus: 'confirmed',
          orderStatus: 'payment_confirmed',
        });
      }

      notify(`Vente manuelle ${created.orderNumber} enregistrée !`);
      await onCreated();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Enregistrer une vente manuelle"
    >
      <div className="animate-fade max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-[#F4C7D3] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#F4C7D3]/50 pb-4">
          <div>
            <h3 className="font-serif text-[22px] font-bold text-[#3D1220]">
              Enregistrer une vente manuelle
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#8a6470]">
              Pour les ventes conclues sur WhatsApp, Instagram ou directement en boutique.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="grid size-8 place-items-center rounded-full bg-[#FAF3F4] text-[#581127] hover:bg-[#FCE8EE]"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Nom de la cliente *</span>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex : Mariama Diop"
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Téléphone *</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="77 123 45 67"
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-2">
              <span className="text-[12px] font-semibold text-[#541225]">Article vendu *</span>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              >
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatFcfa(p.price)})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Quantité</span>
              <input
                type="number"
                min={1}
                max={99}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[12px] font-semibold text-[#541225]">
              Teinte / modèle choisi (facultatif)
            </span>
            <input
              type="text"
              value={optionText}
              onChange={(e) => setOptionText(e.target.value)}
              placeholder="Ex : Rose poudré, Taille L…"
              className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Ville</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Mode de livraison</span>
              <select
                value={deliveryZoneId}
                onChange={(e) => setDeliveryZoneId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              >
                {DELIVERY_ZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Moyen de paiement</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[#541225]">Adresse / Remarque</span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[12px] font-semibold text-[#541225]">Note interne</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[#F4C7D3] bg-[#FAF3F4]/70 px-3 text-[13.5px] outline-none focus:border-[#7E1E3C] focus:bg-white"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px] font-medium text-[#3D1220]">
            <input
              type="checkbox"
              checked={markPaid}
              onChange={(e) => setMarkPaid(e.target.checked)}
              className="size-4 accent-[#7E1E3C]"
            />
            <span>Marquer immédiatement le paiement comme confirmé (comptabilisé dans les Ventes Réelles)</span>
          </label>

          <div className="flex justify-end gap-2.5 border-t border-[#F4C7D3]/50 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="press cursor-pointer rounded-full border border-[#F4C7D3] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#581127]"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving || activeProducts.length === 0}
              className="button-3d-rose-fonce press cursor-pointer rounded-full px-6 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer la vente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OrderWorkflow({
  order,
  busy,
  patch,
}: {
  order: Order;
  busy: boolean;
  patch: (order: Order, changes: Parameters<typeof db.updateOrder>[1]) => Promise<void>;
}) {
  const stepIndex = ORDER_STEPS.findIndex((step) => step.id === order.orderStatus);
  const step = ORDER_STEPS[stepIndex];
  const next = nextOrderStatus(order.orderStatus);
  const nextStep = ORDER_STEPS.find((s) => s.id === next);
  const cancelled = order.orderStatus === 'cancelled';

  const message = step
    ? buildStatusMessage({
        reference: order.orderNumber,
        customerName: order.customerName,
        stepLabel: step.label,
        stepHint: step.hint,
        amount: order.deliveryFee === null ? null : formatFcfa(order.total),
        trackingUrl: `${SITE_URL}/suivi`,
      })
    : '';

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
      {stepIndex >= 0 && (
        <span className="text-[12px] text-stone">
          Étape {stepIndex + 1} sur {ORDER_STEPS.length}
        </span>
      )}

      {next && !cancelled && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void patch(order, { orderStatus: next })}
          className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Passer à « {nextStep?.label} »
          <ArrowRight className="size-3.5" />
        </button>
      )}

      {isWhatsappConfigured(order.phone) && step && (
        <a
          href={whatsappLink(order.phone, message)}
          target="_blank"
          rel="noopener noreferrer"
          className="press inline-flex items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-2.5 text-[12.5px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
        >
          <MessageCircle className="size-3.5 text-[#7E1E3C]" />
          Prévenir la cliente
        </a>
      )}
    </div>
  );
}
