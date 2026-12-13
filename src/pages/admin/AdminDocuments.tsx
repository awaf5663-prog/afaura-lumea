import { useMemo, useState } from 'react';
import { ExternalLink, Plus, Printer, Trash2 } from 'lucide-react';
import { DocumentCommercial } from '@/src/components/admin/DocumentCommercial';
import { Button } from '@/src/components/ui/Button';
import { Input, Label, Select } from '@/src/components/ui/Field';
import { useSettings } from '@/src/hooks/useSettings';
import { chiffrer, numeroDocument, totalDocument, type Document, type LigneDocument, type TypeDocument } from '@/src/lib/documents';
import { formatFcfa } from '@/src/lib/format';
import { uid } from '@/src/lib/orderNumber';
import type { SheinRequest } from '@/src/types';

const DEVISES = ['XOF', 'EUR', 'USD'];

const ligneVide = (): LigneDocument => ({
  id: uid(),
  lien: '',
  designation: '',
  quantite: 1,
  prixUnitaire: null,
  devise: 'EUR',
});

/**
 * ─────────────────────────────────────────────────────────────
 *  DEVIS & FACTURES
 * ─────────────────────────────────────────────────────────────
 *  La boutique colle les liens, relève les prix, et obtient un document
 *  à son en-tête, calculé avec SES taux et SA grille de frais.
 *
 *  POURQUOI LE PRIX SE SAISIT ET NE SE LIT PAS TOUT SEUL. Les fiches
 *  produit de SHEIN renvoient à un serveur une page de vérification
 *  anti-robot, sans prix. Même le jour où elle passerait, un prix lu de
 *  travers deviendrait un devis faux envoyé à une cliente — et un devis
 *  faux coûte plus cher que dix secondes de saisie.
 *
 *  LE PRIX À RELEVER EST LE PRIX BARRÉ OU NOIR, JAMAIS L'ORANGE. Le
 *  prix orange est une promotion : elle peut avoir disparu au moment de
 *  l'achat, et le devis ne tiendrait plus. C'est écrit sur le champ.
 */
