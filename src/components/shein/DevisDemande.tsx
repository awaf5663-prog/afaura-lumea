import { jsPDF } from 'jspdf';
import { Download, FileText, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PLATEFORMES, type TransitOptionId } from '@/src/config/plateformes';
import { AMAZON_EUR_RATE, BRAND } from '@/src/config/site';
import { useWhatsapp } from '@/src/hooks/useSettings';
import { numeroDocument } from '@/src/lib/documents';
import { formatFcfa, prettyPhone } from '@/src/lib/format';
import { convertToFcfa } from '@/src/lib/pricing/quote';
import type { PricingConfig, Quote, SheinItem } from '@/src/types';

export type RequestPlatform = 'shein' | 'alibaba' | 'temu' | '1688' | 'amazon' | 'mixed';

interface DevisDemandeProps {
  quote: Quote | null;
  platform: RequestPlatform;
  transitMode: TransitOptionId;
  customerName: string;
  phone: string;
  city: string;
  items: SheinItem[];
  usdAmount: string;
  usdRate: number;
  basketCurrency?: 'USD' | 'EUR' | 'XOF';
  pricing: PricingConfig;
}

/** Normalise le texte pour Helvetica dans jsPDF (ISO-8859-1 sans espaces fines ni guillemets courbes). */
function pdfSafe(text: string): string {
  return text
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/[«»“”]/g, '"')
    .replace(/[—–−]/g, '-')
    .replace(/…/g, '...')
    .replace(/≈/g, '~');
}

function formatPdfFcfa(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'A confirmer';
  return pdfSafe(formatFcfa(value));
}

