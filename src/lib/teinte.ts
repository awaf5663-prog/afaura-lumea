/**
 * ─────────────────────────────────────────────────────────────
 *  LIRE LA TEINTE D'UNE PHOTO
 * ─────────────────────────────────────────────────────────────
 *  Une photo de vêtement porte sa couleur ; la demander à la boutique
 *  serait un réglage de plus à remplir et à oublier. On la lit.
 *
 *  Ce fichier existe parce que DEUX endroits en ont besoin : la planche
 *  des coloris d'une fiche, et le défilé plein écran qui teinte chaque
 *  monde d'après la pièce qu'il montre. Recopiée, la règle du cœur de
 *  l'image aurait divergé à la première retouche.
 */

export interface LecturePhoto {
  teinte: string;
  /** La photo est détourée : le vêtement flotte, il n'y a pas de décor. */
  detoure: boolean;
}

export function teinteMoyenne(image: HTMLImageElement): LecturePhoto | null {
  try {
    const COTE = 24;
    const toile = document.createElement('canvas');
    toile.width = COTE;
    toile.height = COTE;
    const c = toile.getContext('2d', { willReadFrequently: true });
    if (!c) return null;
    c.drawImage(image, 0, 0, COTE, COTE);
    const d = c.getImageData(0, 0, COTE, COTE).data;

    let r = 0;
    let v = 0;
    let b = 0;
    let n = 0;
    const marge = Math.round(COTE * 0.25);
    for (let y = marge; y < COTE - marge; y += 1) {
      for (let x = marge; x < COTE - marge; x += 1) {
        const i = (y * COTE + x) * 4;
        if ((d[i + 3] ?? 0) < 200) continue; // pixel transparent
        r += d[i] ?? 0;
        v += d[i + 1] ?? 0;
        b += d[i + 2] ?? 0;
        n += 1;
      }
    }
    if (!n) return null;

    /*
     * DÉTOURÉE OU NON : la vignette ne se compose pas pareil.
     *
     * Une photo détourée — le vêtement seul, sur rien — doit flotter au
     * milieu du carreau teinté, comme sur une planche de coloris. Une
     * photo de studio, avec son décor, doit au contraire remplir le
     * carreau : la laisser flotter montrerait surtout du vide, et le
     * décor par-dessus la teinte ferait deux fonds l'un sur l'autre.
     *
     * On compte les pixels transparents sur TOUT le carré, bords
     * compris : c'est là qu'un détourage se voit.
     */
    let transparents = 0;
    for (let i = 3; i < d.length; i += 4) if ((d[i] ?? 0) < 32) transparents += 1;
    const detoure = transparents > COTE * COTE * 0.15;

    return {
      teinte: `rgb(${Math.round(r / n)}, ${Math.round(v / n)}, ${Math.round(b / n)})`,
      detoure,
    };
  } catch {
    /* Photo d'un autre domaine : la relire est interdite. Tant pis. */
    return null;
  }
}

