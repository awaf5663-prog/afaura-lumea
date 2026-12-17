import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import {
  SON_BIENVENUE,
  couperLeSon,
  demanderSon,
  lireCacheSon,
  sonCoupe,
} from '@/src/hooks/useSiteSon';

/** Le nom s'écrit une fois par visite, pas à chaque page ouverte. */
const CLE = 'lumea.entree.v1';

const NOM = 'Afaura';
/** Cadence d'écriture : une lettre toutes les 90 ms. */
const PAS = 90;
/** Temps de lecture une fois le nom écrit. */
const REPOS = 340;
/** Durée du fondu de sortie — la même que dans .entree-sortie. */
const SORTIE = 420;

/**
 * Combien de temps le rideau accepte d'attendre la voix avant de se lever.
 * La voix continue de se charger en arrière-plan si le réseau est plus lent,
 * pour ne jamais retarder l'affichage de la boutique.
 */
const ATTENTE_VOIX = 900;

/**
 * Combien de temps le rideau accepte de RETENIR la boutique au maximum.
 */
const RIDEAU_MAX = 2600;

/**
 * Combien de temps le rideau propose l'invitation avant de s'effacer
 * automatiquement sur la boutique.
 */
const INVITE_MAX = 2400;

/**
 * Garde-fou : un fichier abîmé qui ne finirait jamais laisserait le
 * bouton à l'écran pour toujours. Passé ce délai, on coupe.
 */
const VOIX_MAX = 30000;

function dejaVu(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  } catch {
    /* navigateur sans matchMedia : on continue */
  }
  try {
    return sessionStorage.getItem(CLE) === '1';
  } catch {
    return true;
  }
}

function noter(): void {
  try {
    sessionStorage.setItem(CLE, '1');
  } catch {
    /* rien à faire */
  }
}

