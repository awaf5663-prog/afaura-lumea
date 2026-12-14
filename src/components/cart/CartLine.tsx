import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { QuantityStepper } from '@/src/components/ui/QuantityStepper';
import { VariantPicker } from '@/src/components/product/VariantPicker';
import { formatFcfa } from '@/src/lib/format';
import { Link } from '@/src/lib/router';
import type { CartItem, Product } from '@/src/types';

interface Props {
  item: CartItem;
  product?: Product;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  onOptions?: (options: Record<string, string>) => void;
  compact?: boolean;
}

export function CartLine({ item, product, onQuantity, onRemove, onOptions, compact }: Props) {
  const options = Object.entries(item.options);
  const cond = item.options['Conditionnement'] ?? '';
  const lotMatch = /^Lot de (\d+) pièces/.exec(cond);
  const minQty = lotMatch ? Math.max(1, Number(lotMatch[1])) : 1;
  const cover =
    item.image?.trim() ||
    product?.thumbnails?.find((s) => Boolean(s?.trim())) ||
    product?.images?.find((s) => Boolean(s?.trim())) ||
    '';
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex gap-3.5 py-4 sm:py-5">
      <Link
        to={`/produit/${item.slug}`}
        className="size-[84px] sm:size-[92px] shrink-0 overflow-hidden rounded-2xl border border-[#F4C7D3]/50 bg-[#FAF3F4]"
      >
        {cover && !failed ? (
          <img
            src={cover}
            alt={item.name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="size-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="grid size-full place-items-center px-2 text-center text-[10px] font-medium text-[#581127]">
            {item.name}
          </div>
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/produit/${item.slug}`}
              className="block truncate font-display text-[16px] font-medium text-[#2D0D18] hover:text-[#7E1E3C]"
            >
              {item.name}
            </Link>
            {options.length > 0 && (
              <p className="mt-0.5 truncate text-[12.5px] text-[#8A6470]">
                {options.map(([key, value]) => `${key} : ${value}`).join(' · ')}
              </p>
            )}
            <p className="mt-0.5 text-[12.5px] tabular-nums text-[#8A6470]">
              {formatFcfa(item.unitPrice)} l'unité
            </p>
          </div>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Retirer ${item.name} du panier`}
            className="press grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-[#8A6470] transition-colors hover:bg-[#FAF3F4] hover:text-[#8a2f2f]"
          >
            <Trash2 className="size-4" />
          </button>
        </div>

        {!compact && onOptions && product && product.variants.length > 0 && (
          <div className="mt-3">
            <VariantPicker
              groups={product.variants}
              value={item.options}
              onChange={onOptions}
              size="sm"
              layout="wrap"
            />
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-3">
          <QuantityStepper
            value={item.quantity}
            onChange={onQuantity}
            min={minQty}
            max={product?.stock ?? 99}
            size="sm"
            label={item.name}
          />
          <span className="text-[15px] font-semibold tabular-nums text-[#581127]">
            {formatFcfa(item.unitPrice * item.quantity)}
          </span>
        </div>
      </div>
    </div>
  );
}
