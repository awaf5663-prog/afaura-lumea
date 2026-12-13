import { Suspense, lazy, useState } from "react";
import { BoutiqueEnPause } from "@/src/components/brand/BoutiqueEnPause";
import { CompagnonNoel } from "@/src/components/brand/CompagnonNoel";
import { EcranEntree } from "@/src/components/brand/EcranEntree";
import { PersonnageCatalogue } from "@/src/components/brand/PersonnageCatalogue";
import { PersonnageCoureur } from "@/src/components/brand/PersonnageCoureur";
import { PersonnageServices } from "@/src/components/brand/PersonnageServices";
import { PetalesRoses } from "@/src/components/brand/PetalesRoses";
import { BOUTIQUE_EN_PAUSE } from "@/src/config/site";
import { CartDrawer } from "@/src/components/cart/CartDrawer";
import { ErrorBoundary } from "@/src/components/ErrorBoundary";
import { BottomNav } from "@/src/components/layout/BottomNav";
import { Footer } from "@/src/components/layout/Footer";
import { Header } from "@/src/components/layout/Header";
import { WhatsAppFab } from "@/src/components/layout/WhatsAppFab";
import { AdminAuthProvider } from "@/src/hooks/useAdminAuth";
import { CartProvider } from "@/src/hooks/useCart";
import { FavorisProvider } from "@/src/hooks/useFavoris";
import { SettingsProvider } from "@/src/hooks/useSettings";
import { ToastProvider } from "@/src/hooks/useToast";
import { RouterProvider, matchPath, useRouter } from "@/src/lib/router";
import { useVersionCheck } from "@/src/hooks/useVersionCheck";
import { useVisitTracking } from "@/src/hooks/useVisitTracking";

import { CartPage } from "@/src/pages/CartPage";
import { CheckoutPage } from "@/src/pages/CheckoutPage";

import { HomePage } from "@/src/pages/HomePage";

import { ProductPage } from "@/src/pages/ProductPage";
import { ShopPage } from "@/src/pages/ShopPage";

import { SheinPage } from "@/src/pages/SheinPage";
import { SheinRequestPage } from "@/src/pages/SheinRequestPage";

/*
 * L'administration est chargée à la demande, et pas avec le reste du site.
 *
 * Elle pèse plus lourd que la boutique entière — tableaux, calculateur de
 * groupage, éditeur de fiches — et aucune cliente ne l'ouvrira jamais.
 * Statiquement importée, elle partait pourtant dans le même fichier : chaque
 * visiteuse la téléchargeait avant de voir un seul foulard, sur une connexion
 * mobile qui n'a pas de temps à perdre.
 */
/*
 * Ces pages-là non plus n'ont pas à voyager avec la boutique : on les ouvre
 * après avoir vu les articles, ou jamais. Chacune arrive quand on y va.
 */
