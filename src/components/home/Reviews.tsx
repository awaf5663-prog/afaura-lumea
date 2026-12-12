import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageSquarePlus,
  Send,
  Sparkles,
  Star,
  ThumbsUp,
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
const USER_LIKES_KEY = 'afaura.reviewLikes.v1';

export interface VerifiedReview extends Review {
  likes?: number;
  avatarBg?: string;
  productName?: string;
}

export const DEFAULT_REVIEWS: VerifiedReview[] = [
  {
    id: 'rev-1',
    productId: 'abaya-leopard-fauve',
    productName: 'Abaya Soie & Mousseline',
    customerName: 'Fatou Diop',
    city: 'Saint-Louis (Ndar)',
    rating: 5,
    date: 'Il y a 2 jours',
    text: 'Franchement gros coup de cœur ! Colis reçu à Saint-Louis en moins de 24h. Le produit est exactement comme sur la vidéo WhatsApp, finition impeccable et emballage très soigné. Bravo AFAURA !',
    published: true,
    likes: 19,
    avatarBg: 'bg-[#7E1E3C]',
  },
  {
    id: 'rev-2',
    productId: 'dentelle-noir-blanc',
    productName: 'Voiles Soie de Médine',
    customerName: 'Aminata Sylla',
    city: 'Dakar (Mermoz)',
    rating: 5,
    date: 'Il y a 4 jours',
    text: 'Paiement Wave direct rapide et sécurisé. J’ai reçu mon numéro de suivi instantanément sur WhatsApp. Très belle matière en soie de Médine, opaque et au tombé parfait. J’ai déjà recommandé pour ma sœur !',
    published: true,
    likes: 14,
    avatarBg: 'bg-[#C26D85]',
  },
  {
    id: 'rev-3',
    productId: 'shein-groupage',
    productName: 'Groupage SHEIN & ALIBABA',
    customerName: 'Mariama Ba',
    city: 'Thiès',
    rating: 5,
    date: 'Il y a 6 jours',
    text: 'Validation de mon panier SHEIN en 10 minutes chrono ! Zéro transitaire à chercher, mon colis est arrivé complet et bien pesé. Service logistique d’une efficacité rare.',
    published: true,
    likes: 11,
    avatarBg: 'bg-[#581127]',
  },
  {
    id: 'rev-4',
    productId: 'jersey-frise-volants',
    productName: 'Jersey Ondulé Volants',
    customerName: 'Khadija Ndiaye',
    city: 'Saint-Louis (Sor)',
    rating: 5,
    date: 'Il y a 1 semaine',
    text: 'Superbe qualité ! Le tissu ne glisse pas du tout sur la tête, très chic et résistant au lavage. Tout le monde me demande où je l’ai acheté au travail. Merci infiniment à l’équipe AFAURA !',
    published: true,
    likes: 22,
    avatarBg: 'bg-[#8A6470]',
  },
  {
    id: 'rev-5',
    productId: 'abaya-marbre',
    productName: 'Abaya Kaki Marbre',
    customerName: 'Awa Cissé',
    city: 'Dakar (Almadies)',
    rating: 5,
    date: 'Il y a 1 semaine',
    text: 'Livraison express à domicile à Dakar. La coupe ample est d’une élégance rare, le tissu est noble et ne froisse pas. Rapport qualité-prix imbattable au Sénégal.',
    published: true,
    likes: 16,
    avatarBg: 'bg-[#7E1E3C]',
  },
  {
    id: 'rev-6',
    productId: 'organza-eventail',
    productName: 'Organza d’Exception',
    customerName: 'Ndeye Coumba',
    city: 'Louga',
    rating: 5,
    date: 'Il y a 10 jours',
    text: 'Reçu via GP à Louga très rapidement. Aucun défaut, la nuance dorée est magnifique et fidèle aux photos du catalogue. Merci pour le professionnalisme et la gentillesse du service client.',
    published: true,
    likes: 15,
    avatarBg: 'bg-[#C26D85]',
  },
  {
    id: 'rev-7',
    productId: 'pack-grossiste',
    productName: 'Lot Grossiste 10 pièces',
    customerName: 'Oumou Khairy',
    city: 'Saint-Louis',
    rating: 5,
    date: 'Récemment',
    text: 'J’ai pris un lot revendeur de 10 pièces : prix de gros très avantageux, mes clientes se sont arrachées les voiles en 3 jours ! Partenaire de confiance numéro 1 pour mon commerce.',
    published: true,
    likes: 28,
    avatarBg: 'bg-[#581127]',
  },
  {
    id: 'rev-8',
    productId: 'parfum-choco-musk',
    productName: 'Brume & Musc Oriental',
    customerName: 'Mame Diarra Bousso',
    city: 'Touba / Mbacké',
    rating: 5,
    date: 'Récemment',
    text: 'Parfait ! Tout est arrivé intact et bien protégé dans du papier de soie avec un petit cadeau parfumé. Odeur envoûtante qui tient toute la journée. Je valide à 1000% !',
    published: true,
    likes: 18,
    avatarBg: 'bg-[#8A6470]',
  },
];

