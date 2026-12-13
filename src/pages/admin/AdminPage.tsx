import {
  BarChart3, Calendar, ExternalLink, FileText, LayoutGrid, LogOut, Package, RefreshCw, Settings2,
  Palette, ShieldAlert, ShoppingBag, Tag, TrendingUp, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { NoeudFleur } from '@/src/components/brand/NoeudFleur';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { useAdminAuth } from '@/src/hooks/useAdminAuth';
import { useSettings } from '@/src/hooks/useSettings';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { cn } from '@/src/lib/cn';
import { formatDate, formatFcfa } from '@/src/lib/format';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { db, isServeurConfigure } from '@/src/services';
import { groupingCount, groupingFillRate } from '@/src/hooks/useGroupings';
import { isWhatsappConfigured } from '@/src/lib/whatsapp';
import { countSince, lastSeen, markSeen } from '@/src/lib/adminSeen';
import type { Grouping, Order, Product, SheinRequest } from '@/src/types';
import { AdminGroupings, computeGroupingStats } from './AdminGroupings';
import { AdminNuanciers } from './AdminNuanciers';
import { AdminDocuments } from './AdminDocuments';
import { AdminLogin } from './AdminLogin';
import { ServeurStatus } from '@/src/components/admin/ServeurStatus';
import { AdminPricing } from './AdminPricing';
import { AdminOrders } from './AdminOrders';
import { AdminProducts } from './AdminProducts';
import { AdminSettings } from './AdminSettings';
import { AdminShein } from './AdminShein';
import { AdminVisits } from './AdminVisits';

const TABS = [
  { id: 'apercu', label: 'Aperçu', icone: TrendingUp, compte: null },
  { id: 'commandes', label: 'Commandes', icone: ShoppingBag, compte: 'commandes' },
  { id: 'shein', label: 'SHEIN', icone: Tag, compte: 'shein' },
  { id: 'groupages', label: 'Groupages', icone: Calendar, compte: 'groupages' },
  { id: 'tarification', label: 'Tarification', icone: LayoutGrid, compte: null },
  { id: 'documents', label: 'Devis & factures', icone: FileText, compte: null },
  { id: 'produits', label: 'Catalogue', icone: Package, compte: 'produits' },
  { id: 'nuanciers', label: 'Nuanciers', icone: Palette, compte: 'epuisees' },
  { id: 'visites', label: 'Visites', icone: BarChart3, compte: null },
  { id: 'reglages', label: 'Réglages', icone: Settings2, compte: null },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function AdminPage() {
  const { authenticated, signOut, mode } = useAdminAuth();
  const { settings, refresh: refreshSettings } = useSettings();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;
  const { search, navigate } = useRouter();

  const [tab, setTab] = useState<TabId>((search.get('onglet') as TabId) ?? 'apercu');
  const [depuis] = useState(() => ({ commandes: lastSeen('commandes'), shein: lastSeen('shein') }));
  const [vu, setVu] = useState(depuis);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<SheinRequest[]>([]);
  const [groupings, setGroupings] = useState<Grouping[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  useSeo({ title: 'Administration', description: 'Espace administrateur.', noIndex: true });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [p, o, s, g] = await Promise.all([
        db.listProducts(),
        db.listOrders(),
        db.listSheinRequests(),
        db.listGroupings(),
      ]);
      setProducts(p);
      setOrders(o);
      setRequests(s);
      setGroupings(g);
      await refreshSettings();
      setRefreshToken((n) => n + 1);
    } finally {
      setLoading(false);
    }
  }, [refreshSettings]);

  useEffect(() => {
    if (authenticated) void loadAll();
  }, [authenticated, loadAll]);

  useEffect(() => {
    if (tab !== 'commandes' && tab !== 'shein') return;
    markSeen(tab);
    setVu((current) => ({ ...current, [tab]: new Date().toISOString() }));
  }, [tab, orders.length, requests.length]);

  if (!authenticated) return <AdminLogin />;

  const changeTab = (next: TabId) => {
    setTab(next);
    navigate(`/admin?onglet=${next}`, { keepScroll: true });
  };

  const ordersActives = orders.filter((o) => !o.deletedAt);
  const requestsActives = requests.filter((r) => !r.deletedAt);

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

  const compteurs: Record<string, number> = {
    commandes: ordersActives.length,
    shein: requestsActives.length,
    groupages: groupings.filter((g) => g.status === 'open').length,
    produits: products.filter((p) => p.status === 'active').length,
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

  const pendingPayments = ordersActives.filter((o) => o.paymentStatus !== 'confirmed').length;
  const openRequests = requestsActives.filter(
    (r) => !['delivered', 'cancelled'].includes(r.status),
  ).length;
  const confirmedRevenue = ordersActives
    .filter((o) => o.paymentStatus === 'confirmed')
    .reduce((sum, o) => sum + o.total, 0);

  const activeFillRate = activeGrouping ? groupingFillRate(activeGrouping) : 0;

  return (
    <div className="min-h-screen bg-[#FAF3F4] pb-12">
      {/* En-tête satiné AFAURA : signature visuelle cohérente avec la boutique */}
      <header className="cadre-3d-bordeaux relative overflow-hidden rounded-b-[26px] text-[#FCE8EE] sm:rounded-b-[34px]">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-[#E296A9]/18 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full bg-white/10 blur-3xl"
        />

        <div className="container-page relative z-10 pt-5 sm:pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[#F4C7D3]/45 bg-white/95 p-1.5 shadow-md">
                <img src={logo} alt="AFAURA" className="size-full object-contain" />
                <span className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2">
                  <NoeudFleur className="w-7" />
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#F4C7D3]">
                  Espace AFAURA · Atelier interne
                </p>
                <h1 className="mt-0.5 truncate font-serif text-[24px] font-bold leading-tight text-white sm:text-[30px]">
                  Tableau de bord
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-2 text-[12.5px] font-medium text-[#FCE8EE] backdrop-blur-xs transition-colors hover:bg-white/20 hover:text-white"
              >
                <ExternalLink className="size-3.5 text-[#F4C7D3]" />
                <span className="hidden sm:inline">Voir le site</span>
              </button>
              <button
                type="button"
                onClick={() => void loadAll()}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/12 px-3.5 py-2 text-[12.5px] font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/22"
              >
                <RefreshCw className={cn('size-3.5 text-[#F4C7D3]', loading && 'animate-spin')} />
                <span className="hidden sm:inline">Actualiser</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  navigate('/');
                }}
                className="press inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F4C7D3]/35 bg-[#3D1220]/80 px-3.5 py-2 text-[12.5px] font-semibold text-[#FCE8EE] transition-colors hover:bg-[#3D1220]"
              >
                <LogOut className="size-3.5 text-[#F4C7D3]" />
                <span className="hidden sm:inline">Quitter</span>
              </button>
            </div>
          </div>

          <nav className="no-scrollbar -mx-4 mt-5 flex flex-nowrap gap-1.5 overflow-x-auto px-4 pb-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {TABS.map((item) => {
              const Icone = item.icone;
              const actif = tab === item.id;
              const n = item.compte ? compteurs[item.compte] : 0;
              const neuf = nouveautes[item.id as 'commandes' | 'shein'] ?? 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeTab(item.id)}
                  aria-current={actif ? 'page' : undefined}
                  className={cn(
                    'press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-all',
                    actif
                      ? 'bg-white font-semibold text-[#581127] shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35)]'
                      : 'border border-white/10 bg-white/8 text-[#FCE8EE]/90 hover:bg-white/18 hover:text-white',
                  )}
                >
                  <Icone className={cn('size-[15px] shrink-0', actif ? 'text-[#7E1E3C]' : 'text-[#F4C7D3]')} />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {n > 0 && (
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
                      className="size-2 shrink-0 rounded-full bg-[#F4C7D3]"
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
          <div className="flex items-start gap-2.5 rounded-[18px] border border-[#F4C7D3] bg-[#FFF8FA] px-4 py-3 text-[12.5px] leading-relaxed text-[#541225] shadow-xs">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
            <span>
              <strong className="font-semibold text-[#3D1220]">Mode local — à lire avant d'ouvrir la boutique.</strong>{' '}
              Tout est enregistré dans ce navigateur, sur cet appareil, et nulle part ailleurs. Une
              commande envoyée depuis le téléphone d'une cliente reste sur son téléphone :{' '}
              <strong className="font-semibold text-[#3D1220]">elle n'apparaîtra pas dans cette liste</strong>, et les
              étapes que vous faites avancer ici ne remonteront pas sur sa page Suivi. C'est parfait
              pour essayer le site, pas pour vendre. Branchez le serveur avant la première vraie commande.
            </span>
          </div>
        )}

        <div className="mt-6">
          {loading && <p className="text-[13px] text-[#8a6470]">Chargement…</p>}

          <ErrorBoundary key={tab} label={`l'onglet ${TABS.find((t) => t.id === tab)?.label ?? tab}`}>
            {tab === 'apercu' && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  <Stat label="Commandes" value={String(ordersActives.length)} hint={`${pendingPayments} paiement(s) à vérifier`} icone={ShoppingBag} />
                  <Stat label="Demandes SHEIN" value={String(requestsActives.length)} hint={`${openRequests} en cours`} icone={Tag} />
                  <Stat label="Produits en vente" value={String(products.filter((p) => p.status === 'active').length)} hint={`${products.length} au total`} icone={Package} />
                  <Stat
                    label="Encaissé confirmé"
                    value={formatFcfa(confirmedRevenue)}
                    hint="Commandes marquées payées"
                    icone={Wallet}
                  />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Carte Prochain groupage */}
                  <div className="rounded-[24px] border border-[#F4C7D3] bg-white p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.16)] sm:p-6">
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

                  {/* Carte Accès rapides atelier */}
                  <div className="rounded-[24px] border border-[#F4C7D3] bg-[linear-gradient(135deg,#FFF9FA_0%,#FCE8EE_100%)] p-5 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.14)] sm:p-6">
                    <p className="eyebrow">Raccourcis atelier</p>
                    <h2 className="mt-1.5 font-serif text-[20px] font-bold text-[#3D1220]">
                      Actions rapides du jour
                    </h2>
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => changeTab('commandes')}
                        className="press flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-3 text-left text-[13px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Commandes</span>
                        <span className="rounded-full bg-[#FCE8EE] px-2 py-0.5 text-[11px] tabular-nums text-[#7E1E3C]">
                          {ordersActives.length}
                        </span>
                      </button>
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
                        onClick={() => changeTab('produits')}
                        className="press flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-3 text-left text-[13px] font-semibold text-[#3D1220] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Catalogue</span>
                        <Package className="size-4 text-[#7E1E3C]" />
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
                        onClick={() => changeTab('reglages')}
                        className="press col-span-2 flex cursor-pointer items-center justify-between rounded-[16px] border border-[#F4C7D3] bg-white px-3.5 py-2.5 text-left text-[13px] font-semibold text-[#581127] transition-colors hover:border-[#7E1E3C]"
                      >
                        <span>Modifier le logo, les photos du site, les avis &amp; Wave/OM</span>
                        <Settings2 className="size-4 text-[#7E1E3C]" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'commandes' && (
              <AdminOrders orders={orders} reload={loadAll} newSince={depuis.commandes} />
            )}
            {tab === 'shein' && (
              <AdminShein
                requests={requests}
                reload={loadAll}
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
                reload={loadAll}
              />
            )}
            {tab === 'tarification' && <AdminPricing groupings={groupings} />}
            {tab === 'documents' && <AdminDocuments sheinRequests={requestsActives} />}
            {tab === 'produits' && <AdminProducts products={products} reload={loadAll} />}
            {tab === 'nuanciers' && <AdminNuanciers products={products} reload={loadAll} />}
            {tab === 'visites' && <AdminVisits refreshToken={refreshToken} />}
            {tab === 'reglages' && <AdminSettings />}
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
  icone: Icone,
}: {
  label: string;
  value: string;
  hint: string;
  icone: LucideIcon;
}) {
  return (
    <div className="rounded-[22px] border border-[#F4C7D3]/85 bg-white p-4 shadow-[0_14px_34px_-18px_rgba(126,30,60,0.16)] transition-transform duration-200 hover:-translate-y-0.5 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="eyebrow">{label}</p>
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-[#F4C7D3]/80 bg-[linear-gradient(135deg,#FFF8FA,#FCE8EE)] text-[#7E1E3C]">
          <Icone className="size-[15px]" />
        </span>
      </div>
      <p className="mt-2 font-serif text-[26px] font-bold leading-none tabular-nums text-[#3D1220] sm:text-[30px]">
        {value}
      </p>
      <p className="mt-2 text-[12.5px] text-[#8a6470]">{hint}</p>
    </div>
  );
}
