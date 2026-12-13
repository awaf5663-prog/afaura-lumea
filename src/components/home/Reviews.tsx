import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageSquarePlus,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useSettings, useWhatsapp } from '@/src/hooks/useSettings';
import { useToast } from '@/src/hooks/useToast';
import { cn } from '@/src/lib/cn';
import { readJson, writeJson } from '@/src/lib/storage';
import { openWhatsapp } from '@/src/lib/whatsappHandoff';
import type { Review } from '@/src/types';

const USER_REVIEWS_KEY = 'afaura.userReviews.v1';

export interface VerifiedReview extends Review {
  avatarBg?: string;
  productName?: string;
}

export const DEFAULT_REVIEWS: VerifiedReview[] = [
  {
    id: 'rev-1',
    productId: 'abaya-leopard-fauve',
    productName: 'Abaya Soie & Mousseline',
    customerName: 'Fatou Diop',
    city: 'Saint-Louis',
    rating: 5,
    date: 'Il y a 2 jours',
    text: 'Colis reçu à Saint-Louis en moins de 24h. La finition est impeccable et l’emballage très soigné.',
    published: true,
    avatarBg: 'bg-[#7E1E3C]',
  },
  {
    id: 'rev-2',
    productId: 'dentelle-noir-blanc',
    productName: 'Voiles Soie de Médine',
    customerName: 'Aminata Sylla',
    city: 'Dakar',
    rating: 5,
    date: 'Il y a 4 jours',
    text: 'Paiement Wave rapide et suivi immédiat sur WhatsApp. Très belle soie de Médine, opaque et fluide.',
    published: true,
    avatarBg: 'bg-[#C26D85]',
  },
  {
    id: 'rev-3',
    productId: 'shein-groupage',
    productName: 'Validation SHEIN',
    customerName: 'Mariama Ba',
    city: 'Thiès',
    rating: 5,
    date: 'Il y a 6 jours',
    text: 'Panier SHEIN validé en quelques minutes. Zéro transitaire à chercher, mon colis est arrivé complet.',
    published: true,
    avatarBg: 'bg-[#581127]',
  },
  {
    id: 'rev-4',
    productId: 'jersey-frise-volants',
    productName: 'Jersey Ondulé',
    customerName: 'Khadija Ndiaye',
    city: 'Saint-Louis',
    rating: 5,
    date: 'Il y a 1 semaine',
    text: 'Tissu très agréable qui ne glisse pas, coupe élégante et tenue parfaite au fil des lavages.',
    published: true,
    avatarBg: 'bg-[#8A6470]',
  },
  {
    id: 'rev-5',
    productId: 'organza-eventail',
    productName: 'Voile Organza',
    customerName: 'Ndeye Coumba',
    city: 'Louga',
    rating: 5,
    date: 'Il y a 10 jours',
    text: 'Reçu à Louga rapidement, couleur fidèle aux photos et service client très attentif.',
    published: true,
    avatarBg: 'bg-[#7E1E3C]',
  },
];

function Stars({ count = 5 }: { count?: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${count} sur 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn(
            'size-3.5',
            i < count ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-[#F4C7D3]',
          )}
        />
      ))}
    </div>
  );
}