export function DevisDemande({
  quote,
  platform,
  transitMode,
  customerName,
  phone,
  city,
  items,
  usdAmount,
  usdRate,
  basketCurrency = 'USD',
  pricing,
}: DevisDemandeProps) {
  const whatsapp = useWhatsapp();
  const [downloading, setDownloading] = useState(false);

  const devisNumber = useMemo(() => numeroDocument('devis'), []);
  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }),
    [],
  );

  const filledItems = useMemo(
    () => items.filter((item) => item.productUrl.trim() || item.reference.trim() || item.priceAmount !== null),
    [items],
  );
  const displayItems = filledItems.length > 0 ? filledItems : items;
  const itemCount = displayItems.reduce((sum, i) => sum + Math.max(1, i.quantity), 0);

  const parsedBasket = parseFloat(usdAmount);
  const appliedGlobalRate =
    basketCurrency === 'XOF'
      ? 1
      : basketCurrency === 'EUR'
        ? platform === 'amazon'
          ? AMAZON_EUR_RATE
          : pricing.conversionRates?.EUR || 655.957
        : usdRate;
  const usdConvertedFcfa =
    Number.isFinite(parsedBasket) && parsedBasket > 0
      ? Math.round(parsedBasket * appliedGlobalRate)
      : null;

  /* Si les prix par article ne sont pas remplis mais que le total panier est saisi, on l'utilise dans le devis. */
  const effectiveSubtotal =
    quote?.itemsSubtotal !== null && quote?.itemsSubtotal !== undefined
      ? quote.itemsSubtotal
      : usdConvertedFcfa;

  const isWeightBased = platform === 'alibaba' || platform === 'temu' || platform === '1688';
  const isAmazon = platform === 'amazon';

  const platformSummary = useMemo(() => {
    if (platform === 'mixed') return 'Multi-boutiques';
    const info = PLATEFORMES.find((p) => p.id === platform);
    if (platform === 'alibaba' || platform === 'temu') {
      const mode = info?.modes?.find((m) => m.id === transitMode) ?? info?.modes?.[0];
      return `${info?.nom ?? platform.toUpperCase()} — ${mode?.label ?? 'Fret Aérien'}`;
    }
    if (platform === '1688') return '1688.com — Fret Aérien';
    if (platform === 'amazon') return 'Amazon — Validation panier';
    return 'SHEIN — Groupage Express';
  }, [platform, transitMode]);

  const transportKiloRate = useMemo(() => {
    if (platform === 'alibaba') {
      return transitMode === 'alibaba_express' ? 13000 : 8500;
    }
    if (platform === '1688') return 8500;
    if (platform === 'temu') {
      return transitMode === 'temu_express' ? 12500 : transitMode === 'fret_maritime' ? 10500 : 10000;
    }
    return null;
  }, [platform, transitMode]);

  const fallbackFixedFee =
    platform === 'temu' || platform === 'amazon'
      ? 1500
      : isWeightBased
        ? 1000
        : null;
  const serviceFeeValue = quote?.serviceFee ?? fallbackFixedFee;
  const deliveryFeeValue = quote?.deliveryFee ?? null;
  const discountValue = quote?.discount ?? 0;

  const computedTotal =
    (effectiveSubtotal ?? 0) + (serviceFeeValue ?? 0) + (deliveryFeeValue ?? 0) - discountValue;
  const hasMissingAmount =
    effectiveSubtotal === null ||
    serviceFeeValue === null ||
    deliveryFeeValue === null ||
    isWeightBased ||
    isAmazon;

  const downloadPdf = () => {
    setDownloading(true);
    try {
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageWidth = 210;
      const margin = 16;
      const contentWidth = pageWidth - margin * 2;
      let y = 16;

      /* Bandeau supérieur bordeaux */
      doc.setFillColor(88, 17, 39);
      doc.rect(0, 0, pageWidth, 32, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text(pdfSafe(BRAND.name.toUpperCase()), margin, 14);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(252, 232, 238);
      doc.text(
        pdfSafe(`${BRAND.city}${whatsapp.number ? `  |  WhatsApp ${prettyPhone(whatsapp.number)}` : ''}`),
        margin,
        21,
      );
      doc.text(pdfSafe('Service de commande groupée — Document estimatif'), margin, 26);

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('DEVIS ESTIMATIF', pageWidth - margin, 14, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.text(pdfSafe(`N° ${devisNumber}`), pageWidth - margin, 20.5, { align: 'right' });
      doc.text(pdfSafe(`Date : ${formattedDate}`), pageWidth - margin, 25.5, { align: 'right' });

      y = 42;

      /* Encadré Client & Service */
      doc.setFillColor(250, 243, 244);
      doc.setDrawColor(244, 199, 211);
      doc.roundedRect(margin, y, contentWidth, 26, 3, 3, 'FD');

      doc.setTextColor(126, 30, 60);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('CLIENT & DESTINATION', margin + 5, y + 6.5);
      doc.text('SERVICE & ACHEMINEMENT', margin + contentWidth / 2 + 2, y + 6.5);

      doc.setTextColor(45, 13, 24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text(pdfSafe(customerName.trim() || 'Client(e) a completer'), margin + 5, y + 13);
      doc.text(pdfSafe(platformSummary), margin + contentWidth / 2 + 2, y + 13);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(84, 18, 37);
      doc.text(
        pdfSafe(`Tel : ${phone.trim() ? prettyPhone(phone) : 'A completer'}  |  Ville : ${city}`),
        margin + 5,
        y + 19.5,
      );
      doc.text(
        pdfSafe(
          platform === 'amazon'
            ? `1 EUR = ${AMAZON_EUR_RATE} FCFA | Frais validation 1 500 F`
            : platform === 'shein'
              ? `Taux USD applique : 1 $ = ${usdRate} FCFA`
              : transportKiloRate
                ? `Transport au kilo : ${formatPdfFcfa(transportKiloRate)} / kg`
                : 'Tarif confirme avant paiement',
        ),
        margin + contentWidth / 2 + 2,
        y + 19.5,
      );

      y += 34;

      /* En-tête du tableau des articles */
      doc.setFillColor(252, 232, 238);
      doc.rect(margin, y, contentWidth, 8.5, 'F');
      doc.setTextColor(88, 17, 39);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('ARTICLE / REFERENCE', margin + 3, y + 5.7);
      doc.text('QTE', margin + 116, y + 5.7, { align: 'right' });
      doc.text('P.U.', margin + 144, y + 5.7, { align: 'right' });
      doc.text('TOTAL FCFA', pageWidth - margin - 3, y + 5.7, { align: 'right' });
      y += 10;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);

      displayItems.forEach((item, idx) => {
        if (y > 235) {
          doc.addPage();
          y = 20;
        }
        const title =
          item.reference.trim() ||
          (item.productUrl.trim() ? item.productUrl.trim().slice(0, 56) : `Article ${idx + 1}`);
        const specs = [
          item.size.trim() ? `Taille ${item.size.trim()}` : '',
          item.color.trim() ? `Couleur ${item.color.trim()}` : '',
        ]
          .filter(Boolean)
          .join(' - ');

        const qty = Math.max(1, item.quantity);
        const unitFcfa =
          item.priceAmount !== null
            ? convertToFcfa(item.priceAmount, item.priceCurrency, pricing)
            : null;
        const lineFcfa = unitFcfa !== null ? unitFcfa * qty : null;

        doc.setTextColor(45, 13, 24);
        doc.setFont('helvetica', 'bold');
        const wrappedTitle = doc.splitTextToSize(pdfSafe(title), 100);
        doc.text(wrappedTitle, margin + 3, y + 4);

        doc.setFont('helvetica', 'normal');
        doc.text(String(qty), margin + 116, y + 4, { align: 'right' });
        doc.text(
          item.priceAmount !== null
            ? pdfSafe(`${item.priceAmount.toLocaleString('fr-FR')} ${item.priceCurrency}`)
            : 'A conf.',
          margin + 144,
          y + 4,
          { align: 'right' },
        );
        doc.text(formatPdfFcfa(lineFcfa), pageWidth - margin - 3, y + 4, { align: 'right' });

        let rowHeight = Math.max(6, wrappedTitle.length * 4.2);
        if (specs) {
          doc.setFontSize(8);
          doc.setTextColor(110, 73, 86);
          doc.text(pdfSafe(specs), margin + 3, y + rowHeight + 2);
          doc.setFontSize(9);
          rowHeight += 4.5;
        }

        doc.setDrawColor(244, 199, 211);
        doc.line(margin, y + rowHeight + 2.5, pageWidth - margin, y + rowHeight + 2.5);
        y += rowHeight + 5;
      });

      if (usdConvertedFcfa !== null && quote?.itemsSubtotal === null) {
        doc.setFontSize(9);
        doc.setTextColor(84, 18, 37);
        const curSym = basketCurrency === 'EUR' ? 'EUR' : basketCurrency === 'XOF' ? 'FCFA' : '$ USD';
        doc.text(
          pdfSafe(
            `Panier global declare : ${parsedBasket} ${curSym} (~ ${formatPdfFcfa(usdConvertedFcfa)})`,
          ),
          margin + 3,
          y + 3,
        );
        y += 8;
      }

      y += 4;
      if (y > 225) {
        doc.addPage();
        y = 20;
      }

      /* Récapitulatif financier */
      const summaryX = margin + 62;
      const summaryW = contentWidth - 62;

      const drawRow = (label: string, val: string, bold = false) => {
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        doc.setFontSize(bold ? 11 : 9.5);
        doc.setTextColor(bold ? 88 : 74, bold ? 17 : 32, bold ? 39 : 48);
        doc.text(pdfSafe(label), summaryX, y);
        doc.text(pdfSafe(val), pageWidth - margin, y, { align: 'right' });
        y += bold ? 7.5 : 6;
      };

      drawRow(
        'Sous-total articles',
        effectiveSubtotal === null ? 'A confirmer' : formatPdfFcfa(effectiveSubtotal),
      );
      drawRow(
        platform === 'shein'
          ? 'Frais de traitement SHEIN'
          : platform === 'temu' || platform === 'amazon'
            ? 'Frais de validation fixes'
            : 'Frais de service fixes',
        quote?.promotionLabel && serviceFeeValue === 0
          ? 'Offerts'
          : formatPdfFcfa(serviceFeeValue),
      );
      if (transportKiloRate !== null) {
        drawRow(
          'Transport au poids',
          `${formatPdfFcfa(transportKiloRate)}/kg (a la pesee)`,
        );
      }
      if (isAmazon) {
        drawRow('Import & livraison Amazon', 'Selon valeur du panier');
      }
      drawRow(
        quote?.deliveryLabel || 'Livraison',
        quote?.promotionLabel && quote?.deliveryFeeBeforePromotion
          ? `Offerte (${formatPdfFcfa(quote.deliveryFeeBeforePromotion)})`
          : deliveryFeeValue === 0
            ? 'Gratuit'
            : formatPdfFcfa(deliveryFeeValue),
      );
      if (discountValue > 0) {
        drawRow(
          `Remise${quote?.promotionLabel ? ` (${quote.promotionLabel})` : ''}`,
          `- ${formatPdfFcfa(discountValue)}`,
        );
      }

      doc.setDrawColor(88, 17, 39);
      doc.setLineWidth(0.5);
      doc.line(summaryX, y - 1.5, pageWidth - margin, y - 1.5);
      y += 4;

      drawRow(
        'TOTAL ESTIME',
        `${formatPdfFcfa(computedTotal)}${hasMissingAmount ? ' (+ a conf.)' : ''}`,
        true,
      );

      /* Pied de page / Mention devis vs facture */
      y += 6;
      doc.setFillColor(250, 243, 244);
      doc.roundedRect(margin, y, contentWidth, 24, 2.5, 2.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(126, 30, 60);
      doc.text('IMPORTANT — DOCUMENT DE DEVIS ESTIMATIF', margin + 4, y + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(84, 18, 37);
      const notice = doc.splitTextToSize(
        pdfSafe(
          "Ce document est un devis estimatif non contractuel etabli sur la base des informations saisies. La facture officielle definitive vous sera transmise apres verification de la disponibilite des articles, du poids et confirmation sur WhatsApp, avant tout paiement.",
        ),
        contentWidth - 8,
      );
      doc.text(notice, margin + 4, y + 11.5);

      doc.save(`Devis-AFAURA-${devisNumber}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#F4C7D3]/85 bg-white shadow-[0_20px_48px_-24px_rgba(88,17,39,0.22)]">
      {/* En-tête bordeaux officiel format Devis */}
      <div className="bg-[linear-gradient(135deg,#581127,#7e1e3c)] px-5 py-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#FCE8EE]">
              <FileText className="size-3.5 text-[#F4C7D3]" />
              <span>Format Devis Estimatif</span>
            </p>
            <h3 className="mt-1 font-serif text-[21px] font-medium leading-tight text-white">
              Devis {platform === 'mixed' ? 'Multi-boutiques' : platform.toUpperCase()}
            </h3>
          </div>
          <div className="text-right">
            <p className="font-mono text-[11px] font-semibold text-[#FCE8EE] tabular-nums">
              {devisNumber}
            </p>
            <p className="mt-0.5 text-[11px] text-[#F4C7D3]">{formattedDate}</p>
          </div>
        </div>
      </div>

      <div className="p-5">
        {/* Fiche résumé Client & Service */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#F4C7D3]/65 bg-[#FAF3F4]/75 p-3.5 text-[12px]">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
              Client
            </p>
            <p className="mt-0.5 truncate font-semibold text-[#2D0D18]">
              {customerName.trim() || 'Nom à renseigner'}
            </p>
            <p className="truncate text-[#6E4956]">
              {phone.trim() ? prettyPhone(phone) : 'WhatsApp à renseigner'}
            </p>
          </div>
          <div className="min-w-0 border-l border-[#F4C7D3]/60 pl-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7E1E3C]">
              Destination
            </p>
            <p className="mt-0.5 truncate font-semibold text-[#2D0D18]">{city}</p>
            <p className="truncate text-[#6E4956]">
              {itemCount} article{itemCount > 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Lignes financières du devis */}
        <dl className="mt-4 space-y-2.5 text-[13.5px]">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="min-w-0 text-[#4A2030]">
              <span className="block font-medium text-[#2D0D18]">Articles ({platformSummary})</span>
              {usdConvertedFcfa !== null && quote?.itemsSubtotal === null && (
                <span className="block text-[11.5px] text-[#6E4956]">
                  D’après panier déclaré : {parsedBasket}{' '}
                  {basketCurrency === 'EUR' ? `€ × ${appliedGlobalRate} F` : basketCurrency === 'XOF' ? 'FCFA' : `$ × ${usdRate} F`}
                </span>
              )}
            </dt>
            <dd className="shrink-0 font-semibold tabular-nums text-[#2D0D18]">
              {effectiveSubtotal === null ? (
                <span className="text-[12.5px] font-normal text-[#8A6470]">À confirmer</span>
              ) : (
                formatFcfa(effectiveSubtotal)
              )}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-4">
            <dt className="min-w-0 text-[#4A2030]">
              <span className="block font-medium text-[#2D0D18]">
                {platform === 'shein'
                  ? 'Frais de traitement'
                  : platform === 'temu' || platform === 'amazon'
                    ? 'Frais de validation'
                    : 'Frais de service fixes'}
              </span>
              {quote?.serviceFeeReason && (
                <span className="block text-[11.5px] text-[#6E4956]">{quote.serviceFeeReason}</span>
              )}
            </dt>
            <dd className="shrink-0 font-semibold tabular-nums text-[#2D0D18]">
              {quote?.promotionLabel && serviceFeeValue === 0 ? (
                <span className="text-emerald-700">Offerts</span>
              ) : serviceFeeValue === null ? (
                <span className="text-[12.5px] font-normal text-[#8A6470]">Calcul personnalisé</span>
              ) : (
                formatFcfa(serviceFeeValue)
              )}
            </dd>
          </div>

          {transportKiloRate !== null && (
            <div className="flex items-baseline justify-between gap-4">
              <dt className="min-w-0 text-[#4A2030]">
                <span className="block font-medium text-[#2D0D18]">Transport au kilo</span>
                <span className="block text-[11.5px] text-[#6E4956]">
                  Confirmé à la pesée réelle du colis
                </span>
              </dt>
              <dd className="shrink-0 font-semibold tabular-nums text-[#581127]">
                {formatFcfa(transportKiloRate)} / kg
              </dd>
            </div>
          )}

          {isAmazon && (
            <div className="flex items-baseline justify-between gap-4">
              <dt className="min-w-0 text-[#4A2030]">
                <span className="block font-medium text-[#2D0D18]">Import &amp; livraison Amazon</span>
                <span className="block text-[11.5px] text-[#6E4956]">
                  Évolue selon le total du panier
                </span>
              </dt>
              <dd className="shrink-0 text-[12px] font-semibold text-[#7E1E3C]">
                Sur devis après validation
              </dd>
            </div>
          )}

          <div className="flex items-baseline justify-between gap-4">
            <dt className="min-w-0 text-[#4A2030]">
              <span className="block font-medium text-[#2D0D18]">
                {quote?.deliveryLabel || 'Livraison'}
              </span>
              {quote?.promotionLabel && quote?.deliveryFeeBeforePromotion ? (
                <span className="block text-[11.5px] text-emerald-700">{quote.promotionLabel}</span>
              ) : null}
            </dt>
            <dd className="shrink-0 font-semibold tabular-nums text-[#2D0D18]">
              {quote?.promotionLabel && quote?.deliveryFeeBeforePromotion ? (
                <>
                  <span className="mr-1.5 text-[#8A6470] line-through">
                    {formatFcfa(quote.deliveryFeeBeforePromotion)}
                  </span>
                  <span className="text-emerald-700">Offerte</span>
                </>
              ) : deliveryFeeValue === null ? (
                <span className="text-[12.5px] font-normal text-[#8A6470]">À confirmer</span>
              ) : deliveryFeeValue === 0 ? (
                <span className="text-emerald-700">Gratuit</span>
              ) : (
                formatFcfa(deliveryFeeValue)
              )}
            </dd>
          </div>

          {discountValue > 0 && (
            <div className="flex items-baseline justify-between gap-4 text-emerald-700">
              <dt className="font-medium">{quote?.promotionLabel ?? 'Remise promo'}</dt>
              <dd className="shrink-0 font-semibold tabular-nums">− {formatFcfa(discountValue)}</dd>
            </div>
          )}

          <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-[#F4C7D3] pt-3">
            <dt className="font-serif text-[17px] font-semibold text-[#2D0D18]">Total estimé</dt>
            <dd className="text-right text-[20px] font-bold tabular-nums text-[#581127]">
              {formatFcfa(computedTotal)}
              {hasMissingAmount && (
                <span className="block text-[11px] font-medium text-[#6E4956]">
                  {isAmazon
                    ? '+ import & livraison Amazon'
                    : isWeightBased
                      ? '+ transport au kg'
                      : '+ à confirmer'}
                </span>
              )}
            </dd>
          </div>
        </dl>

        {/* Téléchargement direct du devis en PDF */}
        <button
          type="button"
          onClick={downloadPdf}
          disabled={downloading}
          className="press mt-5 flex w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#7E1E3C]/35 bg-[#FAF3F4] px-4 py-2.5 text-[12.5px] font-bold text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FCE8EE] disabled:opacity-60"
        >
          <Download className="size-4 shrink-0" />
          <span>{downloading ? 'Génération du PDF…' : 'Télécharger mon devis en PDF'}</span>
        </button>

        {/* Distinction claire Devis vs Facture officielle */}
        <p className="mt-3.5 flex gap-2 rounded-xl bg-[#FAF3F4] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#4A2030]">
          <Info className="mt-0.5 size-3.5 shrink-0 text-[#7E1E3C]" />
          <span>
            Ce document est un <strong className="font-semibold text-[#581127]">devis estimatif</strong>.
            La facture officielle définitive vous est remise après vérification et validation sur WhatsApp,
            avant tout paiement.
          </span>
        </p>
      </div>
    </div>
  );
}
