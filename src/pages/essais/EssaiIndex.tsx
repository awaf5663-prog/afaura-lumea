import { Link } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';

const ESSAIS = [
  {
    lettre: 'A',
    nom: 'Écrin',
    phrase: 'Une photo plein écran, le nom, un bouton. Rien d’autre.',
    detail:
      'La leçon de jamalnadir.com : ce site n’a ni 3D ni vidéo — sa force vient de ce qui a été retiré. Le catalogue commence juste en dessous, nu.',
  },
  {
    lettre: 'B',
    nom: 'Vitrine',
    phrase: 'Celle qui raconte ce que la maison fait.',
    detail:
      'Ouverture coupée en deux, puis chaque service avec son tarif et son délai, lus dans la Tarification. La plus informative, la moins silencieuse.',
  },
  {
    lettre: 'D',
    nom: 'Défilé',
    phrase: 'Celle des vidéos. Chaque pièce possède tout l’écran.',
    detail:
      'On glisse, et le monde entier bascule : la couleur du fond est lue dans la photo de la pièce, son nom passe en immense derrière elle, les pétales tombent par-dessus. Compteur 01 — 06, comme dans les vidéos. À regarder debout, sur un téléphone.',
  },
  {
    lettre: 'C',
    nom: 'Immersive',
    phrase: 'La profondeur au défilement, fond sombre.',
    detail:
      'Les plans se décalent quand on fait défiler. C’est ce que font les sites dits « immersifs » — presque aucun n’embarque de vraie 3D.',
  },
];

/** Le sommaire des trois propositions d'accueil. Non relié au site. */
export function EssaiIndex() {
  useSeo({ title: "Propositions d'accueil", description: 'Trois pistes à regarder.' });

  return (
    <div className="container-page py-14">
      <p className="eyebrow">Trois pistes</p>
      <h1 className="mt-3 max-w-2xl text-[32px] leading-tight sm:text-[44px]">
        Propositions pour la page d’accueil
      </h1>
      <p className="mt-4 max-w-xl text-[14.5px] leading-relaxed text-graphite">
        Ouvre-les sur ton téléphone et fais-les défiler. Elles montrent tes vrais articles et tes
        vraies photos.{' '}
        <strong className="font-medium text-ink">Rien n’est en ligne sur la boutique :</strong> ces
        pages ne s’affichent que si on tape leur adresse.
      </p>

      <ul className="mt-10 space-y-4">
        {ESSAIS.map((e) => (
          <li key={e.lettre}>
            <Link to={`/essai/${e.lettre.toLowerCase()}`} className="card-3d block p-6">
              <p className="flex items-baseline gap-3">
                <span className="font-serif text-[30px] text-mauve">{e.lettre}</span>
                <span className="font-serif text-[22px] text-ink">{e.nom}</span>
              </p>
              <p className="mt-2 text-[14.5px] text-graphite">{e.phrase}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-stone">{e.detail}</p>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-10 text-[13px] leading-relaxed text-stone">
        Dis-moi laquelle te parle — ou ce que tu prends de l’une et de l’autre. Je construirai la
        vraie page à partir de ça.
      </p>
    </div>
  );
}
