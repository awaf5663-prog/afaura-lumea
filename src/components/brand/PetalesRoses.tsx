import { useEffect, useRef, useState } from 'react';

/** Une seule pluie par visite, comme l'écran d'entrée. */
const CLE = 'lumea.petales.v1';
/** Durée de la pluie, puis fondu. Au-delà, elle distrait au lieu d'accueillir. */
const DUREE = 11_000;
const FONDU = 1_400;

/** Les roses de la maison, du plus clair au plus soutenu. */
const COULEURS = ['#F4C7D3', '#E296A9', '#FCE8EE', '#D98BA3'];

type Petale = {
  x: number;
  y: number;
  taille: number;
  chute: number;
  balance: number;
  phase: number;
  rotation: number;
  vitesseRotation: number;
  couleur: string;
  opacite: number;
};

function peutJouer(): boolean {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  } catch {
    /* navigateur sans matchMedia : on continue */
  }
  try {
    return sessionStorage.getItem(CLE) !== '1';
  } catch {
    // Stockage bloqué : mieux vaut ne rien jouer que rejouer la pluie à
    // chaque page ouverte.
    return false;
  }
}

/**
 * ─────────────────────────────────────────────────────────────
 *  PLUIE DE PÉTALES
 * ─────────────────────────────────────────────────────────────
 *  Des pétales roses tombent en travers de la page quand on arrive.
 *
 *  Trois précautions, parce qu'une animation d'accueil se retourne vite
 *  contre le site qui la porte :
 *
 *    • elle ne se joue qu'UNE fois par visite, et s'arrête d'elle-même au
 *      bout de onze secondes — une pluie permanente fatigue à la
 *      troisième page ;
 *    • elle ne reçoit AUCUN clic : la boutique reste utilisable pendant
 *      qu'elle tombe, et une cliente pressée n'a rien à fermer ;
 *    • un téléphone réglé sur « animations réduites » ne la voit pas, et
 *      un onglet mis en arrière-plan la met en pause plutôt que de
 *      continuer à dessiner pour personne.
 *
 *  Le dessin passe par un canvas plutôt que par trente éléments animés :
 *  une seule couche à composer au lieu de trente, ce qui fait la
 *  différence sur un téléphone d'entrée de gamme.
 */
export function PetalesRoses() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [joue, setJoue] = useState(() => peutJouer());

  useEffect(() => {
    if (!joue) return;
    try {
      sessionStorage.setItem(CLE, '1');
    } catch {
      /* rien à faire : la pluie ne se verra simplement pas deux fois */
    }

    const toile = canvas.current;
    if (!toile) return;
    const ctx = toile.getContext('2d');
    if (!ctx) return;

    const densite = Math.min(window.devicePixelRatio || 1, 2);
    let largeur = 0;
    let hauteur = 0;

    const redimensionner = () => {
      largeur = window.innerWidth;
      hauteur = window.innerHeight;
      toile.width = Math.floor(largeur * densite);
      toile.height = Math.floor(hauteur * densite);
      toile.style.width = `${largeur}px`;
      toile.style.height = `${hauteur}px`;
      ctx.setTransform(densite, 0, 0, densite, 0, 0);
    };
    redimensionner();

    /* Moins de pétales sur un petit écran : la même quantité y paraîtrait
       une tempête, et coûterait plus cher à dessiner. */
    const nombre = largeur < 600 ? 18 : 30;
    const hasard = (min: number, max: number) => min + Math.random() * (max - min);

    const petales: Petale[] = Array.from({ length: nombre }, () => ({
      x: hasard(0, largeur),
      // Échelonnés au-dessus de l'écran : ils n'arrivent pas tous ensemble.
      y: hasard(-hauteur, 0),
      taille: hasard(7, 15),
      chute: hasard(28, 68),
      balance: hasard(14, 46),
      phase: hasard(0, Math.PI * 2),
      rotation: hasard(0, Math.PI * 2),
      vitesseRotation: hasard(-1.1, 1.1),
      couleur: COULEURS[Math.floor(Math.random() * COULEURS.length)],
      opacite: hasard(0.45, 0.9),
    }));

    let image = 0;
    let debut = 0;
    let dernier = 0;
    let arrete = false;

    const dessinerPetale = (p: Petale) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = p.opacite;
      ctx.fillStyle = p.couleur;
      // Un pétale, pas un rond : deux courbes qui se rejoignent en pointe.
      ctx.beginPath();
      ctx.moveTo(0, -p.taille);
      ctx.bezierCurveTo(p.taille * 0.9, -p.taille * 0.4, p.taille * 0.6, p.taille * 0.7, 0, p.taille);
      ctx.bezierCurveTo(-p.taille * 0.6, p.taille * 0.7, -p.taille * 0.9, -p.taille * 0.4, 0, -p.taille);
      ctx.fill();
      ctx.restore();
    };

    const boucle = (horodatage: number) => {
      if (arrete) return;
      if (!debut) {
        debut = horodatage;
        dernier = horodatage;
      }
      /* Le temps écoulé plutôt qu'un pas fixe : un écran à 120 Hz et un
         téléphone qui rame font alors tomber les pétales à la même
         vitesse, et un onglet remis au premier plan ne les téléporte pas. */
      const ecoule = Math.min((horodatage - dernier) / 1000, 0.05);
      dernier = horodatage;
      const age = horodatage - debut;

      ctx.clearRect(0, 0, largeur, hauteur);

      // Le fondu de sortie : la pluie s'efface, elle ne s'éteint pas.
      const reste = DUREE - age;
      const voile = reste > FONDU ? 1 : Math.max(reste / FONDU, 0);

      for (const p of petales) {
        p.y += p.chute * ecoule;
        p.phase += ecoule * 1.6;
        p.x += Math.sin(p.phase) * p.balance * ecoule;
        p.rotation += p.vitesseRotation * ecoule;

        if (p.y - p.taille > hauteur) {
          p.y = -p.taille * 2;
          p.x = hasard(0, largeur);
        }
        if (p.x < -40) p.x = largeur + 40;
        if (p.x > largeur + 40) p.x = -40;

        const memoire = p.opacite;
        p.opacite *= voile;
        dessinerPetale(p);
        p.opacite = memoire;
      }

      if (age >= DUREE) {
        setJoue(false);
        return;
      }
      image = requestAnimationFrame(boucle);
    };

    image = requestAnimationFrame(boucle);

    /* Onglet en arrière-plan : on ne dessine plus. Le compte à rebours
       repart proprement au retour, sans rattrapage visible. */
    const visibilite = () => {
      if (document.hidden) {
        cancelAnimationFrame(image);
      } else if (!arrete) {
        dernier = performance.now();
        image = requestAnimationFrame(boucle);
      }
    };

    window.addEventListener('resize', redimensionner);
    document.addEventListener('visibilitychange', visibilite);
    return () => {
      arrete = true;
      cancelAnimationFrame(image);
      window.removeEventListener('resize', redimensionner);
      document.removeEventListener('visibilitychange', visibilite);
    };
  }, [joue]);

  if (!joue) return null;

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[110]"
    />
  );
}
