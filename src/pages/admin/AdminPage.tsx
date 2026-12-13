import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  HelpCircle,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Package,
  Palette,
  Phone,
  RotateCcw,
  Save,
  Settings2,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { ServeurStatus } from '@/src/components/admin/ServeurStatus';
import { DEFAULT_REVIEWS } from '@/src/components/home/Reviews';
import { FAQ_PAR_DEFAUT } from '@/src/config/faq';
import { groupingCount, groupingFillRate } from '@/src/hooks/useGroupings';
import { useAdminAuth } from '@/src/hooks/useAdminAuth';
import { useSettings } from '@/src/hooks/useSettings';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { useToast } from '@/src/hooks/useToast';
import { countSince, lastSeen, markSeen } from '@/src/lib/adminSeen';
import { cn } from '@/src/lib/cn';
import { formatDate, formatDateTime, formatFcfa } from '@/src/lib/format';
import { lienPaiement } from '@/src/lib/paiement';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { STORAGE_KEYS, writeJson } from '@/src/lib/storage';
import { isWhatsappConfigured } from '@/src/lib/whatsapp';
import { db, isServeurConfigure, type VisitStats } from '@/src/services';
import type { Grouping, Order, Product, SheinRequest } from '@/src/types';
import { AdminDocuments } from './AdminDocuments';
import { AdminFaq } from './AdminFaq';
import { AdminGroupings, computeGroupingStats } from './AdminGroupings';
import { AdminLogin } from './AdminLogin';
import { AdminNuanciers } from './AdminNuanciers';
import { AdminOrders } from './AdminOrders';
import { AdminPricing } from './AdminPricing';
import { AdminProducts } from './AdminProducts';
import { AdminPromotions } from './AdminPromotions';
import { AdminReviews } from './AdminReviews';
import { AdminSettings } from './AdminSettings';
import { AdminShein } from './AdminShein';
import { AdminVisits } from './AdminVisits';

const RESET_STATS_KEY = 'afaura.admin.statsResetAt.v1';

interface TabConfig {
  id:
    | 'apercu'
    | 'commandes'
    | 'produits'
    | 'nuanciers'
    | 'faq'
    | 'avis'
    | 'promotions'
    | 'reglages'
    | 'shein'
    | 'groupages'
    | 'tarification'
    | 'documents'
    | 'visites';
  label: string;
  icone: LucideIcon;
  compte: string | null;
  pill?: string;
}

const TABS: readonly TabConfig[] = [
  { id: 'apercu', label: 'Vrais Chiffres & Activité', icone: TrendingUp, compte: null, pill: '100% Réel' },
  { id: 'commandes', label: 'Commandes', icone: ShoppingBag, compte: 'commandes' },
  { id: 'produits', label: 'Catalogue & Modèles', icone: Package, compte: 'produits' },
  {
    id: 'nuanciers',
    label: 'Nuanciers & Disponibilités',
    icone: Palette,
    compte: null,
    pill: 'En stock / Épuisé',
  },
  { id: 'faq', label: 'Questions Fréquentes (FAQ)', icone: HelpCircle, compte: 'faq' },
  { id: 'avis', label: 'Avis Clients', icone: MessageSquare, compte: 'avis' },
  { id: 'promotions', label: 'Promotions & Offres', icone: Tag, compte: null },
  { id: 'reglages', label: 'Logo, Photos & Paiements', icone: Settings2, compte: null },
  { id: 'shein', label: 'SHEIN', icone: Tag, compte: 'shein' },
  { id: 'groupages', label: 'Groupages', icone: Calendar, compte: 'groupages' },
  { id: 'tarification', label: 'Tarification', icone: LayoutGrid, compte: null },
  { id: 'documents', label: 'Devis & factures', icone: FileText, compte: null },
  { id: 'visites', label: 'Visites', icone: BarChart3, compte: null },
];

type TabId = (typeof TABS)[number]['id'];