export function AdminDocuments({ sheinRequests = [] }: { sheinRequests?: SheinRequest[] }) {
  const { settings } = useSettings();
  const pricing = settings?.pricing;

  const [doc, setDoc] = useState<Document>(() => ({
    type: 'devis',
    numero: numeroDocument('devis'),
    date: new Date().toISOString(),
    clientNom: '',
    clientTelephone: '',
    lignes: [ligneVide()],
    deliveryOptionId: '',
    note: '',
  }));

  const chiffrage = useMemo(
    () => (pricing ? chiffrer(doc, pricing) : null),
    [doc, pricing],
  );
  const total = chiffrage ? totalDocument(chiffrage) : null;

  if (!pricing) return null;

  const maj = (patch: Partial<Document>) => setDoc((d) => ({ ...d, ...patch }));
  const majLigne = (id: string, patch: Partial<LigneDocument>) =>
    setDoc((d) => ({ ...d, lignes: d.lignes.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));

  const changerType = (type: TypeDocument) =>
    maj({ type, numero: numeroDocument(type, new Date(doc.date)) });

  /** Reprendre une demande reçue par le site, au lieu de tout retaper. */
  const depuisDemande = (id: string) => {
    const r = sheinRequests.find((x) => x.id === id);
    if (!r) return;
    maj({
      clientNom: r.customerName,
      clientTelephone: r.phone,
      deliveryOptionId: r.deliveryOptionId || doc.deliveryOptionId,
      lignes: r.items.map((i) => ({
        id: uid(),
        lien: i.productUrl,
        designation: [i.reference, i.size, i.color].filter(Boolean).join(' · '),
        quantite: i.quantity || 1,
        prixUnitaire: i.priceAmount,
        devise: i.priceCurrency || 'EUR',
      })),
      note: `Demande ${r.requestNumber}`,
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-start">
      {/* ── La saisie ── */}
      <div className="min-w-0 sans-impression">
        <p className="eyebrow">Édition commerciale</p>
        <h2 className="mt-0.5 font-serif text-[26px] font-bold text-[#3D1220]">
          Devis &amp; factures
        </h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#8a6470]">
          Collez les liens, relevez les prix, imprimez. Les frais de traitement, la livraison et la
          conversion viennent de votre Tarification — jamais d'un calcul à part.
        </p>

        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)]">
          <div className="flex flex-wrap gap-2">
            {(['devis', 'facture'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => changerType(t)}
                className={`press cursor-pointer rounded-full px-4 py-2 text-[12.5px] font-semibold capitalize transition-colors ${
                  doc.type === t
                    ? 'bg-[#7E1E3C] text-white shadow-xs'
                    : 'border border-[#F4C7D3] bg-[#FFF8FA] text-[#541225] hover:bg-[#FCE8EE]'
                }`}
              >
                {t}
              </button>
            ))}
            <span className="ml-auto self-center text-[12.5px] tabular-nums text-stone">
              {doc.numero}
            </span>
          </div>

          {sheinRequests.length > 0 && (
            <label className="mt-4 block text-[11.5px] text-stone">
              Partir d'une demande reçue
              <Select
                className="mt-1"
                defaultValue=""
                onChange={(e) => e.target.value && depuisDemande(e.target.value)}
              >
                <option value="">— saisie libre</option>
                {sheinRequests.slice(0, 40).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.requestNumber} · {r.customerName} · {r.items.length} article
                    {r.items.length > 1 ? 's' : ''}
                  </option>
                ))}
              </Select>
            </label>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-[11.5px] text-stone">
              Nom de la cliente
              <Input
                className="mt-1"
                value={doc.clientNom}
                onChange={(e) => maj({ clientNom: e.target.value })}
              />
            </label>
            <label className="text-[11.5px] text-stone">
              Téléphone
              <Input
                className="mt-1"
                value={doc.clientTelephone}
                onChange={(e) => maj({ clientTelephone: e.target.value })}
              />
            </label>
          </div>

          <label className="mt-3 block text-[11.5px] text-stone">
            Livraison
            <Select
              className="mt-1"
              value={doc.deliveryOptionId}
              onChange={(e) => maj({ deliveryOptionId: e.target.value })}
            >
              {pricing.deliveryOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
        </section>

        {/* ── Les articles ── */}
        <section className="mt-5 rounded-[22px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)]">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[18px]">Articles</h3>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => maj({ lignes: [...doc.lignes, ligneVide()] })}
            >
              <Plus className="size-4" /> Ligne
            </Button>
          </div>

          <p className="mt-2 rounded-[--radius-md] bg-[#FDF3F3] px-3.5 py-3 text-[12px] leading-relaxed text-[#8a2f2f]">
            <strong className="font-semibold">Relevez le prix barré ou noir — jamais l'orange.</strong>{' '}
            L'orange est une promotion : elle peut avoir disparu au moment de l'achat, et le devis
            ne tiendrait plus.
          </p>

          <ul className="mt-4 space-y-4">
            {doc.lignes.map((l, i) => (
              <li key={l.id} className="rounded-[--radius-md] border border-line bg-cream/40 p-3.5">
                <div className="flex items-start gap-2">
                  <span className="mt-2.5 text-[11px] tabular-nums text-stone">{i + 1}</span>
                  <label className="min-w-0 flex-1 text-[11.5px] text-stone">
                    Lien de l'article
                    <Input
                      className="mt-1"
                      placeholder="https://…"
                      value={l.lien}
                      onChange={(e) => majLigne(l.id, { lien: e.target.value })}
                    />
                  </label>
                  {l.lien && (
                    <a
                      href={l.lien}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Ouvrir le lien"
                      className="press mt-[18px] grid size-10 shrink-0 place-items-center rounded-full bg-white text-graphite"
                    >
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    aria-label="Retirer la ligne"
                    onClick={() => maj({ lignes: doc.lignes.filter((x) => x.id !== l.id) })}
                    className="press mt-[18px] grid size-10 shrink-0 place-items-center rounded-full bg-cream text-[#8a2f2f]"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-[1.6fr_auto_auto_auto]">
                  <label className="text-[11.5px] text-stone">
                    Désignation
                    <Input
                      className="mt-1"
                      placeholder="Robe, taille M, noir"
                      value={l.designation}
                      onChange={(e) => majLigne(l.id, { designation: e.target.value })}
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    Qté
                    <Input
                      className="mt-1 w-20"
                      type="number"
                      min={1}
                      value={l.quantite}
                      onChange={(e) => majLigne(l.id, { quantite: Number(e.target.value) || 1 })}
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    Prix habituel
                    <Input
                      className="mt-1 w-28"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="barré / noir"
                      value={l.prixUnitaire ?? ''}
                      onChange={(e) =>
                        majLigne(l.id, {
                          prixUnitaire: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="text-[11.5px] text-stone">
                    Devise
                    <Select
                      className="mt-1 w-24"
                      value={l.devise}
                      onChange={(e) => majLigne(l.id, { devise: e.target.value })}
                    >
                      {DEVISES.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </Select>
                  </label>
                </div>
              </li>
            ))}
          </ul>

          <label className="mt-4 block text-[11.5px] text-stone">
            Note sur le document (facultative)
            <Input
              className="mt-1"
              value={doc.note}
              onChange={(e) => maj({ note: e.target.value })}
            />
          </label>
        </section>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="button" icon={<Printer className="size-4" />} onClick={() => window.print()}>
            Imprimer / Enregistrer en PDF
          </Button>
          <span className="text-[13px] tabular-nums text-graphite">
            {total === null ? (
              <span className="text-stone">Total à confirmer</span>
            ) : (
              <>
                Total <strong className="font-semibold text-ink">{formatFcfa(total)}</strong>
              </>
            )}
          </span>
        </div>
      </div>

      {/* ── L'aperçu, qui EST le document imprimé ── */}
      <div className="min-w-0">
        <p className="sans-impression mb-2 text-[11px] uppercase tracking-[0.14em] text-stone">
          Aperçu — c'est exactement ce qui s'imprime
        </p>
        <div className="overflow-hidden rounded-[--radius-lg] border border-line shadow-sm">
          <DocumentCommercial doc={doc} />
        </div>
      </div>
    </div>
  );
}
