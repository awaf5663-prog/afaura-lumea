/**
 * ─────────────────────────────────────────────────────────────
 *  ALLÉGEMENT D'UN SON CÔTÉ NAVIGATEUR
 * ─────────────────────────────────────────────────────────────
 *  Même principe que `lib/image.ts` pour les photos : ce que donne le
 *  téléphone n'est jamais ce qu'il faut envoyer. Un enregistrement de
 *  huit secondes sorti d'une application de montage pèse 700 Ko en WAV ;
 *  le même son, une fois ramené à ce qu'une voix demande vraiment, en
 *  pèse dix fois moins.
 *
 *  POURQUOI CE FICHIER EXISTE. La première version refusait simplement
 *  le dépôt : « Son trop lourd, gardez un enregistrement court. » Le
 *  message était faux deux fois. D'abord la durée n'y était pour rien —
 *  c'était le format. Ensuite il renvoyait la boutique réenregistrer sa
 *  voix alors que le navigateur sait très bien l'alléger tout seul.
 *
 *  CE QU'ON NE FAIT PAS : réencoder un fichier déjà léger. Un mp3 de
 *  53 Ko passe tel quel. Le réencoder le dégraderait, et le WAV produit
 *  ici serait plus lourd que l'original.
 *
 *  POURQUOI DU WAV, ET NON DU MP3. Aucun navigateur ne sait fabriquer un
 *  mp3 sans une bibliothèque de plusieurs centaines de kilo-octets qu'il
 *  faudrait livrer à TOUTES les visiteuses pour servir une page que seule
 *  la boutique ouvre. Le WAV, lui, s'écrit en quarante lignes et se lit
 *  partout, iPhone compris. On compense par la fréquence : une voix reste
 *  parfaitement claire à 16 kHz — le téléphone, lui, se contente de 8.
 */

/** Les fréquences essayées, de la meilleure à la plus économe. */
const FREQUENCES = [22050, 16000, 12000, 8000];

/** Taille d'un son, une fois écrit en base64 dans une adresse `data:`. */
const poidsBase64 = (octets: number) => Math.ceil(octets / 3) * 4 + 32;


/**
 * Écrit un WAV 16 bits mono. Rien d'exotique : l'en-tête RIFF de 44
 * octets, puis les échantillons. C'est le format que tous les
 * navigateurs lisent sans discuter.
 */