export function EcranEntree() {
  const [etat, setEtat] = useState<'ecrit' | 'sort' | 'fini'>(() =>
    dejaVu() ? 'fini' : 'ecrit',
  );
  const [parle, setParle] = useState(false);
  const [invite, setInvite] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const enAttenteDeGeste = useRef(false);
  const aDejaJoue = useRef(false);
  const retirerEcouteursRef = useRef<() => void>(() => {});

  const arreterLaVoix = useRef(() => {
    enAttenteDeGeste.current = false;
    retirerEcouteursRef.current();
    const a = audio.current;
    if (a) {
      a.pause();
      a.src = '';
      audio.current = null;
    }
    setParle(false);
  });

  const leverLeRideau = useRef(() => {});

  useEffect(() => {
    if (etat === 'fini') return;
    noter();

    const minuteurs: number[] = [];
    let vivant = true;
    const ecrit = NOM.length * PAS + REPOS;
    const depart = Date.now();

    const lever = () => {
      if (!vivant) return;
      const reste = ecrit - (Date.now() - depart);
      if (reste > 0) {
        minuteurs.push(window.setTimeout(lever, reste));
        return;
      }
      setEtat((precedent) => (precedent === 'ecrit' ? 'sort' : precedent));
      minuteurs.push(window.setTimeout(() => vivant && setEtat('fini'), SORTIE));
    };
    leverLeRideau.current = lever;

    const retirerEcouteurs = () => {
      window.removeEventListener('touchend', surPremierGeste, true);
      window.removeEventListener('click', surPremierGeste, true);
      window.removeEventListener('keydown', surPremierGeste, true);
    };
    retirerEcouteursRef.current = retirerEcouteurs;

    const demarrerAudio = (a: HTMLAudioElement) => {
      if (!vivant || aDejaJoue.current || sonCoupe()) return;
      aDejaJoue.current = true;
      enAttenteDeGeste.current = false;
      retirerEcouteurs();
      setInvite(false);
      setParle(true);
      minuteurs.push(window.setTimeout(() => arreterLaVoix.current(), VOIX_MAX));
      minuteurs.push(window.setTimeout(lever, Math.max(0, RIDEAU_MAX - (Date.now() - depart))));
    };

    function surPremierGeste(evenement?: Event) {
      if (!vivant || !enAttenteDeGeste.current || aDejaJoue.current || sonCoupe()) {
        retirerEcouteurs();
        return;
      }
      const cible = evenement?.target as Element | null;
      if (cible?.closest?.('[data-couper-voix]')) return;

      const a = audio.current;
      if (!a) return;

      /* Appel synchrone dans le geste utilisateur (indispensable sur Safari iOS et Chrome Mobile). */
      enAttenteDeGeste.current = false;
      retirerEcouteurs();
      setInvite(false);
      a.play().then(
        () => {
          demarrerAudio(a);
        },
        () => {
          /* Toujours bloqué : on laisse sans forcer davantage. */
          audio.current = null;
        },
      );
    }

    const preparerEtJouer = async (source: string) => {
      if (!vivant || aDejaJoue.current || sonCoupe()) return;
      const a = new Audio(source);
      a.preload = 'auto';
      a.setAttribute('playsinline', '');
      a.volume = 1;
      audio.current = a;

      a.addEventListener(
        'ended',
        () => {
          arreterLaVoix.current();
          lever();
        },
        { once: true },
      );

      try {
        await a.play();
        if (!vivant) {
          a.pause();
          return;
        }
        demarrerAudio(a);
      } catch {
        /*
         * Safari iOS et Chrome Mobile bloquent le son automatique sans toucher
         * d'écran (contrairement au navigateur intégré d'Instagram).
         * On conserve l'élément prêt et on le lance automatiquement au tout
         * premier contact sur l'écran (rideau ou page d'accueil).
         */
        if (!vivant || sonCoupe()) return;
        enAttenteDeGeste.current = true;
        setInvite(true);
        window.addEventListener('touchend', surPremierGeste, { capture: true, passive: true });
        window.addEventListener('click', surPremierGeste, { capture: true, passive: true });
        window.addEventListener('keydown', surPremierGeste, { capture: true, passive: true });
        minuteurs.push(
          window.setTimeout(lever, Math.max(0, INVITE_MAX - (Date.now() - depart))),
        );
      }
    };

    if (sonCoupe()) {
      minuteurs.push(window.setTimeout(lever, ecrit));
    } else {
      const enCache = lireCacheSon(SON_BIENVENUE);
      if (enCache) {
        /* Déjà en cache : lecture immédiate à 0 ms tout en actualisant silencieusement en arrière-plan. */
        void demanderSon(SON_BIENVENUE);
        void preparerEtJouer(enCache);
      } else {
        /* Pas encore en cache : on n'attend pas plus de ATTENTE_VOIX pour lever le rideau,
           mais on laisse le chargement finir afin de lancer la voix dès qu'elle arrive. */
        const delaiSecurite = window.setTimeout(lever, ecrit + ATTENTE_VOIX);
        minuteurs.push(delaiSecurite);

        void demanderSon(SON_BIENVENUE).then((source) => {
          window.clearTimeout(delaiSecurite);
          if (!vivant) return;
          if (!source) {
            lever();
            return;
          }
          void preparerEtJouer(source);
        });
      }
    }

    return () => {
      vivant = false;
      retirerEcouteurs();
      minuteurs.forEach(window.clearTimeout);
      const a = audio.current;
      if (a) {
        a.pause();
        audio.current = null;
      }
    };
    // Volontairement au montage seulement : la minuterie ne se relance pas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entrer = () => {
    const a = audio.current;
    if (enAttenteDeGeste.current && a && !aDejaJoue.current && !sonCoupe()) {
      enAttenteDeGeste.current = false;
      retirerEcouteursRef.current();
      setInvite(false);
      a.play().then(
        () => {
          aDejaJoue.current = true;
          setParle(true);
        },
        () => {
          audio.current = null;
        },
      );
    }
    leverLeRideau.current();
  };

  /* Le bouton pour faire taire la voix — le même sur le rideau et, une
     fois le rideau parti, posé en bas de la boutique. */
  const boutonCouper = (classe: string) => (
    <button
      type="button"
      data-couper-voix="1"
      onClick={(evenement) => {
        /* Sans cela, le clic traverserait jusqu'au rideau, qui se
           lèverait : couper le son fermerait l'écran d'entrée. */
        evenement.stopPropagation();
        couperLeSon(true);
        arreterLaVoix.current();
      }}
      className={classe}
    >
      <VolumeX className="size-4" aria-hidden />
      Couper le son
    </button>
  );

  /* Le rideau est parti mais la voix finit sa phrase : il ne reste que
     de quoi la faire taire. */
  if (etat === 'fini') {
    if (!parle) return null;
    /*
     * En bas À GAUCHE, et non au centre : au centre la pastille se
     * posait en plein sur les deux pièces en vitrine, c'est-à-dire sur
     * la première chose que la boutique veut montrer. À droite, elle
     * aurait buté sur le bouton WhatsApp. Au-dessus de la barre du bas,
     * qui lui passe dessous.
     */
    return (
      <div className="fixed bottom-20 left-3 z-[115] sm:left-4 lg:bottom-6">
        {boutonCouper(
          'press inline-flex items-center gap-1.5 rounded-full border border-[#E296A9]/40 bg-[#581127]/92 px-3 py-2 text-[11.5px] font-medium text-[#FCE8EE] shadow-lg backdrop-blur-md transition-colors hover:bg-[#581127]',
        )}
      </div>
    );
  }


  return (
    <div
      /* Toucher l'écran fait entrer, et n'arrête PAS la voix : pour la
         faire taire il y a un bouton qui le dit. */
      onClick={entrer}
      className={cn(
        'fixed inset-0 z-[120] grid place-items-center bg-[linear-gradient(160deg,#c1498b_0%,#a33370_45%,#5b203f_100%)]',
        etat === 'sort' && 'entree-sortie pointer-events-none',
      )}
    >
      {/* Purement décoratif : les lecteurs d'écran annoncent déjà le nom du
          site dans l'en-tête, inutile de le répéter ici. */}
      <div className="text-center" aria-hidden="true">
        <p className="font-entree text-[clamp(52px,17vw,104px)] font-semibold leading-none tracking-[0.01em] text-[#fdeef5] drop-shadow-[0_3px_0_rgba(91,32,63,0.28)]">
          {NOM.split('').map((lettre, index) => (
            <span
              key={`${lettre}-${index}`}
              className="entree-lettre"
              style={{ animationDelay: `${index * PAS}ms` }}
            >
              {lettre}
            </span>
          ))}
        </p>
        <p
          className="entree-lettre mt-3 text-[13px] uppercase tracking-[0.42em] text-[#f6d7e6]"
          style={{ animationDelay: `${NOM.length * PAS}ms` }}
        >
          Luméa
        </p>
      </div>

      {/*
        L'invitation : un vrai bouton, et non une phrase décorative. Le
        rideau entier répond déjà au toucher, mais une cliente au clavier
        ou au lecteur d'écran doit pouvoir l'atteindre elle aussi.
      */}
      {invite && (
        <button
          type="button"
          onClick={(evenement) => {
            evenement.stopPropagation();
            entrer();
          }}
          className="press absolute bottom-8 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-5 py-3 text-[13px] font-semibold text-[#fdeef5] backdrop-blur-md transition-colors hover:bg-white/25"
        >
          <Volume2 className="size-[18px]" aria-hidden />
          Appuyez pour entrer
        </button>
      )}

      {parle &&
        boutonCouper(
          'press absolute bottom-8 inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-2.5 text-[12px] font-medium text-[#f6d7e6] backdrop-blur-md transition-colors hover:bg-black/45',
        )}
    </div>
  );
}