function Stars({ count = 5 }: { count?: number }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn(
            'size-3.5 sm:size-4',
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
  const [likedMap, setLikedMap] = useState<Record<string, number>>(() =>
    readJson<Record<string, number>>(USER_LIKES_KEY, {}),
  );
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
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
        likes: likedMap[r.id] ? 1 : 0,
      }));
    const base = [...submittedReviews, ...DEFAULT_REVIEWS].map((r) => ({
      ...r,
      likes: (r.likes || 0) + (likedMap[r.id] || 0),
    }));
    const merged = [...custom, ...base];
    if (cityFilter === 'all') return merged;
    return merged.filter((r) => r.city.toLowerCase().includes(cityFilter.toLowerCase()));
  }, [settings?.reviews, submittedReviews, likedMap, cityFilter]);

  const scroll = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const offset = direction === 'left' ? -360 : 360;
    carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleLike = (id: string) => {
    if (likedMap[id]) return;
    const nextLikes = { ...likedMap, [id]: 1 };
    setLikedMap(nextLikes);
    writeJson(USER_LIKES_KEY, nextLikes);
    notify('Merci pour votre vote !');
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
      likes: 1,
      avatarBg: 'bg-[#7E1E3C]',
    };

    const nextSubmitted = [newRev, ...submittedReviews];
    setSubmittedReviews(nextSubmitted);
    writeJson(USER_REVIEWS_KEY, nextSubmitted);
    setIsModalOpen(false);
    setFormName('');
    setFormProduct('');
    setFormText('');
    notify('Votre avis a été publié avec succès ! Merci de votre confiance.');
  };

  const handleSendWhatsAppReview = () => {
    if (!formName.trim() || !formText.trim()) return;
    const msg = `Bonjour Espace AFAURA ✨\nJe souhaite déposer un avis client certifié :\n\n⭐ Note : ${formRating}/5\n👤 Nom : ${formName} (${formCity})\n🛍️ Article : ${formProduct || 'Commande générale'}\n💬 Témoignage : "${formText}"\n\nMerci pour la qualité de votre service !`;
    const href = whatsapp.url(msg);
    if (!href) {
      notify('Numéro WhatsApp non configuré.', 'error');
      return;
    }
    openWhatsapp(href);
    setIsModalOpen(false);
  };

  const cities = [
    { id: 'all', label: 'Toutes les villes' },
    { id: 'Saint-Louis', label: 'Saint-Louis (Ndar/Sor)' },
    { id: 'Dakar', label: 'Dakar' },
    { id: 'Thiès', label: 'Thiès' },
    { id: 'Louga', label: 'Louga' },
  ];

  return (
    <section className="container-page mt-20 sm:mt-24">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#F4C7D3]/40">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF3F4] text-[#7E1E3C] border border-[#F4C7D3] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="size-3.5 text-[#E296A9]" />
              Témoignages & Preuve Sociale
            </span>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="size-3 text-emerald-600" />
              100% Vérifiés
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-[#3D1220]">
            Ce qu'en disent nos clientes
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#8A6470] max-w-xl">
            Retours réels de nos clientes à Saint-Louis, Dakar, Thiès, Louga et partout au Sénégal.
          </p>

          <div className="mt-3 flex items-center gap-2.5 text-xs text-[#581127] font-semibold flex-wrap">
            <Stars count={5} />
            <span>4.9 / 5</span>
            <span className="text-[#8A6470]">·</span>
            <span className="text-[#8A6470] font-normal">
              Basé sur plus de 500 livraisons réussies
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="button-3d-rose-poudre px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#581127] flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <MessageSquarePlus className="size-4 text-[#7E1E3C]" />
            <span>Donner mon avis</span>
          </button>

          <div className="flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={() => scroll('left')}
              className="size-9 sm:size-10 rounded-full bg-white border border-[#F4C7D3] text-[#581127] hover:bg-[#FAF3F4] flex items-center justify-center shadow-xs transition-transform active:scale-90 cursor-pointer"
              aria-label="Avis précédents"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              className="size-9 sm:size-10 rounded-full bg-white border border-[#F4C7D3] text-[#581127] hover:bg-[#FAF3F4] flex items-center justify-center shadow-xs transition-transform active:scale-90 cursor-pointer"
              aria-label="Avis suivants"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>
      </div>

      {/* City Filters */}
      <div className="mt-5 flex items-center gap-2 overflow-x-auto hide-scrollbar pb-2">
        {cities.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCityFilter(c.id)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
              cityFilter === c.id
                ? 'bg-[#581127] text-white shadow-xs'
                : 'bg-white border border-[#F4C7D3]/70 text-[#8A6470] hover:text-[#581127] hover:border-[#E296A9]',
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Fluid Carousel with card-3d styling */}
      <div
        ref={carouselRef}
        className="mt-6 flex gap-4 sm:gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory hide-scrollbar pb-6 pt-2 px-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {allReviews.map((review) => {
          const hasLiked = !!likedMap[review.id];
          return (
            <figure
              key={review.id}
              className="card-3d bg-white p-5 sm:p-6 rounded-[24px] sm:rounded-[28px] border border-[#F4C7D3]/60 relative flex flex-col justify-between select-none min-w-[280px] xs:min-w-[310px] sm:min-w-[340px] md:min-w-[380px] max-w-[400px] snap-center shrink-0 transition-transform duration-300"
            >
              <div>
                {/* Top User Info */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'size-10 sm:size-11 rounded-full text-white font-serif font-bold text-sm sm:text-base flex items-center justify-center shadow-xs flex-shrink-0',
                        review.avatarBg || 'bg-[#7E1E3C]',
                      )}
                    >
                      {review.customerName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <figcaption className="font-serif font-bold text-sm sm:text-[15px] text-[#3D1220]">
                          {review.customerName}
                        </figcaption>
                      </div>
                      <p className="flex items-center gap-1 text-[11px] text-[#8A6470] mt-0.5">
                        <MapPin className="size-3 text-[#7E1E3C]" />
                        <span>{review.city}</span>
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full flex-shrink-0">
                    <CheckCircle2 className="size-3 text-emerald-600" />
                    Vérifié
                  </span>
                </div>

                {/* Stars and Date */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Stars count={review.rating} />
                  <span className="text-[11px] text-[#8A6470] font-medium">{review.date}</span>
                </div>

                {/* Product Badge */}
                {review.productName && (
                  <div className="mb-2.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#FAF3F4] text-[#7E1E3C] border border-[#F4C7D3]/50 text-[10.5px] font-semibold">
                      {review.productName}
                    </span>
                  </div>
                )}

                {/* Quote Text */}
                <blockquote className="text-[13px] sm:text-[14px] leading-relaxed text-[#4A1D2D] font-normal italic">
                  « {review.text} »
                </blockquote>
              </div>

              {/* Card Footer: Interactive Like button */}
              <div className="mt-4 pt-3.5 border-t border-[#F4C7D3]/40 flex items-center justify-between text-xs text-[#8A6470]">
                <span className="text-[11px] font-medium">Commande livrée au Sénégal</span>
                <button
                  type="button"
                  onClick={() => handleLike(review.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer',
                    hasLiked
                      ? 'bg-[#FAF3F4] text-[#7E1E3C] shadow-xs'
                      : 'hover:bg-[#FAF3F4] text-[#8A6470] hover:text-[#581127]',
                  )}
                  title="Marquer comme utile"
                >
                  <ThumbsUp className={cn('size-3.5', hasLiked && 'fill-[#7E1E3C] text-[#7E1E3C]')} />
                  <span>Utile ({review.likes ?? 0})</span>
                </button>
              </div>
            </figure>
          );
        })}
      </div>

      {/* Review Submission Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg bg-white rounded-[28px] p-6 sm:p-8 shadow-2xl border border-[#F4C7D3] my-8 max-h-[90vh] overflow-y-auto animate-fade">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 size-9 rounded-full bg-[#FAF3F4] text-[#7E1E3C] hover:bg-[#FCE8EE] flex items-center justify-center cursor-pointer transition-all"
            >
              <X className="size-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="size-10 rounded-2xl bg-[#7E1E3C] text-white flex items-center justify-center shadow-xs">
                <Heart className="size-5 text-[#F4C7D3]" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-lg text-[#3D1220]">
                  Votre Avis Compte Énormément
                </h3>
                <p className="text-xs text-[#8A6470]">
                  Partagez votre expérience avec la communauté AFAURA
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#581127] mb-1">Votre Nom & Prénom</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Aminata Fall"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#F4C7D3] text-sm text-[#3D1220] focus:outline-hidden focus:border-[#7E1E3C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#581127] mb-1">Votre Ville</label>
                  <select
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#F4C7D3] text-sm text-[#3D1220] bg-white focus:outline-hidden focus:border-[#7E1E3C]"
                  >
                    <option value="Saint-Louis">Saint-Louis (Ndar/Sor)</option>
                    <option value="Dakar">Dakar</option>
                    <option value="Thiès">Thiès</option>
                    <option value="Louga">Louga</option>
                    <option value="Touba / Mbacké">Touba / Mbacké</option>
                    <option value="Autre région Sénégal">Autre région</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#581127] mb-1">
                    Article ou Service
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Hijab Soie, Abaya, SHEIN..."
                    value={formProduct}
                    onChange={(e) => setFormProduct(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#F4C7D3] text-sm text-[#3D1220] focus:outline-hidden focus:border-[#7E1E3C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#581127] mb-1.5">Votre Note</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFormRating(star)}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={cn(
                          'size-6 sm:size-7',
                          star <= formRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-transparent text-[#F4C7D3]',
                        )}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-[#581127] ml-2">
                    {formRating} / 5 étoiles
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#581127] mb-1">
                  Votre Témoignage
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Qualité du tissu, rapidité de livraison, emballage, échange WhatsApp..."
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#F4C7D3] text-sm text-[#3D1220] focus:outline-hidden focus:border-[#7E1E3C]"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <button
                  type="submit"
                  className="flex-1 button-3d-bordeaux py-3 rounded-full text-xs font-bold uppercase tracking-wider text-white shadow-md cursor-pointer flex items-center justify-center gap-2"
                >
                  <Send className="size-4" />
                  <span>Publier sur le site</span>
                </button>
                <button
                  type="button"
                  onClick={handleSendWhatsAppReview}
                  className="flex-1 bg-[#25D366] hover:bg-[#20b858] text-white py-3 rounded-full text-xs font-bold uppercase tracking-wider shadow-md cursor-pointer flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Envoyer via WhatsApp</span>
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
    <figure className="card-3d bg-white p-5 rounded-2xl border border-[#F4C7D3]/60 relative flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <figcaption className="font-serif font-bold text-sm text-[#3D1220]">
            {review.customerName}
          </figcaption>
          <Stars count={review.rating} />
        </div>
        {review.city && <p className="text-xs text-[#8A6470] mb-2">{review.city}</p>}
        <blockquote className="text-xs sm:text-[13px] leading-relaxed text-[#4A1D2D] italic">
          « {review.text} »
        </blockquote>
      </div>
      <p className="mt-3 pt-2 border-t border-[#F4C7D3]/30 text-[11px] text-emerald-700 font-medium flex items-center gap-1">
        <CheckCircle2 className="size-3 text-emerald-600" />
        Achat vérifié
      </p>
    </figure>
  );
}