function versWav(echantillons: Float32Array, frequence: number): Uint8Array {
  const octets = new Uint8Array(44 + echantillons.length * 2);
  const vue = new DataView(octets.buffer);
  const texte = (position: number, mot: string) => {
    for (let i = 0; i < mot.length; i += 1) vue.setUint8(position + i, mot.charCodeAt(i));
  };

  texte(0, 'RIFF');
  vue.setUint32(4, 36 + echantillons.length * 2, true);
  texte(8, 'WAVE');
  texte(12, 'fmt ');
  vue.setUint32(16, 16, true); // taille du bloc fmt
  vue.setUint16(20, 1, true); // 1 = PCM non compressé
  vue.setUint16(22, 1, true); // mono
  vue.setUint32(24, frequence, true);
  vue.setUint32(28, frequence * 2, true); // octets par seconde
  vue.setUint16(32, 2, true); // octets par échantillon
  vue.setUint16(34, 16, true); // bits par échantillon
  texte(36, 'data');
  vue.setUint32(40, echantillons.length * 2, true);

  for (let i = 0; i < echantillons.length; i += 1) {
    /* Borné avant conversion : un échantillon au-delà de 1 reboucle en
       silence vers le négatif et s'entend comme un craquement. */
    const v = Math.max(-1, Math.min(1, echantillons[i]!));
    vue.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return octets;
}

function versBase64(octets: Uint8Array): string {
  /* Par tranches : `String.fromCharCode(...tableau)` sur plusieurs
     centaines de milliers d'octets dépasse la pile d'appels. */
  let binaire = '';
  const tranche = 0x8000;
  for (let i = 0; i < octets.length; i += tranche) {
    binaire += String.fromCharCode(...octets.subarray(i, i + tranche));
  }
  return btoa(binaire);
}

/**
 * Le vrai type d'un son, lu dans ses PREMIERS OCTETS et non dans son
 * étiquette.
 *
 * Un téléphone qui envoie un mp3 annoncé « application/octet-stream »
 * est courant. Sans cette lecture, un fichier de 53 Ko parfaitement
 * valable était réencodé en 238 Ko de WAV pour la seule raison qu'il
 * était mal étiqueté — quatre fois plus lourd, pour rien.
 */
function typeReel(octets: Uint8Array): string | null {
  const a = (i: number) => octets[i] ?? 0;
  const mot = (debut: number, longueur: number) =>
    String.fromCharCode(...octets.subarray(debut, debut + longueur));

  if (mot(0, 3) === 'ID3') return 'audio/mpeg';
  /* Trame MPEG : onze bits à 1, puis la version. */
  if (a(0) === 0xff && (a(1) & 0xe0) === 0xe0) return 'audio/mpeg';
  if (mot(0, 4) === 'RIFF' && mot(8, 4) === 'WAVE') return 'audio/wav';
  if (mot(0, 4) === 'OggS') return 'audio/ogg';
  if (mot(4, 4) === 'ftyp') return 'audio/mp4';
  if (mot(0, 4) === 'fLaC') return 'audio/flac';
  return null;
}

export interface SonAllege {
  /** L'adresse `data:` prête à être enregistrée. */
  data: string;
  /** Durée en secondes, pour pouvoir le dire à la boutique. */
  duree: number;
  /** Vrai si le fichier a été réencodé ; faux s'il passait déjà tel quel. */
  allege: boolean;
}

/**
 * Rend un son déposable : tel quel s'il tient déjà, allégé sinon.
 *
 * Lève une erreur lisible — et seulement alors — quand même la plus
 * basse fréquence ne suffit pas : à ce moment-là, et à ce moment-là
 * seulement, l'enregistrement est VRAIMENT trop long, et on peut le dire
 * sans se tromper.
 */
export async function allegerSon(fichier: File, poidsMax: number): Promise<SonAllege> {
  const brut = new Uint8Array(await fichier.arrayBuffer());

  /*
   * Déjà bon ? On n'y touche pas — quelle que soit l'étiquette que le
   * téléphone a collée dessus. C'est le contenu qui décide.
   */
  if (poidsBase64(brut.length) <= poidsMax) {
    const type = fichier.type.startsWith('audio/') ? fichier.type : typeReel(brut);
    if (type) {
      return { data: `data:${type};base64,${versBase64(brut)}`, duree: 0, allege: false };
    }
  }

  const Contexte: typeof AudioContext =
    window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Contexte) throw new Error("Ce navigateur ne sait pas relire les sons : déposez un fichier plus léger.");

  const contexte = new Contexte();
  let decode: AudioBuffer;
  try {
    /* `decodeAudioData` renifle le contenu réel du fichier. C'est ce qui
       sauve les téléphones qui n'étiquettent pas correctement ce qu'ils
       envoient — un mp3 annoncé « application/octet-stream » arrive
       quand même ici, et se décode très bien. */
    /* Une copie : `decodeAudioData` vide le tampon qu'on lui donne, et
       on en garde besoin si jamais on doit le relire. */
    decode = await contexte.decodeAudioData(brut.slice().buffer);
  } catch {
    throw new Error("Ce fichier n'est pas un son que le navigateur sait lire.");
  } finally {
    void contexte.close();
  }

  const duree = decode.duration;

  for (const frequence of FREQUENCES) {
    const hors = new OfflineAudioContext(1, Math.ceil(duree * frequence), frequence);
    const source = hors.createBufferSource();
    source.buffer = decode;
    source.connect(hors.destination);
    source.start();
    const rendu = await hors.startRendering();

    const octets = versWav(rendu.getChannelData(0), frequence);
    if (poidsBase64(octets.length) <= poidsMax) {
      return { data: `data:audio/wav;base64,${versBase64(octets)}`, duree, allege: true };
    }
  }

  throw new Error(
    `Cet enregistrement dure ${duree.toFixed(1)} s, c'est trop long pour la page d'entrée. ` +
      'Gardez une phrase courte — « Bienvenue chez Afaura Luméa » suffit.',
  );
}