export function AdminPage() {
  const { authenticated, signOut, mode } = useAdminAuth();
  const { settings, refresh: refreshSettings } = useSettings();
  const { notify } = useToast();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;
  const { search, navigate } = useRouter();

  const initialTab = (search.get('onglet') as TabId) ?? 'apercu';
  const [tab, setTab] = useState<TabId>(TABS.some((t) => t.id === initialTab) ? initialTab : 'apercu');
  const [depuis] = useState(() => ({ commandes: lastSeen('commandes'), shein: lastSeen('shein') }));
  const [vu, setVu] = useState(depuis);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<SheinRequest[]>([]);
  const [groupings, setGroupings] = useState<Grouping[]>([]);
  const [visitStats, setVisitStats] = useState<VisitStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);
  const [statsResetAt, setStatsResetAt] = useState<string>(() => {
    try {
      return localStorage.getItem(RESET_STATS_KEY) ?? '';
    } catch {
      return '';
    }
  });

  useSeo({ title: 'Espace Admin · AFAURA', description: 'Espace administrateur.', noIndex: true });

  const loadAll = useCallback(
    async (withToast = false) => {
      setLoading(true);
      try {
        const [p, o, s, g, v] = await Promise.all([
          db.listProducts(),
          db.listOrders(),
          db.listSheinRequests(),
          db.listGroupings(),
          db.getVisitStats().catch(() => null),
        ]);
        setProducts(p);
        setOrders(o);
        setRequests(s);
        setGroupings(g);
        setVisitStats(v);
        await refreshSettings();
        setRefreshToken((n) => n + 1);
        if (withToast) {
          notify('Catalogue, prix et réglages diffusés en direct (PC & Mobile) !');
        }
      } finally {
        setLoading(false);
      }
    },
    [refreshSettings, notify],
  );

  useEffect(() => {
    if (authenticated) void loadAll(false);
  }, [authenticated, loadAll]);

  useEffect(() => {
    if (tab !== 'commandes' && tab !== 'shein') return;
    markSeen(tab);
    setVu((current) => ({ ...current, [tab]: new Date().toISOString() }));
  }, [tab, orders.length, requests.length]);

  const ordersActives = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const requestsActives = useMemo(() => requests.filter((r) => !r.deletedAt), [requests]);

  const resetEpoch = statsResetAt ? new Date(statsResetAt).getTime() : 0;

  const ordersAfterReset = useMemo(
    () =>
      resetEpoch
        ? ordersActives.filter((o) => new Date(o.createdAt).getTime() >= resetEpoch)
        : ordersActives,
    [ordersActives, resetEpoch],
  );

  const requestsAfterReset = useMemo(
    () =>
      resetEpoch
        ? requestsActives.filter((r) => new Date(r.createdAt).getTime() >= resetEpoch)
        : requestsActives,
    [requestsActives, resetEpoch],
  );

  const activityItems = useMemo(() => {
    const rows: Array<{ id: string; title: string; subtitle: string; badge: string; time: string }> = [];

    for (const o of ordersAfterReset.slice(0, 6)) {
      rows.push({
        id: `ord-${o.id}`,
        title: `Commande #${o.orderNumber} · ${o.customerName}`,
        subtitle: `${o.items.length} article(s) · ${formatFcfa(o.total)}`,
        badge: o.paymentStatus === 'confirmed' ? 'Confirmée' : 'En attente',
        time: formatDateTime(o.createdAt),
      });
    }

    for (const r of requestsAfterReset.slice(0, 4)) {
      const nbArticles = r.items.reduce((sum, item) => sum + item.quantity, 0);
      rows.push({
        id: `shein-${r.id}`,
        title: `Demande SHEIN · ${r.customerName}`,
        subtitle: `${nbArticles} article(s)`,
        badge: 'SHEIN',
        time: formatDateTime(r.createdAt),
      });
    }

    if (!resetEpoch && visitStats && visitStats.pages.length > 0) {
      for (const p of visitStats.pages.slice(0, 5)) {
        rows.push({
          id: `page-${p.path}`,
          title: `Consultation · ${p.path === '/' ? 'Accueil Boutique' : p.path}`,
          subtitle: 'Page consultée sur la boutique',
          badge: `${p.visites} vue(s)`,
          time: 'En direct',
        });
      }
    }

    return rows;
  }, [ordersAfterReset, requestsAfterReset, visitStats, resetEpoch]);

  if (!authenticated) return <AdminLogin />;

  const changeTab = (next: TabId) => {
    setTab(next);
    navigate(`/admin?onglet=${next}`, { keepScroll: true });
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      products,
      orders,
      sheinRequests: requests,
      groupings,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `afaura-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Sauvegarde complète téléchargée !');
  };

  const handleResetStats = () => {
    const now = new Date().toISOString();
    try {
      localStorage.setItem(RESET_STATS_KEY, now);
    } catch {
      /* ignore */
    }
    if (mode === 'local') {
      writeJson(STORAGE_KEYS.visits, []);
    }
    setStatsResetAt(now);
    void loadAll(false);
    notify('Compteurs et journal réinitialisés à zéro.');
  };

  const nouveautes = {
    commandes: countSince(ordersActives, vu.commandes),
    shein: countSince(requestsActives, vu.shein),
  };

  const activeGrouping =
    groupings.find((g) => g.status === 'open') ?? groupings.find((g) => g.status === 'full') ?? null;
  const activeStats = activeGrouping
    ? computeGroupingStats(
        activeGrouping,
        requestsActives,
        settings?.pricing?.tiers?.find((t) => t.fee !== null)?.fee ?? null,
      )
    : null;

  const faqCount =
    settings && settings.faq.length > 0
      ? settings.faq.filter((q) => q.active).length
      : FAQ_PAR_DEFAUT.length;

  const avisCount =
    settings && settings.reviews.length > 0
      ? settings.reviews.length
      : DEFAULT_REVIEWS.length;

  const activeProductsCount = products.filter((p) => p.status === 'active').length;
  const availableModelsCount = products.filter(
    (p) => p.status === 'active' && (p.stock === null || p.stock > 0),
  ).length;

  const compteurs: Record<string, number> = {
    commandes: ordersActives.length,
    shein: requestsActives.length,
    groupages: groupings.filter((g) => g.status === 'open').length,
    produits: products.length,
    faq: faqCount,
    avis: avisCount,
    epuisees: products.reduce(
      (n, p) =>
        n +
        p.variants.reduce(
          (m, g) => m + (g.soldOutOptions ?? []).filter((o) => g.options.includes(o)).length,
          0,
        ),
      0,
    ),
  };

  const openRequests = requestsActives.filter(
    (r) => !['delivered', 'cancelled'].includes(r.status),
  ).length;

  const confirmedOrdersAfterReset = ordersAfterReset.filter(
    (o) => o.paymentStatus === 'confirmed',
  );
  const confirmedRevenue = confirmedOrdersAfterReset.reduce((sum, o) => sum + o.total, 0);
  const inProgressOrders = ordersAfterReset.filter(
    (o) => !['delivered', 'cancelled'].includes(o.orderStatus),
  ).length;

  const totalRealVisits = resetEpoch ? 0 : (visitStats?.total.visites ?? 0);
  const activeFillRate = activeGrouping ? groupingFillRate(activeGrouping) : 0;

  const globalPromo = settings?.promotions.find((p) => p.id === 'promo-globale-site');
  const activePromo = globalPromo?.active
    ? globalPromo
    : settings?.promotions.find((p) => p.active);

  const waveUrl = lienPaiement(settings, 'wave');
  const omUrl = lienPaiement(settings, 'orange_money');

  return (
    <div className="min-h-screen bg-[#FAF3F4] pb-14">
      {/* En-tête ESPACE ADMIN bordeaux satiné fidèle aux captures */}
      <header className="relative overflow-hidden bg-[linear-gradient(135deg,#581127_0%,#420E1D_100%)] text-[#FCE8EE] shadow-md">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-[#E296A9]/15 blur-3xl"
        />

        <div className="container-page relative z-10 pt-4 sm:pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#F4C7D3]/60 bg-white p-0.5 shadow-md">
                <img src={logo} alt="AFAURA" className="size-full rounded-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-[20px] font-bold tracking-wide text-white sm:text-[23px]">
                    ESPACE ADMIN
                  </h1>
                  <span className="rounded-md border border-white/25 bg-white/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    PROPRIÉTAIRE
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[12px] text-[#F4C7D3]">
                  Espace AFAURA · Gestion autonome &amp; Vrais Chiffres
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadAll(true)}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#059669] px-4 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#047857]"
              >
                <Save className={cn('size-3.5', loading && 'animate-pulse')} />
                <span>Diffuser en Direct (PC &amp; Mobile)</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-white/20"
              >
                <ArrowLeft className="size-3.5" />
                <span>Retour au Site</span>
              </button>

              <button
                type="button"
                onClick={handleExportBackup}
                title="Exporter une sauvegarde complète (JSON)"
                aria-label="Exporter une sauvegarde complète"
                className="press grid size-9 cursor-pointer place-items-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
              >
                <Download className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  signOut();
                  navigate('/');
                }}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/20"
              >
                <LogOut className="size-3.5 sm:hidden" />
                <span>Déconnexion</span>
              </button>
            </div>
          </div>

          <nav className="no-scrollbar -mx-4 mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-white/10 px-4 py-3 sm:mx-0 sm:px-0">
            {TABS.map((item) => {
              const Icone = item.icone;
              const actif = tab === item.id;
              const n = item.compte ? (compteurs[item.compte] ?? 0) : null;
              const neuf = nouveautes[item.id as 'commandes' | 'shein'] ?? 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeTab(item.id)}
                  aria-current={actif ? 'page' : undefined}
                  className={cn(
                    'press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-medium transition-all',
                    actif
                      ? 'bg-white font-semibold text-[#581127] shadow-md'
                      : 'text-[#FCE8EE]/90 hover:bg-white/12 hover:text-white',
                  )}
                >
                  <Icone className={cn('size-[15px] shrink-0', actif ? 'text-[#7E1E3C]' : 'text-[#F4C7D3]')} />
                  <span className="whitespace-nowrap">{item.label}</span>

                  {item.pill && (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-bold',
                        actif
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-emerald-600/85 text-white',
                      )}
                    >
                      {item.pill}
                    </span>
                  )}

                  {n !== null && (
                    <span
                      className={cn(
                        'inline-grid min-w-[20px] place-items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                        actif ? 'bg-[#FCE8EE] text-[#7E1E3C]' : 'bg-white/15 text-white',
                      )}
                    >
                      {n}
                    </span>
                  )}

                  {neuf > 0 && (
                    <span
                      aria-label={`${neuf} nouveau(x)`}
                      className="size-2 shrink-0 rounded-full bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="container-page pt-6">
        {isServeurConfigure() ? (
          <ServeurStatus />
        ) : (
          <div className="mb-5 flex items-start gap-2.5 rounded-[18px] border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-3 text-[12.5px] leading-relaxed text-[#541225] shadow-xs">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
            <span>
              <strong className="font-semibold text-[#3D1220]">Mode local — à lire avant d'ouvrir la boutique.</strong>{' '}
              Les modifications restent sur ce navigateur. Branchez le serveur pour synchroniser les commandes des clientes en temps réel.
            </span>
          </div>
        )}

        <div className="mt-2">
          {loading && <p className="mb-3 text-[13px] text-[#8a6470]">Synchronisation en cours…</p>}

          <ErrorBoundary key={tab} label={`l'onglet ${TABS.find((t) => t.id === tab)?.label ?? tab}`}>
            {tab === 'apercu' && (
              <div className="space-y-5">
                {/* Bannière Statistiques 100% Réelles */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-emerald-200 bg-emerald-50/75 px-5 py-4 shadow-xs">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="size-5" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-serif text-[16px] font-bold text-[#3D1220]">
                          Statistiques 100% Réelles
                        </h2>
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                          Zéro estimation fictive
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-[#541225]">
                        Tous les chiffres ci-dessous proviennent exclusivement des vraies interactions et commandes passées sur votre site catalogue.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResetStats}
                    className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#581127] shadow-xs transition-colors hover:bg-[#FFF8FA]"
                  >
                    <RotateCcw className="size-3.5 text-[#7E1E3C]" />
                    <span>Réinitialiser à zéro</span>
                  </button>
                </div>

                {/* 4 Tuiles Chiffres Réels */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  <Stat
                    label="Ventes Réelles"
                    value={formatFcfa(confirmedRevenue)}
                    hint={`${confirmedOrdersAfterReset.length} commande(s) confirmée(s)`}
                    icone={TrendingUp}
                  />
                  <Stat
                    label="Total Commandes"
                    value={String(ordersAfterReset.length)}
                    hint={`${inProgressOrders} en cours de traitement`}
                    hintTone="emerald"
                    icone={ShoppingBag}
                  />
                  <Stat
                    label="Modèles Actifs"
                    value={String(activeProductsCount)}
                    hint={`${availableModelsCount} en stock disponible`}
                    icone={Package}
                  />
                  <Stat
                    label="Visites Réelles"
                    value={String(totalRealVisits)}
                    hint="Consultations réelles enregistrées"
                    icone={Eye}
                  />
                </div>

                {/* Journal d'Activité + Paiements & Liens Rapides */}
                <div className="grid gap-5 lg:grid-cols-[1.75fr_1fr]">
                  {/* Journal d'Activité Réelle des Visiteurs */}
                  <div className="rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Eye className="size-4.5 text-[#7E1E3C]" />
                        <h3 className="font-serif text-[19px] font-bold text-[#3D1220]">
                          Journal d'Activité Réelle des Visiteurs
                        </h3>
                      </div>
                      <span className="text-[12px] font-medium text-[#8a6470]">
                        {activityItems.length} action(s) réelle(s)
                      </span>
                    </div>

                    {activityItems.length === 0 ? (
                      <div className="mt-4 flex min-h-[230px] flex-col items-center justify-center rounded-[18px] border border-[#F4C7D3]/55 bg-[#FAF3F4]/60 px-6 py-10 text-center">
                        <span className="grid size-11 place-items-center rounded-full bg-[#FCE8EE] text-[#C87A90]">
                          <Eye className="size-5" />
                        </span>
                        <h4 className="mt-3 font-serif text-[17px] font-bold text-[#3D1220]">
                          Le catalogue commence à se faire connaître
                        </h4>
                        <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-[#8a6470]">
                          Dès qu'un client visite le site, clique sur un modèle ou ajoute un article au panier, l'action apparaîtra ici en temps réel.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 divide-y divide-[#F4C7D3]/45 rounded-[18px] border border-[#F4C7D3]/60 bg-[#FAF3F4]/50">
                        {activityItems.map((act) => (
                          <div
                            key={act.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-[#3D1220]">
                                {act.title}
                              </p>
                              <p className="text-[12px] text-[#8a6470]">{act.subtitle}</p>
                            </div>
                            <div className="flex items-center gap-2 text-right">
                              <span className="rounded-full bg-[#FCE8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#7E1E3C]">
                                {act.badge}
                              </span>
                              <span className="text-[11px] text-[#8a6470]">{act.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Paiements & Liens Rapides */}
                  <div className="rounded-[24px] border border-[#F4C7D3]/85 bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.12)] sm:p-6">
                    <h3 className="font-serif text-[19px] font-bold text-[#3D1220]">
                      Paiements &amp; Liens Rapides
                    </h3>

                    <div className="mt-4 space-y-3.5">
                      {/* Lien Wave Direct */}
                      <div className="rounded-[18px] border border-[#F4C7D3]/70 bg-[#FAF3F4]/70 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#3D1220]">
                            Lien Wave Direct
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                              settings?.waveNumber || waveUrl
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-[#FCE8EE] text-[#8a6470]',
                            )}
                          >
                            {settings?.waveNumber || waveUrl ? 'Actif' : 'Inactif'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] text-[#541225]">
                          Numéro :{' '}
                          <strong className="font-bold text-[#3D1220]">
                            {settings?.waveNumber || 'Non configuré'}
                          </strong>
                        </p>
                        {waveUrl ? (
                          <a
                            href={waveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0099EE] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0084CE]"
                          >
                            <Smartphone className="size-4" />
                            <span>Tester l'ouverture Wave</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              notify(
                                settings?.waveNumber
                                  ? `Numéro Wave actif : ${settings.waveNumber}. Collez votre lien Wave dans "Logo, Photos & Paiements" pour activer le bouton direct.`
                                  : 'Ajoutez votre numéro et lien Wave dans "Logo, Photos & Paiements".',
                              );
                            }}
                            className="press mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0099EE] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#0084CE]"
                          >
                            <Smartphone className="size-4" />
                            <span>Tester l'ouverture Wave</span>
                          </button>
                        )}
                      </div>

                      {/* Orange Money Direct */}
                      <div className="rounded-[18px] border border-[#F4C7D3]/70 bg-[#FAF3F4]/70 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#3D1220]">
                            Orange Money Direct
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                              settings?.orangeMoneyNumber || omUrl
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-[#FCE8EE] text-[#8a6470]',
                            )}
                          >
                            {settings?.orangeMoneyNumber || omUrl ? 'Actif' : 'Inactif'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] text-[#541225]">
                          Numéro :{' '}
                          <strong className="font-bold text-[#3D1220]">
                            {settings?.orangeMoneyNumber || 'Non configuré'}
                          </strong>{' '}
                          <span className="text-[#8a6470]">(USSD #144#)</span>
                        </p>
                        {omUrl ? (
                          <a
                            href={omUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6600] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#E55B00]"
                          >
                            <Phone className="size-4" />
                            <span>Tester l'ouverture OM (#144#)</span>
                          </a>
                        ) : (
                          <a
                            href="tel:%23144%23"
                            className="press mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6600] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#E55B00]"
                          >
                            <Phone className="size-4" />
                            <span>Tester l'ouverture OM (#144#)</span>
                          </a>
                        )}
                      </div>

                      {/* Statut Promotion */}
                      <div className="rounded-[18px] border border-[#F4C7D3]/70 bg-[#FAF3F4]/70 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#3D1220]">
                            Statut Promotion
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                              activePromo
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-white text-[#8a6470]',
                            )}
                          >
                            {activePromo ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[12px] text-[#8a6470]">
                          {activePromo
                            ? `${activePromo.label}${activePromo.code ? ` · Code ${activePromo.code}` : ''}`
                            : 'Aucune offre active en ce moment'}
                        </p>
                        <button
                          type="button"
                          onClick={() => changeTab('promotions')}
                          className="press mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#581127] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xs transition-colors hover:bg-[#3D1220]"
                        >
                          <Tag className="size-4" />
                          <span>Gérer les promotions</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Prochain groupage + Raccourcis atelier conservés */}
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded-[24px] border border-[#F4C7D3] bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.14)] sm:p-6">
                    <div className="flex items-center justify-between gap-2">
                      <p className="eyebrow">Prochain groupage</p>
                      {activeGrouping && (
                        <span className="rounded-full border border-[#F4C7D3] bg-[#FCE8EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#581127]">
                          {activeGrouping.status === 'open' ? 'Ouvert' : 'Complet'}
                        </span>
                      )}
                    </div>

                    {activeGrouping ? (
                      <>
                        <p className="mt-2 font-serif text-[20px] font-bold text-[#3D1220]">
                          {activeGrouping.reference}
                          {activeGrouping.destination ? ` · ${activeGrouping.destination}` : ''}
                        </p>
                        <p className="mt-1 text-[13.5px] text-[#541225]">
                          <strong className="font-semibold tabular-nums">{groupingCount(activeGrouping)}</strong> /{' '}
                          <span className="tabular-nums">{activeGrouping.maxOrders}</span> commandes (
                          <strong className="font-semibold tabular-nums">{activeFillRate} %</strong>)
                          {activeGrouping.closingDate
                            ? ` · clôture le ${formatDate(activeGrouping.closingDate)}`
                            : ' · date non fixée'}
                        </p>

                        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#FCE8EE]">
                          <div
                            className="h-full rounded-full bg-[linear-gradient(90deg,#7E1E3C,#E296A9)] transition-all duration-500"
                            style={{ width: `${Math.min(100, activeFillRate)}%` }}
                          />
                        </div>

                        {activeStats && activeStats.margin !== null && (
                          <p className="mt-3 text-[13px] text-[#8a6470]">
                            Marge estimée :{' '}
                            <strong className="font-semibold text-[#3D1220]">
                              {formatFcfa(activeStats.margin)}
                            </strong>
                            {activeStats.breakEven !== null &&
                              ` · rentable à partir de ${activeStats.breakEven} commandes`}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => changeTab('groupages')}
                          className="press mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-2 text-[12.5px] font-semibold text-[#7E1E3C] transition-colors hover:bg-[#FCE8EE]"
                        >
                          Gérer les groupages
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="mt-2 font-serif text-[20px] font-bold text-[#3D1220]">
                          Aucun groupage ouvert
                        </p>
                        <p className="mt-1 text-[13.5px] text-[#8a6470]">
                          {settings?.nextGroupingDate
                            ? `Date de repli configurée : ${formatDate(settings.nextGroupingDate)}`
                            : 'Aucune date affichée sur le site.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => changeTab('groupages')}
                          className="button-3d-rose-fonce press mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[12.5px] font-semibold text-white"
                        >
                          Créer un groupage
                        </button>
                      </>
                    )}
                  </div>

                  <div className="rounded-[24px] border border-[#F4C7D3] bg-[linear-gradient(135deg,#FFF9FA_0%,#FCE8EE_100%)] p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.14)] sm:p-6">
                    <p className="eyebrow">Raccourcis atelier</p>
                    <h2 className="mt-1.5 font-serif text-[20px] font-bold text-[#3D1220]">
                      Outils &amp; gestion avancée
                    </h2>
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => changeTab('shein')}
                        className="press flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-3 text-left text-[13px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Demandes SHEIN</span>
                        <span className="rounded-full bg-[#FCE8EE] px-2 py-0.5 text-[11px] tabular-nums text-[#7E1E3C]">
                          {openRequests}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => changeTab('documents')}
                        className="press flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-3 text-left text-[13px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Devis &amp; factures</span>
                        <FileText className="size-4 text-[#7E1E3C]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => changeTab('tarification')}
                        className="press flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-3 text-left text-[13px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Tarification</span>
                        <LayoutGrid className="size-4 text-[#7E1E3C]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => changeTab('visites')}
                        className="press flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-3 text-left text-[13px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Statistiques visites</span>
                        <BarChart3 className="size-4 text-[#7E1E3C]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'commandes' && (
              <AdminOrders
                orders={orders}
                products={products}
                reload={() => loadAll(false)}
                onOpenDocuments={() => changeTab('documents')}
                newSince={depuis.commandes}
              />
            )}
            {tab === 'produits' && (
              <AdminProducts
                products={products}
                reload={() => loadAll(false)}
                onOpenNuanciers={() => changeTab('nuanciers')}
              />
            )}
            {tab === 'nuanciers' && (
              <AdminNuanciers products={products} reload={() => loadAll(false)} />
            )}
            {tab === 'faq' && <AdminFaq reload={() => loadAll(false)} />}
            {tab === 'avis' && <AdminReviews products={products} reload={() => loadAll(false)} />}
            {tab === 'promotions' && (
              <AdminPromotions groupings={groupings} reload={() => loadAll(false)} />
            )}
            {tab === 'reglages' && <AdminSettings />}
            {tab === 'shein' && (
              <AdminShein
                requests={requests}
                reload={() => loadAll(false)}
                groupings={groupings}
                newSince={depuis.shein}
              />
            )}
            {tab === 'groupages' && settings && (
              <AdminGroupings
                groupings={groupings}
                requests={requestsActives}
                thresholds={settings.alertThresholds}
                fallbackFee={settings.pricing?.tiers?.find((t) => t.fee !== null)?.fee ?? null}
                whatsappConfigured={isWhatsappConfigured(settings.whatsappNumber)}
                reload={() => loadAll(false)}
              />
            )}
            {tab === 'tarification' && <AdminPricing groupings={groupings} />}
            {tab === 'documents' && <AdminDocuments sheinRequests={requestsActives} />}
            {tab === 'visites' && <AdminVisits refreshToken={refreshToken} />}
          </ErrorBoundary>
        </div>

        {mode === 'local' && tab === 'reglages' && (
          <p className="mt-8 text-[12px] text-[#8a6470]">
            Rappel : en mode local, ces réglages ne s'appliquent qu'à ce navigateur.
          </p>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  hintTone = 'muted',
  icone: Icone,
}: {
  label: string;
  value: string;
  hint: string;
  hintTone?: 'muted' | 'emerald';
  icone: LucideIcon;
}) {
  return (
    <div className="rounded-[22px] border border-[#F4C7D3]/85 bg-white p-4 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.14)] transition-transform duration-200 hover:-translate-y-0.5 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-semibold text-[#541225]">{label}</p>
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#F4C7D3]/80 bg-[linear-gradient(135deg,#FFF8FA,#FCE8EE)] text-[#7E1E3C]">
          <Icone className="size-[15px]" />
        </span>
      </div>
      <p className="mt-2 font-serif text-[26px] font-bold leading-none tabular-nums text-[#3D1220] sm:text-[30px]">
        {value}
      </p>
      <p
        className={cn(
          'mt-2 text-[12px]',
          hintTone === 'emerald' ? 'font-semibold text-emerald-700' : 'text-[#8a6470]',
        )}
      >
        {hint}
      </p>
    </div>
  );
}
