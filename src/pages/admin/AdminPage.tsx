import {
  BarChart3, Calendar, FileText, LayoutGrid, LogOut, Package, RefreshCw, Settings2,
  Palette, ShieldAlert, ShoppingBag, Tag, TrendingUp, Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/src/components/ui/Button';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { useAdminAuth } from '@/src/hooks/useAdminAuth';
import { useSettings } from '@/src/hooks/useSettings';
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

/*
 * Les onglets, avec leur icône et ce qu'ils comptent.
 *
 * L'icône n'est pas une décoration : sur un téléphone, la barre défile et
 * les mots se ressemblent. Une forme se reconnaît du coin de l'œil, un mot
 * doit se lire. Le compteur, lui, répond à la question qu'on se pose avant
 * d'ouvrir l'onglet — « y a-t-il quelque chose à faire ici ? ».
 */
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
  const { search, navigate } = useRouter();

  const [tab, setTab] = useState<TabId>((search.get('onglet') as TabId) ?? 'apercu');
  // Référence figée à l'ouverture de l'écran : ce qui est arrivé depuis.
  const [depuis] = useState(() => ({ commandes: lastSeen('commandes'), shein: lastSeen('shein') }));
  const [vu, setVu] = useState(depuis);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<SheinRequest[]>([]);
  const [groupings, setGroupings] = useState<Grouping[]>([]);
  const [loading, setLoading] = useState(true);
  // Compteur d'actualisations : l'onglet Visites recharge ses chiffres quand
  // la boutique appuie sur « Actualiser », sans second bouton à elle.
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

  // Ouvrir l'onglet fait retomber son compteur ; `depuis` garde la référence
  // pour continuer à signaler les lignes concernées.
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

  /*
   * Les lignes à la corbeille sortent de tous les comptes : une commande
   * rangée là ne doit plus peser sur un paiement en attente, sur le
   * remplissage d'un groupage, ni sur le repère des nouveautés. Les listes,
   * elles, reçoivent tout — c'est ainsi qu'elles affichent la corbeille.
   */
  const ordersActives = orders.filter((o) => !o.deletedAt);
  const requestsActives = requests.filter((r) => !r.deletedAt);

  /*
   * Repère « nouveau depuis ma dernière visite ».
   *
   * `depuis` sert à marquer les lignes et reste figé pendant la visite : une
   * commande consultée ne doit pas cesser d'être signalée sous les yeux de la
   * boutique. Le compteur de l'onglet, lui, retombe dès qu'elle l'ouvre.
   */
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

  /*
   * Ce que chaque onglet annonce dans sa pastille.
   *
   * On compte ce qui est ACTIF, pas ce qui existe : une commande à la
   * corbeille ne demande rien, et un chiffre qui ne descend jamais finit
   * par ne plus être lu. Les groupages ouverts, de même — un départ clos
   * n'attend plus personne.
   */
  const compteurs: Record<string, number> = {
    commandes: ordersActives.length,
    shein: requestsActives.length,
    groupages: groupings.filter((g) => g.status === 'open').length,
    produits: products.filter((p) => p.status === 'active').length,
    /* Ce qui appelle une décision, ce sont les teintes parties : une
       pastille « 12 » dit « douze choses ne sont plus commandables ». */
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

  return (
    <div className="pb-8">
      {/*
       * UN BANDEAU, ET NON UNE PAGE BLANCHE DE PLUS.
       *
       * L'administration se tenait sur le même fond que la boutique : en
       * passant de l'une à l'autre, rien ne disait qu'on avait changé de
       * monde. Un bandeau sombre le dit d'un coup d'œil, et il tient les
       * onglets avec lui — l'entête et la navigation forment un seul bloc
       * qui ne se disperse pas quand l'écran rétrécit.
       */}
      <header className="bg-[#581127] text-[#FCE8EE]">
        <div className="container-page pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#E296A9]">
                Espace administrateur
              </p>
              <h1 className="mt-1 truncate font-display text-[26px] leading-tight text-white sm:text-[30px]">
                Tableau de bord
              </h1>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => void loadAll()}
                className="press inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-white/20"
              >
                <RefreshCw className="size-4 text-[#F4C7D3]" />
                <span className="hidden sm:inline">Actualiser</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  // Quitter ramène sur la boutique : rester sur l'écran de
                  // connexion donne l'impression d'être coincée dans l'admin.
                  signOut();
                  navigate('/');
                }}
                className="press inline-flex items-center gap-1.5 rounded-full border border-[#E296A9]/30 bg-[#3d0b1b] px-3.5 py-2 text-[13px] font-medium text-[#F4C7D3] transition-colors hover:bg-[#4a0f22]"
              >
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Quitter</span>
              </button>
            </div>
          </div>


          {/*
           * La barre défile horizontalement sur un téléphone et tient sur
           * une ligne à partir d'une tablette. Pas de menu replié : un
           * onglet caché derrière trois points est un onglet qu'on
           * n'ouvre plus.
           */}
          <nav className="no-scrollbar -mx-4 mt-4 flex flex-nowrap gap-1.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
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
                    'press inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors',
                    actif
                      ? 'bg-white text-[#581127] shadow-sm'
                      : 'text-[#FCE8EE]/80 hover:bg-white/10 hover:text-white',
                  )}
                >
                  <Icone className="size-[15px] shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                  {n > 0 && (
                    <span
                      className={cn(
                        'inline-grid min-w-[20px] place-items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                        actif ? 'bg-[#581127]/10 text-[#581127]' : 'bg-white/15 text-white',
                      )}
                    >
                      {n}
                    </span>
                  )}
                  {/* Le point rose signale ce qui est arrivé depuis la
                      dernière visite — une pastille de plus serait illisible
                      à côté du compteur. */}
                  {neuf > 0 && (
                    <span
                      aria-label={`${neuf} nouveau(x)`}
                      className="size-1.5 shrink-0 rounded-full bg-[#E296A9]"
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
        <div className="mt-5 flex items-start gap-2.5 rounded-[--radius-md] bg-blush/60 px-4 py-3 text-[12.5px] leading-relaxed text-graphite">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong className="font-medium">Mode local — à lire avant d'ouvrir la boutique.</strong>{' '}
            Tout est enregistré dans ce navigateur, sur cet appareil, et nulle part ailleurs. Une
            commande envoyée depuis le téléphone d'une cliente reste sur son téléphone :{' '}
            <strong className="font-medium">elle n'apparaîtra pas dans cette liste</strong>, et les
            étapes que vous faites avancer ici ne remonteront pas sur sa page Suivi. C'est parfait
            pour essayer le site, pas pour vendre. Branchez le serveur (voir README) avant la
            première vraie commande.
          </span>
        </div>
        )}


      <div className="mt-8">
        {loading && <p className="text-[13px] text-stone">Chargement…</p>}

        {/* Une erreur dans un onglet ne doit jamais vider toute la page :
            elle reste ici, et les autres onglets restent utilisables.
            La `key` remonte le filet à chaque changement d'onglet. */}
        <ErrorBoundary key={tab} label={`l'onglet ${TABS.find((t) => t.id === tab)?.label ?? tab}`}>
        {tab === 'apercu' && (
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
            <div className="col-span-2 rounded-[--radius-lg] border border-line bg-white p-5 lg:col-span-2">
              <p className="eyebrow">Prochain groupage</p>
              {activeGrouping ? (
                <>
                  <p className="mt-2 text-[18px]">
                    {activeGrouping.reference}
                    {activeGrouping.destination ? ` · ${activeGrouping.destination}` : ''}
                  </p>
                  <p className="mt-1 text-[13.5px] text-stone">
                    {groupingCount(activeGrouping)} / {activeGrouping.maxOrders} commandes (
                    {groupingFillRate(activeGrouping)} %)
                    {activeGrouping.closingDate
                      ? ` · clôture le ${formatDate(activeGrouping.closingDate)}`
                      : ' · date non fixée'}
                  </p>
                  {activeStats && activeStats.margin !== null && (
                    <p className="mt-1 text-[13px] text-stone">
                      Marge estimée : {formatFcfa(activeStats.margin)}
                      {activeStats.breakEven !== null &&
                        ` · rentable à partir de ${activeStats.breakEven} commandes`}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => changeTab('groupages')}
                    className="mt-2 text-[13px] text-mauve underline underline-offset-2"
                  >
                    Gérer les groupages
                  </button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-[18px]">Aucun groupage ouvert</p>
                  <p className="mt-1 text-[13.5px] text-stone">
                    {settings?.nextGroupingDate
                      ? `Date de repli configurée : ${formatDate(settings.nextGroupingDate)}`
                      : 'Aucune date affichée sur le site.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => changeTab('groupages')}
                    className="mt-2 text-[13px] text-mauve underline underline-offset-2"
                  >
                    Créer un groupage
                  </button>
                </>
              )}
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
          <p className="mt-8 text-[12px] text-stone">
            Rappel : en mode local, ces réglages ne s'appliquent qu'à ce navigateur.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Une tuile de chiffre.
 *
 * L'icône n'est pas une décoration : sur un téléphone, les quatre tuiles
 * tiennent en deux colonnes et les intitulés se ressemblent tous
 * (« Commandes », « Demandes SHEIN »…). L'icône se reconnaît avant que le
 * texte ne soit lu, ce qui rend le coup d'œil possible à une main.
 */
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
    <div className="rounded-[--radius-lg] border border-line bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="eyebrow">{label}</p>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#FCE8EE] text-[#581127]">
          <Icone className="size-[15px]" />
        </span>
      </div>
      <p className="mt-2 font-display text-[26px] leading-none sm:text-[28px]">{value}</p>
      <p className="mt-2 text-[12.5px] text-stone">{hint}</p>
    </div>
  );
}
