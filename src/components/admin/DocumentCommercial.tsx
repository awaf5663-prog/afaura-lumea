import symbole from '@/src/assets/brand/logo-afaura.webp';
import { BRAND, CONTACT_EMAIL } from '@/src/config/site';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { formatFcfa, prettyPhone } from '@/src/lib/format';
import { chiffrer, totalDocument, type Document } from '@/src/lib/documents';

/**
 * ─────────────────────────────────────────────────────────────
 *  LE DOCUMENT, TEL QU'IL S'IMPRIME
 * ─────────────────────────────────────────────────────────────
 *  Un devis ou une facture à l'en-tête de la maison, que la boutique
 *  enregistre en PDF depuis son navigateur puis envoie sur WhatsApp.
 *
 *  CE QUI N'EST PAS SUR CE DOCUMENT, ET NE LE SERA PAS : la marge, le
 *  prix d'achat, le bénéfice. La cliente voit ce qu'elle paie, ligne
 *  par ligne, et rien de ce que la boutique gagne.
 *
 *  UN MONTANT MANQUANT NE DEVIENT JAMAIS UN CHIFFRE. Si une devise n'a
 *  pas de taux enregistré, ou si un tarif n'est pas réglé, la ligne dit
 *  « à confirmer » et le total porte la mention qui va avec. Un devis
 *  qui annonce un total faux coûte plus cher qu'un devis incomplet.
 */
