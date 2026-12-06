import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import { SON_BIENVENUE, couperLeSon, demanderSon, sonCoupe } from '@/src/hooks/useSiteSon';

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
 * Combien de temps le rideau accepte d'attendre la voix.
 *
 * Il dure 880 ms ; la voix, elle, vient du serveur. Sur une bonne
 * connexion elle arrive avant la fin du mot ; sur une mauvaise, non — et
 * dans ce cas le rideau se lève SANS elle plutôt que de faire patienter
 * une cliente devant un écran rose. Mieux vaut pas de voix qu'un site
 * qui s'ouvre lentement.
 */
const ATTENTE_VOIX = 900;

/**
 * Combien de temps le rideau accepte de RETENIR la boutique.
 *
 * La première version attendait la fin de la voix, avec un plafond à six
 * secondes. L'enregistrement de la boutique en fait presque huit : il
 * aurait donc été coupé net, et surtout la cliente serait restée huit
 * secondes devant un écran rose avant de voir un seul article. Un
 * catalogue qu'on fait attendre se referme.
 *
 * Le rideau se lève donc à 2,6 s au plus tard, et LA VOIX CONTINUE
 * par-dessus la boutique — c'est d'ailleurs ce qui se passe dans une
 * vraie boutique : on entre, et l'accueil finit sa phrase pendant qu'on
 * regarde. Tant qu'elle parle, le bouton « Couper le son » reste
 * affiché.
 */
const RIDEAU_MAX = 2600;

/**
 * Combien de temps l'invitation « Appuyez pour entrer » reste offerte,
 * quand le navigateur a refusé de parler tout seul.
 *
 * Assez pour être vue et touchée, assez peu pour ne pas retenir celle
 * qui ne veut pas de son. Sans voix déposée, cette invitation n'existe
 * pas et le rideau garde sa seconde et demie.
 */
const INVITE_MAX = 2400;

/**
 * Garde-fou : un fichier abîmé qui ne finirait jamais laisserait le
 * bouton à l'écran pour toujours. Passé ce délai, on coupe.
 */
const VOIX_MAX = 30000;

function dejaVu(): boolean {
  // Téléphone réglé sur « animations réduites » : on entre directement.
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  } catch {
    /* navigateur sans matchMedia : on continue */
  }
  try {
    return sessionStorage.getItem(CLE) === '1';
  } catch {
    // Stockage bloqué (navigation privée) : on ne montre rien plutôt que de
    // rejouer l'animation à chaque page.
    return true;
  }
}

function noter(): void {
  try {
    sessionStorage.setItem(CLE, '1');
  } catch {
    /* rien à faire : l'écran ne se montrera simplement pas deux fois de suite */
  }
}

/**
 * ─────────────────────────────────────────────────────────────
 *  ÉCRAN D'ENTRÉE
 * ─────────────────────────────────────────────────────────────
 *  Le nom de la boutique s'écrit, une voix accueille, puis la boutique
 *  apparaît.
 *
 *  C'est un rideau posé PAR-DESSUS le site, pas une étape avant lui :
 *  la page se charge derrière pendant que le nom s'écrit. L'écran ne
 *  retarde donc aucun affichage, et il se retire tout seul — ou dès
 *  qu'on le touche.
 *
 *  Il ne se montre qu'une fois par visite, jamais dans l'espace
 *  boutique, et jamais quand le téléphone est réglé sur « animations
 *  réduites ».
 *
 *  ───────────────────────────────────────────────────────────
 *  LA VOIX — ce qu'on peut promettre, et ce qu'on ne peut pas
 *  ───────────────────────────────────────────────────────────
 *  Elle ne se joue QUE si trois conditions sont réunies :
 *
 *    1. la boutique en a déposé une (Administration → Accueil) ;
 *    2. la visiteuse ne l'a pas coupée — ce choix est retenu ;
 *    3. le navigateur l'autorise.
 *
 *  LE POINT 3 N'EST PAS DE NOTRE RESSORT. Chrome, Safari et les
 *  navigateurs des téléphones refusent qu'un site se mette à parler
 *  tout seul tant que la visiteuse n'a rien touché. C'est une règle
 *  d'Apple et de Google, pas un défaut d'ici, et aucune astuce
 *  honnête ne la contourne. En pratique : la voix passe souvent sur
 *  ordinateur et aux visites suivantes, rarement à la toute première
 *  ouverture sur iPhone.
 *
 *  QUAND LE NAVIGATEUR REFUSE, LE RIDEAU PROPOSE D'APPUYER. Un doigt
 *  sur l'écran est précisément le geste qui manque : une fois qu'il a
 *  eu lieu, le son est autorisé, et le même fichier part sans
 *  discussion. L'invitation attend 2,4 s, pas davantage — qui ne la
 *  voit pas entre dans la boutique en silence, comme avant.
 *
 *  Ce qu'on ne fait PAS : démarrer la voix trois écrans plus loin,
 *  quand la cliente lit tranquillement, sous prétexte qu'elle vient de
 *  toucher quelque chose. Une voix qui surgit d'une page de catalogue
 *  n'est pas un accueil, c'est une surprise désagréable.
 *
 *  LE BOUTON « COUPER LE SON » EST UN VRAI BOUTON. Le reste du rideau
 *  est décoratif et masqué aux lecteurs d'écran — le nom du site est
 *  déjà annoncé par l'en-tête. Celui-là, non : une voix qu'on ne peut
 *  pas faire taire n'a rien à faire sur un site.
 */