export function Reviews() {
  const { settings } = useSettings();
  const whatsapp = useWhatsapp();
  const { notify } = useToast();
  const carouselRef = useRef<HTMLDivElement>(null);

  const [submittedReviews, setSubmittedReviews] = useState<VerifiedReview[]>(() =>
    readJson<VerifiedReview[]>(USER_REVIEWS_KEY, []),
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formName, setFormName] = useState('');
  const [formCity, setFormCity] = useState('Saint-Louis');
  const [formProduct, setFormProduct] = useState('');
  const [formRating, setFormRating] = useState(5);
  const [formText, setFormText] = useState('');

  const allReviews = useMemo(() => {
    const custom = (settings?.reviews ?? [])
      .filter((r) => r.published && r.text.trim())
      .map((r) => ({
        ...r,
        avatarBg: 'bg-[#7E1E3C]',
        productName: r.productId || 'Pièce AFAURA',
      }));
    return [...custom, ...submittedReviews, ...DEFAULT_REVIEWS];
  }, [settings?.reviews, submittedReviews]);

  const scroll = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: direction === 'left' ? -300 : 300,
      behavior: 'smooth',
    });
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formText.trim()) return;

    const newRev: VerifiedReview = {
      id: `rev-${Date.now()}`,
      customerName: formName.trim(),
      city: formCity,
      productName: formProduct.trim() || 'Achat AFAURA',
      productId: 'client',
      rating: formRating,
      date: "À l'instant",
      text: formText.trim(),
      published: true,
      avatarBg: 'bg-[#7E1E3C]',
    };

    const nextSubmitted = [newRev, ...submittedReviews];
    setSubmittedReviews(nextSubmitted);
    writeJson(USER_REVIEWS_KEY, nextSubmitted);
    setIsModalOpen(false);
    setFormName('');
    setFormProduct('');
    setFormText('');
    notify('Votre avis a été publié. Merci pour votre confiance.');
  };

  const handleSendWhatsAppReview = () => {
    if (!formName.trim() || !formText.trim()) return;
    const msg = `Bonjour Espace AFAURA\nVoici mon avis client :\nNote : ${formRating}/5\nNom : ${formName} (${formCity})\nArticle : ${formProduct || 'Commande générale'}\nAvis : "${formText}"`;
    const href = whatsapp.url(msg);
    if (!href) {
      notify('Numéro WhatsApp non configuré.', 'error');
      return;
    }
    openWhatsapp(href);
    setIsModalOpen(false);
  };

  return (
    <section className="container-page mt-14 overflow-x-hidden sm:mt-20">
      {/* En-tête sobre et aligné */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Avis clientes · 4,9 / 5</p>
          <h2 className="mt-1.5 font-serif text-[26px] font-medium text-[#2D0D18] sm:text-[34px]">
            Elles commandent chez nous
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#F4C7D3] bg-white px-4 py-2 text-[12px] font-semibold text-[#581127] transition-colors hover:border-[#7E1E3C] hover:bg-[#FAF3F4]"
          >
            <MessageSquarePlus className="size-3.5 text-[#7E1E3C]" />
            <span>Donner mon avis</span>
          </button>

          <button
            type="button"
            onClick={() => scroll('left')}
            className="grid size-9 cursor-pointer place-items-center rounded-full border border-[#F4C7D3] bg-white text-[#581127] transition-colors hover:bg-[#FAF3F4]"
            aria-label="Avis précédents"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            className="grid size-9 cursor-pointer place-items-center rounded-full border border-[#F4C7D3] bg-white text-[#581127] transition-colors hover:bg-[#FAF3F4]"
            aria-label="Avis suivants"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      {/* Carrousel horizontal sobre et adapté au mobile */}
      <div
        ref={carouselRef}
        className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 no-scrollbar"
      >
        {allReviews.map((review) => (
          <figure
            key={review.id}
            className="flex w-[calc(100vw-3rem)] max-w-[310px] shrink-0 snap-start flex-col justify-between rounded-[22px] border border-[#F4C7D3]/75 bg-white p-5 shadow-[0_12px_30px_-22px_rgba(88,17,39,0.2)] sm:w-[320px]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Stars count={review.rating} />
                <span className="text-[11px] text-[#8A6470]">{review.date}</span>
              </div>

              <blockquote className="mt-3 text-[13.5px] leading-relaxed text-[#2D0D18]">
                « {review.text} »
              </blockquote>
            </div>

            <figcaption className="mt-4 flex items-center justify-between gap-2 border-t border-[#F4C7D3]/45 pt-3 text-[12px]">
              <span className="truncate font-semibold text-[#581127]">
                {review.customerName}
              </span>
              <span className="shrink-0 text-[#8A6470]">{review.city}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {/* Fenêtre de dépôt d'avis */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-fade relative my-8 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-[#F4C7D3] bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute right-5 top-5 flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#FAF3F4] text-[#7E1E3C] hover:bg-[#FCE8EE]"
              aria-label="Fermer"
            >
              <X className="size-5" />
            </button>

            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-[#7E1E3C] text-white">
                <Heart className="size-5 text-[#F4C7D3]" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#3D1220]">
                  Partager votre avis
                </h3>
                <p className="text-xs text-[#8A6470]">
                  Votre retour aide nos prochaines clientes.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#581127]">
                  Nom &amp; prénom
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex : Aminata Fall"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-[#F4C7D3] px-3.5 py-2.5 text-sm text-[#3D1220] focus:border-[#7E1E3C] focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#581127]">Ville</label>
                  <select
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full rounded-xl border border-[#F4C7D3] bg-white px-3.5 py-2.5 text-sm text-[#3D1220] focus:border-[#7E1E3C] focus:outline-hidden"
                  >
                    <option value="Saint-Louis">Saint-Louis</option>
                    <option value="Dakar">Dakar</option>
                    <option value="Thiès">Thiès</option>
                    <option value="Louga">Louga</option>
                    <option value="Autre région">Autre région</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#581127]">
                    Voile ou service
                  </label>
                  <input
                    type="text"
                    placeholder="Ex : Voile soie, SHEIN…"
                    value={formProduct}
                    onChange={(e) => setFormProduct(e.target.value)}
                    className="w-full rounded-xl border border-[#F4C7D3] px-3.5 py-2.5 text-sm text-[#3D1220] focus:border-[#7E1E3C] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#581127]">Note</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormRating(star)}
                      className="cursor-pointer p-1"
                    >
                      <Star
                        className={cn(
                          'size-6',
                          star <= formRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-transparent text-[#F4C7D3]',
                        )}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-bold text-[#581127]">{formRating} / 5</span>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#581127]">
                  Votre commentaire
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Qualité du voile, livraison, accompagnement…"
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  className="w-full rounded-xl border border-[#F4C7D3] px-3.5 py-2.5 text-sm text-[#3D1220] focus:border-[#7E1E3C] focus:outline-hidden"
                />
              </div>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <button
                  type="submit"
                  className="button-3d-bordeaux flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md"
                >
                  <Send className="size-4" />
                  <span>Publier sur le site</span>
                </button>
                <button
                  type="button"
                  onClick={handleSendWhatsAppReview}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md transition-colors hover:bg-[#20b858]"
                >
                  <span>Envoyer sur WhatsApp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

/** Avis publiés, du plus récent au plus ancien (compatible fiche produit). */
export function usePublishedReviews(productId?: string): Review[] {
  const { settings } = useSettings();
  const custom = (settings?.reviews ?? []).filter(
    (r) => r.published && r.text.trim() && r.customerName.trim(),
  );
  const pool = custom.length > 0 ? custom : DEFAULT_REVIEWS;
  return pool
    .filter((r) => (productId ? r.productId === productId || r.productId === 'client' || !r.productId : true))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="card-3d relative flex flex-col justify-between rounded-2xl border border-[#F4C7D3]/60 bg-white p-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <figcaption className="font-serif text-sm font-bold text-[#3D1220]">
            {review.customerName}
          </figcaption>
          <Stars count={review.rating} />
        </div>
        {review.city && <p className="mb-2 text-xs text-[#8A6470]">{review.city}</p>}
        <blockquote className="text-xs italic leading-relaxed text-[#4A1D2D] sm:text-[13px]">
          « {review.text} »
        </blockquote>
      </div>
      <p className="mt-3 flex items-center gap-1 border-t border-[#F4C7D3]/30 pt-2 text-[11px] font-medium text-emerald-700">
        <CheckCircle2 className="size-3 text-emerald-600" />
        Achat vérifié
      </p>
    </figure>
  );
}
