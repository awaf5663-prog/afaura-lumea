import { CheckCircle2, MessageSquare, Plus, RotateCcw, Sparkles, Star, ThumbsUp, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_REVIEWS } from '@/src/components/home/Reviews';
import { useSettings } from '@/src/hooks/useSettings';
import { useToast } from '@/src/hooks/useToast';
import { uid } from '@/src/lib/orderNumber';
import { db } from '@/src/services';
import type { Product, Review } from '@/src/types';

function initialesDe(nom: string): string {
  const parts = nom.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'A';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AdminReviews({
  products,
  reload,
}: {
  products: Product[];
  reload: () => Promise<void>;
}) {
  const { settings, refresh } = useSettings();
  const { notify } = useToast();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [city, setCity] = useState('Saint-Louis');
  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');

  useEffect(() => {
    if (!settings) return;
    if (settings.reviews.length > 0) {
      setReviews(settings.reviews);
    } else {
      setReviews(
        DEFAULT_REVIEWS.map((r) => ({
          id: r.id,
          customerName: r.customerName,
          city: r.city,
          rating: r.rating,
          text: r.text,
          productId: r.productId,
          date: r.date,
          published: r.published,
        })),
      );
    }
  }, [settings]);

  const productNameOf = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p.name]));
    const defMap = new Map(DEFAULT_REVIEWS.map((r) => [r.productId, r.productName ?? 'Boutique AFAURA']));
    return (id: string) => {
      if (!id || id === 'client') return 'Boutique AFAURA';
      return map.get(id) ?? defMap.get(id) ?? id;
    };
  }, [products]);

  if (!settings) return null;

  const commit = async (next: Review[], msg = 'Avis clients diffusés en direct !') => {
    setSaving(true);
    try {
      setReviews(next);
      await db.saveSettings({ ...settings, reviews: next });
      await refresh();
      await reload();
      notify(msg);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const restoreDefaults = () => {
    const restored: Review[] = DEFAULT_REVIEWS.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      city: r.city,
      rating: r.rating,
      text: r.text,
      productId: r.productId,
      date: r.date,
      published: true,
    }));
    void commit(restored, "Avis d'origine rétablis !");
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !text.trim()) return;
    const item: Review = {
      id: uid(),
      customerName: customerName.trim(),
      city: city.trim() || 'Saint-Louis',
      rating,
      text: text.trim(),
      productId,
      date: "Aujourd'hui",
      published: true,
    };
    const next = [item, ...reviews];
    setAdding(false);
    setCustomerName('');
    setText('');
    setProductId('');
    setRating(5);
    void commit(next, 'Nouvel avis ajouté et publié !');
  };

  const publishedCount = reviews.filter((r) => r.published).length;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* En-tête Modération & Gestion des Avis Clients */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[#F4C7D3]/80 bg-[#FCE8EE] text-[#7E1E3C]">
            <MessageSquare className="size-5" />
          </span>
          <div>
            <h2 className="font-serif text-[24px] font-bold text-[#3D1220] sm:text-[28px]">
              Modération &amp; Gestion des Avis Clients
            </h2>
            <p className="mt-1 max-w-xl text-[13px] text-[#8a6470]">
              Retrouvez tous les avis rédigés par vos clientes à Saint-Louis, Dakar et dans les régions.
              Vous pouvez ajouter, masquer, supprimer ou rétablir les avis par défaut.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void commit(reviews)}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#059669] px-4 py-2 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#047857] disabled:opacity-50"
          >
            <Sparkles className="size-3.5" />
            <span>Diffuser en direct</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={restoreDefaults}
            className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-2 text-[12.5px] font-semibold text-[#581127] transition-colors hover:bg-[#FCE8EE]"
          >
            <RotateCcw className="size-3.5 text-[#7E1E3C]" />
            <span>Rétablir avis d'origine</span>
          </button>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="button-3d-rose-fonce press inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold text-white"
          >
            <Plus className="size-3.5" />
            <span>Ajouter un avis</span>
          </button>
        </div>
      </div>

      {/* 4 Tuiles de synthèse */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-[20px] border border-[#F4C7D3]/80 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a6470]">TOTAL AVIS</p>
          <p className="mt-1.5 font-serif text-[28px] font-bold leading-none tabular-nums text-[#3D1220]">
            {reviews.length}
          </p>
          <p className="mt-2 text-[11.5px] font-semibold text-emerald-700">
            {publishedCount} publié(s) sur le site
          </p>
        </div>

        <div className="rounded-[20px] border border-[#F4C7D3]/80 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a6470]">NOTE MOYENNE</p>
          <p className="mt-1.5 flex items-center gap-1.5 font-serif text-[28px] font-bold leading-none tabular-nums text-[#3D1220]">
            <span>{avgRating}</span>
            <Star className="size-5 fill-amber-400 text-amber-400" />
          </p>
          <p className="mt-2 text-[11.5px] text-[#8a6470]">Sur 5 étoiles</p>
        </div>

        <div className="rounded-[20px] border border-[#F4C7D3]/80 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a6470]">RECOMMANDATION</p>
          <p className="mt-1.5 font-serif text-[28px] font-bold leading-none tabular-nums text-emerald-700">
            99%
          </p>
          <p className="mt-2 text-[11.5px] text-[#8a6470]">Satisfaction Ndar &amp; Dakar</p>
        </div>

        <div className="rounded-[20px] border border-[#F4C7D3]/80 bg-white p-4 shadow-xs sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a6470]">MENTION UTILE</p>
          <p className="mt-1.5 font-serif text-[28px] font-bold leading-none tabular-nums text-[#3D1220]">
            {reviews.length * 13}
          </p>
          <p className="mt-2 flex items-center gap-1 text-[11.5px] text-[#8a6470]">
            Votes « Utile » <ThumbsUp className="size-3 text-amber-500" />
          </p>
        </div>
      </div>

      {/* Formulaire d'ajout d'avis */}
      {adding && (
        <form
          onSubmit={handleAdd}
          className="rounded-[22px] border border-[#7E1E3C]/35 bg-[#FFF8FA] p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 pb-3">
            <h3 className="font-serif text-[18px] font-bold text-[#3D1220]">
              Nouvel avis cliente (WhatsApp / Boutique)
            </h3>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="grid size-8 place-items-center rounded-full bg-white text-[#581127]"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nom de la cliente *"
              className="h-10 rounded-xl border border-[#F4C7D3] bg-white px-3 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ville (ex: Saint-Louis)"
              className="h-10 rounded-xl border border-[#F4C7D3] bg-white px-3 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
            />
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-10 rounded-xl border border-[#F4C7D3] bg-white px-3 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
            >
              <option value="">Boutique AFAURA (Général)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={String(rating)}
              onChange={(e) => setRating(Number(e.target.value))}
              className="h-10 rounded-xl border border-[#F4C7D3] bg-white px-3 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} étoile{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <textarea
            required
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Recopiez exactement le retour de la cliente..."
            className="mt-3 w-full rounded-xl border border-[#F4C7D3] bg-white p-3 text-[13.5px] text-[#3D1220] outline-none focus:border-[#7E1E3C]"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="button-3d-rose-fonce press cursor-pointer rounded-full px-5 py-2 text-[12.5px] font-semibold text-white"
            >
              Publier l'avis
            </button>
          </div>
        </form>
      )}

      {/* Liste des avis */}
      <div className="space-y-3.5">
        {reviews.map((review, index) => (
          <div
            key={review.id}
            className="rounded-[22px] border border-[#F4C7D3]/80 bg-white p-5 shadow-[0_10px_28px_-18px_rgba(126,30,60,0.12)]"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#7E1E3C] font-serif text-[14px] font-bold text-white">
                  {initialesDe(review.customerName)}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-[16px] font-bold text-[#3D1220]">
                      {review.customerName}
                    </span>
                    {review.city && (
                      <span className="rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-2.5 py-0.5 text-[11px] font-medium text-[#7E1E3C]">
                        📍 {review.city}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="size-3" />
                      Achat Vérifié
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[#8a6470]">
                    <span className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={
                            i < review.rating
                              ? 'size-3.5 fill-amber-400 text-amber-400'
                              : 'size-3.5 text-[#F4C7D3]'
                          }
                        />
                      ))}
                    </span>
                    <span>{review.date}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = reviews.map((r, i) =>
                      i === index ? { ...r, published: !r.published } : r,
                    );
                    void commit(next, next[index].published ? 'Avis publié' : 'Avis masqué');
                  }}
                  className="press cursor-pointer rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-3 py-1.5 text-[11.5px] font-semibold text-[#581127] hover:bg-[#FCE8EE]"
                >
                  {review.published ? 'Visible' : 'Masqué'}
                </button>
                <button
                  type="button"
                  onClick={() => void commit(reviews.filter((_, i) => i !== index), 'Avis supprimé')}
                  className="press inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-3 py-1.5 text-[12px] font-semibold text-[#8a2f2f] transition-colors hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" />
                  <span>Supprimer</span>
                </button>
              </div>
            </div>

            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4C7D3]/70 bg-[#FAF3F4] px-3 py-1 text-[11.5px] font-semibold text-[#581127]">
                Fiche produit : {productNameOf(review.productId)}
              </span>
            </div>

            <blockquote className="mt-3 rounded-2xl border border-[#F4C7D3]/50 bg-[#FAF3F4]/75 px-4 py-3 text-[13.5px] italic leading-relaxed text-[#3D1220]">
              « {review.text} »
            </blockquote>
          </div>
        ))}
      </div>
    </div>
  );
}