export function DocumentCommercial({ doc }: { doc: Document }) {
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;

  const pricing = settings?.pricing;
  if (!pricing) return null;

  const c = chiffrer(doc, pricing);
  const total = totalDocument(c);
  const titre = doc.type === 'devis' ? 'DEVIS' : 'FACTURE';

  const jolieDate = new Date(doc.date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <article className="doc-imprimable mx-auto w-full max-w-[820px] bg-white p-8 text-ink sm:p-12">
      {/* ── En-tête ── */}
      <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-7">
        <div className="flex items-center gap-4">
          <img src={logo} alt="" className="size-16 shrink-0 object-contain" />
          <div>
            <p className="font-display text-[24px] font-semibold leading-tight">{BRAND.name}</p>
            <p className="mt-1 text-[12.5px] text-stone">{BRAND.city}</p>
            {whatsapp.number && (
              <p className="text-[12.5px] text-stone">WhatsApp {prettyPhone(whatsapp.number)}</p>
            )}
            {CONTACT_EMAIL && <p className="text-[12.5px] text-stone">{CONTACT_EMAIL}</p>}
          </div>
        </div>

        <div className="text-right">
          <p className="font-display text-[30px] font-semibold tracking-wide">{titre}</p>
          <p className="mt-1 text-[13px] tabular-nums text-graphite">{doc.numero}</p>
          <p className="text-[12.5px] text-stone">{jolieDate}</p>
        </div>
      </header>

      {/* ── Destinataire ── */}
      <section className="mt-7">
        <p className="text-[11px] uppercase tracking-[0.18em] text-stone">
          {doc.type === 'devis' ? 'Devis établi pour' : 'Facturé à'}
        </p>
        <p className="mt-1.5 text-[16px] font-medium">{doc.clientNom || '—'}</p>
        {doc.clientTelephone && (
          <p className="text-[13px] text-graphite">{prettyPhone(doc.clientTelephone)}</p>
        )}
      </section>

      {/* ── Les lignes ── */}
      <table className="mt-8 w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-y border-line text-left text-[11px] uppercase tracking-[0.12em] text-stone">
            <th className="py-2.5 pr-3 font-medium">Désignation</th>
            <th className="w-14 py-2.5 pr-3 text-right font-medium">Qté</th>
            <th className="w-28 py-2.5 pr-3 text-right font-medium">P.U.</th>
            <th className="w-32 py-2.5 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {c.lignes.map((l) => (
            <tr key={l.id} className="border-b border-line/70 align-top">
              <td className="py-3 pr-3">
                <span className="block">{l.designation || 'Article'}</span>
                {l.lien && (
                  <span className="mt-0.5 block break-all text-[11px] text-stone">{l.lien}</span>
                )}
              </td>
              <td className="py-3 pr-3 text-right tabular-nums">{l.quantite}</td>
              <td className="py-3 pr-3 text-right tabular-nums">
                {l.prixUnitaire === null ? (
                  <span className="text-stone">à confirmer</span>
                ) : (
                  <>
                    {l.prixUnitaire.toLocaleString('fr-FR')} {l.devise}
                    {l.prixFcfa !== null && l.devise !== 'XOF' && (
                      <span className="block text-[11px] text-stone">{formatFcfa(l.prixFcfa)}</span>
                    )}
                  </>
                )}
              </td>
              <td className="py-3 text-right tabular-nums">
                {l.totalFcfa === null ? (
                  <span className="text-stone">à confirmer</span>
                ) : (
                  formatFcfa(l.totalFcfa)
                )}
              </td>
            </tr>
          ))}
          {c.lignes.length === 0 && (
            <tr>
              <td colSpan={4} className="py-6 text-center text-[13px] text-stone">
                Aucune ligne.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* ── Totaux ── */}
      <section className="mt-6 flex justify-end">
        <dl className="w-full max-w-[330px] space-y-2 text-[13.5px]">
          <div className="flex justify-between gap-4">
            <dt className="text-graphite">Articles</dt>
            <dd className="tabular-nums">
              {c.lignes.some((l) => l.totalFcfa === null) ? (
                <span className="text-stone">partiel · {formatFcfa(c.sousTotal)}</span>
              ) : (
                formatFcfa(c.sousTotal)
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-graphite">Frais de traitement</dt>
            <dd className="tabular-nums">
              {c.quote.serviceFee === null ? (
                <span className="text-stone">à confirmer</span>
              ) : (
                formatFcfa(c.quote.serviceFee)
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-graphite">{c.quote.deliveryLabel}</dt>
            <dd className="tabular-nums">
              {c.quote.deliveryFee === null ? (
                <span className="text-stone">à confirmer</span>
              ) : c.quote.deliveryFee === 0 ? (
                'Gratuit'
              ) : (
                formatFcfa(c.quote.deliveryFee)
              )}
            </dd>
          </div>
          {!!c.quote.discount && c.quote.discount > 0 && (
            <div className="flex justify-between gap-4 text-emerald-800">
              <dt>Remise{c.quote.promotionLabel ? ` · ${c.quote.promotionLabel}` : ''}</dt>
              <dd className="tabular-nums">− {formatFcfa(c.quote.discount)}</dd>
            </div>
          )}

          <div className="mt-3 flex justify-between gap-4 border-t border-ink pt-3 text-[17px] font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">
              {total === null ? <span className="text-[14px] text-stone">à confirmer</span> : formatFcfa(total)}
            </dd>
          </div>
        </dl>
      </section>

      {/* ── Ce qu'il faut dire, et qu'on ne masque pas ── */}
      <footer className="mt-8 space-y-2.5 border-t border-line pt-6 text-[11.5px] leading-relaxed text-stone">
        {c.partiel && (
          <p className="font-medium text-[#8a2f2f]">
            Ce document est incomplet : certains montants ne sont pas encore arrêtés. Le total
            définitif vous est confirmé sur WhatsApp avant tout paiement.
          </p>
        )}
        {c.devisesSansTaux.length > 0 && (
          <p>
            Devise{c.devisesSansTaux.length > 1 ? 's' : ''} sans taux enregistré :{' '}
            {c.devisesSansTaux.join(', ')}. Le montant correspondant est confirmé séparément.
          </p>
        )}
        {doc.type === 'devis' && (
          <p>
            Devis indicatif, établi d'après les prix relevés ce jour. Les prix des boutiques
            d'origine peuvent changer : le montant est reconfirmé avant tout paiement.
          </p>
        )}
        {doc.note && <p className="text-graphite">{doc.note}</p>}
        <p>
          {BRAND.name} est un service indépendant de commande groupée. Nous ne sommes ni SHEIN ni un
          revendeur officiel de SHEIN.
        </p>
      </footer>
    </article>
  );
}