const AboutPage = lazy(() =>
  import("@/src/pages/AboutPage").then((m) => ({ default: m.AboutPage })),
);
const FaqPage = lazy(() =>
  import("@/src/pages/FaqPage").then((m) => ({ default: m.FaqPage })),
);
const HowItWorksPage = lazy(() =>
  import("@/src/pages/HowItWorksPage").then((m) => ({
    default: m.HowItWorksPage,
  })),
);
const SizeGuidePage = lazy(() =>
  import("@/src/pages/SizeGuidePage").then((m) => ({
    default: m.SizeGuidePage,
  })),
);
const TrackingPage = lazy(() =>
  import("@/src/pages/TrackingPage").then((m) => ({ default: m.TrackingPage })),
);
const SheinConfirmationPage = lazy(() =>
  import("@/src/pages/SheinConfirmationPage").then((m) => ({
    default: m.SheinConfirmationPage,
  })),
);
const ConfirmationPage = lazy(() =>
  import("@/src/pages/ConfirmationPage").then((m) => ({
    default: m.ConfirmationPage,
  })),
);
const FavorisPage = lazy(() =>
  import("@/src/pages/FavorisPage").then((m) => ({ default: m.FavorisPage })),
);
const NotFoundPage = lazy(() =>
  import("@/src/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);

const AdminPage = lazy(() =>
  import("@/src/pages/admin/AdminPage").then((m) => ({ default: m.AdminPage })),
);

function Routes() {
  const { path } = useRouter();

  const product = matchPath("/produit/:slug", path);
  if (product) return <ProductPage slug={product.slug} />;

  const confirmation = matchPath("/confirmation/:orderNumber", path);
  if (confirmation)
    return <ConfirmationPage orderNumber={confirmation.orderNumber} />;

  const sheinConfirmation = matchPath(
    "/shein/confirmation/:requestNumber",
    path,
  );
  if (sheinConfirmation)
    return (
      <SheinConfirmationPage requestNumber={sheinConfirmation.requestNumber} />
    );

  switch (path) {
    case "/":
      return <HomePage />;
    case "/boutique":
      return <ShopPage />;
    case "/favoris":
      return <FavorisPage />;
    case "/panier":
      return <CartPage />;
    case "/commander":
      return <CheckoutPage />;
    case "/shein":
      return <SheinPage />;
    case "/shein/demande":
      return <SheinRequestPage />;
    case "/comment-ca-marche":
      return <HowItWorksPage />;
    case "/suivi":
      return <TrackingPage />;
    case "/faq":
      return <FaqPage />;
    case "/a-propos":
      return <AboutPage />;
    case "/guide-des-tailles":
      return <SizeGuidePage />;
    case "/admin":
      return <AdminPage />;
    default:
      return <NotFoundPage />;
  }
}

function Shell() {
  const { path } = useRouter();
  const [cartOpen, setCartOpen] = useState(false);
  const isAdmin = path.startsWith("/admin");
  /*
   * Le bouton WhatsApp flotte au-dessus de la page, à hauteur fixe. Sur le
   * panier et la commande, il tombait pile sur le récapitulatif et masquait
   * un montant — la remise, le total. Un chiffre à moitié caché sur un écran
   * de paiement fait douter du reste.
   *
   * On le retire donc de ces deux pages. La cliente n'y perd rien : le pied
   * de page porte le numéro WhatsApp sur TOUTES les pages, et l'écran de
   * commande le répète sous le bouton d'envoi. Le bouton flottant reste
   * partout ailleurs, où il n'a rien d'important à recouvrir.
   */
  const pageDeMontants = path === "/panier" || path === "/commander";
  // Une version plus récente est en ligne : on recharge sur les pages
  // tranquilles, on propose sur celles où quelqu'un est en train de saisir.
  const { nouvelleVersion, recharger } = useVersionCheck(path);
  // Comptage de la fréquentation (hors administration).
  useVisitTracking(path);

  return (
    <div className="flex min-h-dvh w-full max-w-full flex-col overflow-x-clip">
      {/* Le rideau d'entrée se pose par-dessus la page, qui se charge dessous. */}
      {!isAdmin && <EcranEntree />}
      {/* Pétales sur tout le site ; sapin de Noël uniquement à l'accueil ;
          conseillères 3D dédiées pour le catalogue, les services et le suivi global. */}
      {!isAdmin && <PetalesRoses />}
      {path === "/" && <CompagnonNoel />}
      {(path === "/boutique" || path.startsWith("/produit/")) && <PersonnageCatalogue />}
      {(path === "/shein" || path === "/shein/demande") && <PersonnageServices />}
      {!isAdmin && !pageDeMontants && <PersonnageCoureur />}

      {nouvelleVersion && (
        <div className="animate-fade sticky top-0 z-[90] flex flex-wrap items-center justify-center gap-3 bg-ink px-4 py-2.5 text-center text-[12.5px] text-ivory">
          Une version plus récente du site est en ligne.
          <button
            type="button"
            onClick={recharger}
            className="press rounded-full bg-ivory px-3.5 py-1.5 text-[12.5px] font-medium text-ink"
          >
            Recharger
          </button>
        </div>
      )}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-ivory"
      >
        Aller au contenu
      </a>

      {!isAdmin && <Header onOpenCart={() => setCartOpen(true)} />}

      <main id="contenu" className="min-w-0 flex-1 overflow-x-clip">
        {/* Le reste de la page (entête, menu, panier) survit à une erreur de
            rendu : la cliente garde de quoi naviguer au lieu d'une page vide. */}
        <ErrorBoundary
          key={path}
          label="cette page"
          className="container-page my-10"
        >
          {/*
            Les pages chargées à la demande arrivent avec un temps de retard.
            Une seule attente les couvre toutes, discrète : la boutique et
            l'accueil, eux, sont dans le fichier principal et s'affichent sans
            passer par ici.
          */}
          <Suspense
            fallback={
              <div className="container-page py-20 text-center text-[13.5px] text-stone">
                Un instant…
              </div>
            }
          >
            <Routes />
          </Suspense>
        </ErrorBoundary>
      </main>

      {!isAdmin && (
        <>
          <Footer />
          {!pageDeMontants && <WhatsAppFab />}
          <BottomNav />
          <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        </>
      )}
    </div>
  );
}

/**
 * LA PAUSE SE DÉCIDE ICI, AU-DESSUS DE TOUT LE RESTE.
 *
 * Pas dans Shell : là-bas, les fournisseurs de données sont déjà montés
 * et ont déjà interrogé la base. Or on met le site en pause précisément
 * les jours où elle ne répond pas — l'écran d'attente se serait affiché
 * par-dessus une volée d'erreurs, et la visite aurait été comptée dans
 * une base qui refuse tout.
 *
 * Ici, rien de cela n'existe : un seul crochet, celui qui lit l'adresse,
 * et la décision. L'administration reste ouverte, pour que la boutique y
 * entre dès que la base répond de nouveau, sans attendre une publication.
 */
function Racine() {
  const { path } = useRouter();
  if (BOUTIQUE_EN_PAUSE && !path.startsWith("/admin"))
    return <BoutiqueEnPause />;
  return (
    <ToastProvider>
      <SettingsProvider>
        <AdminAuthProvider>
          <CartProvider>
            <FavorisProvider>
              <Shell />
            </FavorisProvider>
          </CartProvider>
        </AdminAuthProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <Racine />
    </RouterProvider>
  );
}
