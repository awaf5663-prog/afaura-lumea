import { useEffect, useRef, useState } from 'react';

/** Les roses de la maison, du plus clair au plus soutenu. */
const COULEURS = ['#FCE8EE', '#F4C7D3', '#E296A9', '#FFFFFF'];

type Flocon = {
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
  /** Cadence du scintillement : c'est lui qui donne l'aspect givré. */
  eclat: number;
  phaseEclat: number;
  /** Un pétale sur quatre ; le reste est un éclat de givre. */
  petale: boolean;
};

function peutJouer(): boolean {
  try {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

/**
 * ─────────────────────────────────────────────────────────────
 *  NEIGE DE PÉTALES
 * ─────────────────────────────────────────────────────────────
 *  Des paillettes roses tombent en continu, comme une neige givrée :
 *  surtout de petits éclats qui scintillent, et de temps en temps un
 *  pétale plus grand qui tourne sur lui-même.
 *
 *  Elle ne s'arrête pas. Trois précautions pour que ça reste tenable sur
 *  un téléphone :
 *
 *    • elle ne reçoit AUCUN clic — la boutique s'utilise normalement
 *      pendant qu'elle tombe, et il n'y a rien à fermer ;
 *    • un onglet passé en arrière-plan la met en PAUSE : elle ne dessine
 *      pas pour un écran que personne ne regarde, ce qui est l'essentiel
 *      de ce qu'une animation permanente coûte en batterie ;
 *    • un téléphone réglé sur « animations réduites » ne la voit jamais.
 *
 *  Un seul canvas plutôt que cinquante éléments animés : une couche à
 *  composer au lieu de cinquante, ce qui fait la différence sur un
 *  téléphone d'entrée de gamme.
 */
export function PetalesRoses() {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [joue] = useState(() => peutJouer());

  useEffect(() => {
    if (!joue) return;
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

    const hasard = (min: number, max: number) => min + Math.random() * (max - min);

    /* Plus nombreux qu'une pluie de pétales, mais beaucoup plus petits :
       c'est ce qui fait lire « neige » plutôt que « feuilles ». Moins sur
       un petit écran, où la même quantité paraîtrait une tempête. */
    const nombre = largeur < 600 ? 34 : 60;

    const naitre = (enHaut: boolean): Flocon => {
      const petale = Math.random() < 0.25;
      return {
        x: hasard(0, largeur),
        y: enHaut ? hasard(-hauteur, 0) : -20,
        taille: petale ? hasard(5, 9) : hasard(1.6, 3.4),
        // Lent : une neige qui tombe vite devient une pluie.
        chute: petale ? hasard(16, 32) : hasard(9, 22),
        balance: hasard(8, 26),
        phase: hasard(0, Math.PI * 2),
        rotation: hasard(0, Math.PI * 2),
        vitesseRotation: hasard(-0.7, 0.7),
        couleur: COULEURS[Math.floor(Math.random() * COULEURS.length)],
        opacite: hasard(0.35, 0.85),
        eclat: hasard(1.2, 3.4),
        phaseEclat: hasard(0, Math.PI * 2),
        petale,
      };
    };

    const flocons: Flocon[] = Array.from({ length: nombre }, () => naitre(true));

    let image = 0;
    let dernier = 0;
    let arrete = false;

    const dessiner = (f: Flocon, voile: number) => {
      /* Le scintillement : l'opacité respire, jamais jusqu'à zéro — un
         flocon qui disparaît franchement se voit clignoter. */
      const scintille = 0.65 + 0.35 * Math.sin(f.phaseEclat);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.globalAlpha = f.opacite * scintille * voile;
      ctx.fillStyle = f.couleur;

      if (f.petale) {
        // Deux courbes qui se rejoignent en pointe : un pétale, pas un rond.
        ctx.beginPath();
        ctx.moveTo(0, -f.taille);
        ctx.bezierCurveTo(f.taille * 0.9, -f.taille * 0.4, f.taille * 0.6, f.taille * 0.7, 0, f.taille);
        ctx.bezierCurveTo(-f.taille * 0.6, f.taille * 0.7, -f.taille * 0.9, -f.taille * 0.4, 0, -f.taille);
        ctx.fill();
      } else {
        /* L'éclat de givre : quatre branches effilées. C'est ce que l'œil
           lit comme « glace » là où un disque ne ferait qu'une poussière. */
        const r = f.taille;
        ctx.beginPath();
        ctx.moveTo(0, -r * 2.2);
        ctx.quadraticCurveTo(r * 0.3, -r * 0.3, r * 2.2, 0);
        ctx.quadraticCurveTo(r * 0.3, r * 0.3, 0, r * 2.2);
        ctx.quadraticCurveTo(-r * 0.3, r * 0.3, -r * 2.2, 0);
        ctx.quadraticCurveTo(-r * 0.3, -r * 0.3, 0, -r * 2.2);
        ctx.fill();
      }
      ctx.restore();
    };

    const boucle = (horodatage: number) => {
      if (arrete) return;
      if (!dernier) dernier = horodatage;
      /* Le temps écoulé plutôt qu'un pas fixe : un écran à 120 Hz et un
         téléphone qui rame font tomber la neige à la même vitesse, et un
         onglet remis au premier plan ne la téléporte pas. */
      const ecoule = Math.min((horodatage - dernier) / 1000, 0.05);
      dernier = horodatage;

      ctx.clearRect(0, 0, largeur, hauteur);

      for (let i = 0; i < flocons.length; i += 1) {
        const f = flocons[i];
        f.y += f.chute * ecoule;
        f.phase += ecoule * 1.1;
        f.phaseEclat += ecoule * f.eclat;
        f.x += Math.sin(f.phase) * f.balance * ecoule;
        f.rotation += f.vitesseRotation * ecoule;

        if (f.y - f.taille * 2.5 > hauteur) flocons[i] = naitre(false);
        else {
          if (f.x < -40) f.x = largeur + 40;
          if (f.x > largeur + 40) f.x = -40;
          dessiner(f, 1);
        }
      }

      image = requestAnimationFrame(boucle);
    };

    image = requestAnimationFrame(boucle);

    const visibilite = () => {
      if (document.hidden) {
        cancelAnimationFrame(image);
      } else if (!arrete) {
        dernier = 0;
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

  return <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 z-[110]" />;
}