export function EcranEntree() {
  const [etat, setEtat] = useState<'ecrit' | 'sort' | 'fini'>(() =>
    dejaVu() ? 'fini' : 'ecrit',
  );
  /* Le bouton ne s'affiche que si une voix est effectivement en train de
     parler : proposer de couper un silence n'aurait aucun sens. */
  const [parle, setParle] = useState(false);
  /* Le navigateur a refusé de parler tout seul : on propose le geste
     qui l'autoriserait. */
  const [invite, setInvite] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  /*
   * DEUX GESTES, ET NON PLUS UN SEUL.
   *
   * Ils étaient confondus : toucher l'écran coupait la voix. Avec un
   * accueil de huit secondes ce n'est plus tenable — une cliente pressée
   * d'entrer perdrait la phrase, et la boutique aurait enregistré sa
   * voix pour rien. Entrer et faire taire sont maintenant deux choses
   * distinctes, et la seconde a son bouton.
   */
  const arreterLaVoix = useRef(() => {
    const a = audio.current;
    if (a) {
      a.pause();
      a.src = '';
      audio.current = null;
    }
    setParle(false);
  });

  /* Rempli par l'effet ci-dessous ; déclaré ici pour que le rendu puisse
     s'y référer sans dépendre de l'ordre des déclarations. */
  const leverLeRideau = useRef(() => {});

  useEffect(() => {
    if (etat === 'fini') return;
    noter();

    const minuteurs: number[] = [];
    let vivant = true;
    const ecrit = NOM.length * PAS + REPOS;
    const depart = Date.now();

    /**
     * Le rideau s'en va : fondu, puis retrait. La voix, elle, continue.
     *
     * JAMAIS AVANT QUE LE NOM SOIT ÉCRIT. La voix peut répondre en zéro
     * milliseconde — elle est souvent déjà dans le navigateur — et un
     * refus du navigateur, lui, est instantané. Sans ce garde-fou, le
     * rideau se levait à 886 ms sur un iPhone, c'est-à-dire en plein
     * milieu de « Afaura » : la boutique perdait son entrée pour avoir
     * voulu y ajouter une voix.
     */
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

    if (sonCoupe()) {
      /* Son coupé : exactement le comportement d'avant la voix. */
      minuteurs.push(window.setTimeout(lever, ecrit));
    } else {
      /* On demande la voix tout de suite — elle est souvent déjà dans le
         navigateur, gardée de la visite précédente — et on laisse au mot
         le temps de s'écrire pendant ce temps-là. */
      const voix = demanderSon(SON_BIENVENUE);
      const limite = new Promise<null>((resoudre) =>
        minuteurs.push(window.setTimeout(() => resoudre(null), ecrit + ATTENTE_VOIX)),
      );

      void Promise.race([voix, limite]).then(async (source) => {
        if (!vivant) return;
        if (!source) {
          lever();
          return;
        }

        const a = new Audio(source);
        a.preload = 'auto';
        audio.current = a;
        try {
          await a.play();
        } catch {
          /*
           * Le navigateur refuse de parler sans geste de la visiteuse.
           * On GARDE l'élément audio — c'est lui qu'un toucher pourra
           * démarrer — et on laisse le rideau proposer le geste.
           */
          if (!vivant) return;
          setInvite(true);
          minuteurs.push(
            window.setTimeout(lever, Math.max(0, INVITE_MAX - (Date.now() - depart))),
          );
          return;
        }
        if (!vivant) {
          a.pause();
          return;
        }
        setParle(true);
        a.addEventListener(
          'ended',
          () => {
            arreterLaVoix.current();
            lever();
          },
          { once: true },
        );
        /* Le rideau part à l'heure dite, que la voix ait fini ou non. */
        minuteurs.push(window.setTimeout(lever, Math.max(0, RIDEAU_MAX - (Date.now() - depart))));
        /* Et un fichier qui ne finirait jamais ne laisse pas le bouton
           à l'écran pour l'éternité. */
        minuteurs.push(window.setTimeout(() => arreterLaVoix.current(), VOIX_MAX));
      });
    }

    return () => {
      vivant = false;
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

  /*
   * ENTRER — et, si la voix attendait ce geste, la démarrer.
   *
   * `play()` est appelé DIRECTEMENT dans le gestionnaire du toucher, et
   * non après une attente : c'est la condition qu'Apple et Google
   * posent. Démarrée depuis une promesse résolue plus tard, la lecture
   * serait refusée une seconde fois.
   */
  const entrer = () => {
    const a = audio.current;
    if (invite && a) {
      setInvite(false);
      a.play().then(
        () => setParle(true),
        () => {
          /* Refusée même après le geste : on n'insiste pas. */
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
