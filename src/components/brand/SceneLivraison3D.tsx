import equipeBureau3D from '@/src/assets/images/afaura_equipe_bureau_1797194423794.jpg';
import chargeuseColis3D from '@/src/assets/images/afaura_colis_3d_1797194424172.jpg';
import voitureColis3D from '@/src/assets/images/afaura_voiture_3d_1797194423490.jpg';

/**
 * Scène réaliste 3D pour le Suivi de colis (adaptable téléphone, tablette et ordinateur) :
 * 1) L'équipe AFAURA sur ordinateur, au téléphone et en train d'ajuster et étiqueter les boîtes AFAURA.
 * 2) Le chargement massif de colis dans la voiture de livraison AFAURA qui démarre, sort complètement du cadre et disparaît.
 */
export function SceneLivraison3D() {
  return (
    <div
      className="space-y-4 rounded-[26px] border border-[#F4C7D3]/85 bg-[linear-gradient(135deg,#FFF9FA_0%,#FCE8EE_52%,#F6D4DE_100%)] p-3.5 shadow-[0_16px_36px_-18px_rgba(126,30,60,0.18)] sm:p-5"
      aria-label="Notre équipe en action : préparation, emballage et départ de vos colis"
    >
      {/* 1. L'équipe atelier AFAURA 3D réaliste */}
      <div className="overflow-hidden rounded-[20px] border border-[#F4C7D3]/70 bg-white shadow-xs">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#FCE8EE]">
          <img
            src={equipeBureau3D}
            alt="Équipe AFAURA en 3D sur ordinateur, au téléphone et préparant les boîtes AFAURA"
            referrerPolicy="no-referrer"
            className="size-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2D0D18]/80 via-[#2D0D18]/30 to-transparent px-4 pb-3 pt-10 text-white sm:px-5 sm:pb-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#FCE8EE]">
              En coulisses chez AFAURA
            </p>
            <p className="mt-0.5 text-[12.5px] font-medium leading-snug text-white sm:text-[14px]">
              Suivi sur ordinateur, réponses aux appels clients et contrôle de chaque boîte AFAURA avant expédition.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Chargement de nombreux colis et départ de la voiture hors du cadre */}
      <div className="overflow-hidden rounded-[20px] border border-[#F4C7D3]/70 bg-white p-3 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#7E1E3C]">
            Chargement &amp; départ des commandes
          </p>
          <p className="text-[11.5px] font-medium text-[#541225]">
            Colis empilés → Voiture chargée → Départ vers vous
          </p>
        </div>

        {/* Piste fluide adaptable mobile / tablette / desktop (container queries) */}
        <div className="suivi-piste relative h-[155px] w-full overflow-hidden rounded-[16px] border border-[#F4C7D3]/55 bg-white sm:h-[200px] md:h-[228px]">
          {/* Ligne de route douce au sol */}
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#FCE8EE] to-transparent sm:h-10"
          />
          <div
            aria-hidden
            className="absolute inset-x-4 bottom-3 border-t-2 border-dashed border-[#E296A9]/45 sm:bottom-4"
          />

          {/* Conseillère 3D réaliste portant 4 grandes boîtes AFAURA */}
          <div className="suivi-chargeuse-aller pointer-events-none absolute bottom-1.5 left-[2%] z-10 h-[138px] w-[108px] overflow-hidden sm:left-[4%] sm:h-[182px] sm:w-[142px] md:h-[208px] md:w-[162px]">
            <img
              src={chargeuseColis3D}
              alt="Conseillère AFAURA portant plusieurs colis"
              referrerPolicy="no-referrer"
              className="h-full w-[136%] max-w-none object-contain object-left mix-blend-multiply"
            />
          </div>

          {/* Vagues de petits colis supplémentaires qui s'envolent dans le coffre */}
          <div
            aria-hidden
            className="suivi-colis-vague-1 pointer-events-none absolute bottom-12 left-[22%] z-20 flex gap-1 sm:bottom-16"
          >
            <span className="inline-flex h-6 items-center rounded border border-[#A8744A] bg-[#DFB38C] px-1.5 text-[7.5px] font-bold tracking-wider text-[#581127] shadow-sm sm:h-7 sm:px-2 sm:text-[9px]">
              AFAURA
            </span>
            <span className="inline-flex h-5 items-center rounded border border-[#A8744A] bg-[#F2D7BC] px-1.5 text-[7px] font-bold tracking-wider text-[#581127] shadow-sm sm:h-6 sm:text-[8.5px]">
              COLIS
            </span>
          </div>

          <div
            aria-hidden
            className="suivi-colis-vague-2 pointer-events-none absolute bottom-14 left-[20%] z-20 flex gap-1 sm:bottom-20"
          >
            <span className="inline-flex h-6 items-center rounded border border-[#A8744A] bg-[#E8C5A2] px-1.5 text-[7.5px] font-bold tracking-wider text-[#581127] shadow-sm sm:h-7 sm:px-2 sm:text-[9px]">
              AFAURA
            </span>
            <span className="inline-flex h-6 items-center rounded border border-[#E296A9] bg-[#FCE8EE] px-1.5 text-[7.5px] font-bold tracking-wider text-[#581127] shadow-sm sm:h-7 sm:text-[9px]">
              VIP
            </span>
          </div>

          {/* Voiture de livraison 3D chargée de colis AFAURA qui décolle et disparaît hors du site */}
          <div className="suivi-voiture-depart pointer-events-none absolute bottom-1 left-[34%] z-30 h-[138px] w-[195px] sm:left-[38%] sm:h-[182px] sm:w-[258px] md:h-[208px] md:w-[295px]">
            <img
              src={voitureColis3D}
              alt="Voiture de livraison AFAURA remplie de colis"
              referrerPolicy="no-referrer"
              className="size-full object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
