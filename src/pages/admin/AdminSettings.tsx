import { Info } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FormRow, Input, Label, Textarea } from '@/src/components/ui/Field';
import { DELIVERY_ZONES } from '@/src/config/site';
import { useSettingsDraft } from '@/src/hooks/useSettingsDraft';
import { DraftStatus } from '@/src/components/admin/DraftStatus';
import { CarteRepliable } from '@/src/components/admin/CarteRepliable';
import { useProducts } from '@/src/hooks/useProducts';
import { useToast } from '@/src/hooks/useToast';
import { AlertEditor } from '@/src/components/admin/AlertEditor';
import { ReviewEditor } from '@/src/components/admin/ReviewEditor';
import { FaqEditor } from '@/src/components/admin/FaqEditor';
import { ImageSiteEditor } from '@/src/components/admin/ImageSiteEditor';
import { GroupeWhatsappEditor } from '@/src/components/admin/GroupeWhatsappEditor';
import { IMAGE_ACCUEIL, IMAGE_FOND_SITE, IMAGE_HISTOIRE, IMAGE_LOGO } from '@/src/hooks/useSiteImage';
import { normalizePhone } from '@/src/lib/format';
import { lienSur } from '@/src/lib/paiement';
import { FAQ_PAR_DEFAUT } from '@/src/config/faq';

/** Convertit une date ISO en valeur pour <input type="datetime-local">. */
const toLocalInput = (iso: string) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

export function AdminSettings() {
  const { notify } = useToast();
  const { products } = useProducts(true);
  const { draft, setDraft, restored, saving, error, commit, discard } =
    useSettingsDraft('lumea.admin.draft.reglages');

  if (!draft) return null;

  const enregistrer = async () => {
    // Le numéro est normalisé avant l'envoi : ce qui part et ce qui reste
    // affiché sont ainsi la même chose.
    const propre = { ...draft, whatsappNumber: normalizePhone(draft.whatsappNumber) };
    if (await commit(propre)) notify('Réglages enregistrés');
  };

  /*
   * Ce que chaque section fermée affiche d'elle-même.
   *
   * Tout vient du brouillon : une section dit l'état réel de la boutique,
   * pas une phrase d'exemple. Quand un réglage n'est pas renseigné, elle le
   * dit aussi — « à confirmer » et « non renseigné » sont des réponses.
   */
  const zonesTarifees = DELIVERY_ZONES.filter(
    (zone) => typeof draft.deliveryFees[zone.id] === 'number',
  ).length;
  const moyensPaiement = [
    draft.waveNumber || draft.waveLink ? 'Wave' : null,
    draft.orangeMoneyNumber || draft.orangeMoneyLink ? 'Orange Money' : null,
  ].filter(Boolean);
  const resume = {
    contact: draft.whatsappNumber
      ? `WhatsApp ${draft.whatsappNumber}${draft.announcement ? ' · bandeau affiché' : ''}`
      : 'Aucun numéro WhatsApp enregistré',
    groupage:
      draft.nextGroupingOpening || draft.nextGroupingDate
        ? 'Dates de repli enregistrées'
        : 'Aucune date de repli : le site renvoie vers WhatsApp',
    livraison:
      zonesTarifees === 0
        ? `Aucun tarif fixé · ${DELIVERY_ZONES.length} zones « à confirmer »`
        : `${zonesTarifees} tarif(s) fixé(s) sur ${DELIVERY_ZONES.length} zones`,
    paiement: moyensPaiement.length
      ? moyensPaiement.join(' · ')
      : 'Aucun numéro : les coordonnées partent sur WhatsApp',
    avis: draft.reviews.length
      ? `${draft.reviews.length} avis publié(s) sur le site`
      : 'Aucun avis publié',
    groupe: !draft.whatsappGroupLink?.trim()
      ? "Aucun lien : l'encart ne s'affiche pas"
      : draft.whatsappGroupActive === false
        ? 'Lien enregistré · encart masqué'
        : 'Encart affiché sur le site',
    faq: draft.faq.length
      ? `${draft.faq.filter((q) => q.active).length} question(s) affichée(s) sur ${draft.faq.length}`
      : `Les ${FAQ_PAR_DEFAUT.length} questions livrées avec le site`,
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void enregistrer();
  };

  return (
    <form onSubmit={submit} className="max-w-2xl xl:max-w-none">
      <h2 className="text-[24px]">Réglages</h2>

      <DraftStatus
        restored={restored}
        error={error}
        saving={saving}
        onDiscard={discard}
        onRetry={() => void enregistrer()}
      />

      <div className="mt-6 grid gap-5 xl:grid-cols-2 xl:items-start">
      <CarteRepliable titre="Contact" resume={resume.contact}>
        <FormRow>
          <Label htmlFor="s-wa" hint="format international, sans +">
            Numéro WhatsApp
          </Label>
          <Input
            id="s-wa"
            inputMode="tel"
            placeholder="221771234567"
            value={draft.whatsappNumber}
            onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
          />
          <p className="mt-1.5 text-[12px] text-stone">
            Utilisé par tous les boutons WhatsApp du site — une seule valeur, jamais recopiée ailleurs.
            C'est ce numéro qui permet d'envoyer les récapitulatifs <strong>déjà rédigés</strong>.
          </p>
        </FormRow>

        <FormRow>
          <Label htmlFor="s-walink" hint="wa.me/message/…">
            Lien court WhatsApp Business
          </Label>
          <Input
            id="s-walink"
            inputMode="url"
            placeholder="https://wa.me/message/XXXXXXXX"
            value={draft.whatsappLink}
            onChange={(e) => setDraft({ ...draft, whatsappLink: e.target.value })}
          />
          <p className="mt-1.5 flex gap-2 text-[12px] text-stone">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Solution de repli si le numéro n'est pas renseigné. Ce format ouvre bien la
            conversation mais ne peut pas transporter de texte : le site copie alors le message
            dans le presse-papier avant d'ouvrir WhatsApp.
          </p>
        </FormRow>

        <FormRow>
          <Label htmlFor="s-announce" hint="défile en haut du site · vide = pas de bandeau">
            Bandeau d'annonce
          </Label>
          <Textarea
            id="s-announce"
            value={draft.announcement}
            onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
            placeholder="Ex : Clôture des demandes SHEIN vendredi à 18h."
          />
          <p className="mt-1.5 text-[12px] leading-relaxed text-stone">
            Le texte défile en continu, en rose foncé, tout en haut de chaque page. Une phrase
            courte se lit mieux qu'un paragraphe.
          </p>
        </FormRow>
      </CarteRepliable>

      <CarteRepliable titre="Groupage" resume={resume.groupage}>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <FormRow>
            <Label htmlFor="s-group-open">Ouverture des inscriptions</Label>
            <Input
              id="s-group-open"
              type="datetime-local"
              value={toLocalInput(draft.nextGroupingOpening)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  nextGroupingOpening: e.target.value ? new Date(e.target.value).toISOString() : '',
                })
              }
            />
          </FormRow>

          <FormRow>
            <Label htmlFor="s-group">Clôture des inscriptions</Label>
            <Input
              id="s-group"
              type="datetime-local"
              value={toLocalInput(draft.nextGroupingDate)}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  nextGroupingDate: e.target.value ? new Date(e.target.value).toISOString() : '',
                })
              }
            />
          </FormRow>
        </div>

        <p className="-mt-2 flex gap-2 text-[12px] leading-relaxed text-stone">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Dates de repli, utilisées seulement quand aucun groupage n'est ouvert (voir l'onglet
          Groupages, qui fait autorité). Le site annonce « inscriptions du … au … ». Laissez vide
          tant qu'une date n'est pas arrêtée : il affichera « date annoncée sur WhatsApp » au lieu
          d'un compte à rebours fictif.
        </p>
      </CarteRepliable>

      <CarteRepliable titre="Frais de livraison" resume={resume.livraison}>
        <p className="mt-1 text-[12.5px] text-stone">
          Laissez vide pour afficher « à confirmer » plutôt qu'un montant approximatif.
        </p>
        <div className="space-y-3">
          {DELIVERY_ZONES.map((zone) => (
            <FormRow key={zone.id} className="mb-0">
              <Label htmlFor={`fee-${zone.id}`}>{zone.label}</Label>
              <Input
                id={`fee-${zone.id}`}
                type="number"
                min={0}
                step={1}
                placeholder="À confirmer"
                value={draft.deliveryFees[zone.id] ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    deliveryFees: {
                      ...draft.deliveryFees,
                      [zone.id]: e.target.value === '' ? null : Number(e.target.value),
                    },
                  })
                }
              />
            </FormRow>
          ))}
        </div>
      </CarteRepliable>

      <CarteRepliable titre="Paiement mobile" resume={resume.paiement}>
        <p className="mt-1 text-[12.5px] text-stone">
          Ces numéros s'affichent dans les instructions de paiement. Laissez vide et le site indiquera
          que les coordonnées sont envoyées sur WhatsApp.
        </p>
        <div className="grid gap-x-4 sm:grid-cols-2">
          <FormRow>
            <Label htmlFor="s-wave">Numéro Wave</Label>
            <Input
              id="s-wave"
              inputMode="tel"
              value={draft.waveNumber}
              onChange={(e) => setDraft({ ...draft, waveNumber: e.target.value })}
            />
          </FormRow>
          <FormRow>
            <Label htmlFor="s-om">Numéro Orange Money</Label>
            <Input
              id="s-om"
              inputMode="tel"
              value={draft.orangeMoneyNumber}
              onChange={(e) => setDraft({ ...draft, orangeMoneyNumber: e.target.value })}
            />
          </FormRow>
        </div>

        <div className="mt-5 rounded-[--radius-md] border border-line bg-cream/50 p-4">
          <p className="text-[13px] font-medium">Liens de paiement</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-stone">
            Collez ici le lien de paiement donné par Wave et par Orange Money. La cliente touche un
            bouton, l'application s'ouvre avec votre compte déjà rempli : elle saisit le montant et
            valide. Tant qu'un lien est renseigné, le numéro correspondant n'est plus écrit en clair
            sur le site. Laissez vide pour revenir au numéro à recopier. Seuls les liens en
            <span className="tabular-nums"> https:// </span> sont acceptés.
          </p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <FormRow>
              <Label htmlFor="s-wave-lien">Lien de paiement Wave</Label>
              <Input
                id="s-wave-lien"
                inputMode="url"
                placeholder="https://…"
                value={draft.waveLink}
                onChange={(e) => setDraft({ ...draft, waveLink: e.target.value })}
              />
              {draft.waveLink.trim() && !lienSur(draft.waveLink) && (
                <p className="mt-1 text-[12px] text-[#8a2f2f]">
                  Ce lien n'est pas reconnu : il doit commencer par https://
                </p>
              )}
            </FormRow>
            <FormRow>
              <Label htmlFor="s-om-lien">Lien de paiement Orange Money</Label>
              <Input
                id="s-om-lien"
                inputMode="url"
                placeholder="https://…"
                value={draft.orangeMoneyLink}
                onChange={(e) => setDraft({ ...draft, orangeMoneyLink: e.target.value })}
              />
              {draft.orangeMoneyLink.trim() && !lienSur(draft.orangeMoneyLink) && (
                <p className="mt-1 text-[12px] text-[#8a2f2f]">
                  Ce lien n'est pas reconnu : il doit commencer par https://
                </p>
              )}
            </FormRow>
          </div>
        </div>
      </CarteRepliable>

      {/*
        L'alerte s'enregistre dans une autre table, par un autre chemin que
        les réglages : elle a donc son propre bouton, et intercepte la touche
        Entrée pour ne pas déclencher l'enregistrement du formulaire voisin.
      */}
      <CarteRepliable titre="Alerte nouvelle commande" resume="Notification sur votre téléphone à chaque commande">
        <AlertEditor />
      </CarteRepliable>

      <CarteRepliable titre="Avis clientes" resume={resume.avis}>
        <div>
          <ReviewEditor
            reviews={draft.reviews}
            products={products}
            onChange={(reviews) => setDraft({ ...draft, reviews })}
          />
        </div>
      </CarteRepliable>

      <CarteRepliable titre="Communauté WhatsApp" resume={resume.groupe}>
        <GroupeWhatsappEditor draft={draft} onChange={(champs) => setDraft({ ...draft, ...champs })} />
      </CarteRepliable>

      <CarteRepliable titre="Questions fréquentes" resume={resume.faq}>
        <FaqEditor faq={draft.faq} onChange={(faq) => setDraft({ ...draft, faq })} />
      </CarteRepliable>

      {/*
        La photo d'arrière-plan s'enregistre toute seule, par un autre
        chemin que les réglages : elle a donc ses propres boutons, et le
        bouton « Enregistrer les réglages » ne la concerne pas.
      */}
      <CarteRepliable titre="Fond d'écran du site" resume="Le motif derrière toutes les pages">
        <ImageSiteEditor
          cle={IMAGE_FOND_SITE}
          explication="Le motif qui habille toute la boutique, derrière les pages. Il est fixe — il ne défile pas —, adouci et recouvert d'un voile ivoire : un motif à pleine force avalerait les pétales qui tombent devant et ferait lutter chaque texte contre lui. Sans image, la boutique garde son fond ivoire."
          intituleVide="Choisir un fond"
          intitulePlein="Changer le fond"
          apercu={(image) => (
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[--radius-md] border border-line">
              <img src={image} alt="Fond d'écran du site" className="size-full object-cover brightness-[0.97] saturate-[0.72]" />
              <div className="absolute inset-0 bg-ivory/72" />
              {/* Une carte d'article posée dessus, pour juger du contraste
                  comme on le verra sur la boutique. */}
              <div className="absolute inset-x-6 bottom-4 rounded-[--radius-md] border border-line bg-white p-3 shadow-sm">
                <p className="text-[13px] font-medium">Une fiche article</p>
                <p className="mt-0.5 text-[12px] text-stone">5 000 FCFA</p>
              </div>
            </div>
          )}
        />
      </CarteRepliable>

      <CarteRepliable
        titre="Photo d'arrière-plan de l'accueil"
        resume="Derrière le grand cadre de la page d'accueil"
      >
        <ImageSiteEditor
          cle={IMAGE_ACCUEIL}
          explication="Elle s'affiche derrière le grand cadre bordeaux de la page d'accueil, sous un voile qui garde le texte lisible. Sans photo, le dégradé seul. La photo est réduite ici avant d'être envoyée, et elle n'est téléchargée que par la page d'accueil — les autres pages ne la voient jamais passer."
          intituleVide="Choisir une photo"
          intitulePlein="Changer la photo"
          apercu={(image) => (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[--radius-md] border border-line bg-cream">
              {/* Le même flou, le même assombrissement et le même voile
                  que sur le site : ce qu'on voit ici est ce que verra la
                  cliente, pas la photo nue. */}
              <img
                src={image}
                alt="Arrière-plan de l'accueil"
                className="size-full scale-105 object-cover blur-[3px] brightness-[0.62]"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(135deg,rgba(88,17,39,0.82),rgba(126,30,60,0.70)_45%,rgba(61,18,32,0.86))]"
              />
              <p className="absolute inset-x-0 bottom-0 p-3 font-serif text-[15px] text-white">
                Bienvenue sur l'Espace AFAURA
              </p>
            </div>
          )}
        />
      </CarteRepliable>

      <CarteRepliable titre="Logo de la boutique" resume="En-tête du site et pastille de l'accueil">
        <ImageSiteEditor
          cle={IMAGE_LOGO}
          largeurMax={400}
          explication="Il remplace le symbole dans l'en-tête du site et dans la pastille du cadre d'accueil. Un fond transparent (PNG) rend mieux qu'un carré blanc. Retirez-le et le symbole d'origine revient."
          intituleVide="Choisir un logo"
          intitulePlein="Changer le logo"
          apercu={(image) => (
            <div className="flex items-center gap-4 rounded-[--radius-md] border border-line bg-[#FAF3F4] p-4">
              <img src={image} alt="Logo de la boutique" className="size-12 shrink-0 object-contain" />
              <span className="font-serif text-[20px] font-bold tracking-[0.16em] text-[#581127]">
                AFAURA
              </span>
            </div>
          )}
        />
      </CarteRepliable>

      <CarteRepliable
        titre="Photo de la page « À propos »"
        resume="À côté du texte « D'où vient le nom »"
      >
        <ImageSiteEditor
          cle={IMAGE_HISTOIRE}
          explication="Elle s'affiche à côté du texte qui raconte la marque, sur la page « À propos ». Sans photo, le texte occupe toute la largeur comme aujourd'hui — rien ne manque."
          intituleVide="Choisir une photo"
          intitulePlein="Changer la photo"
          apercu={(image) => (
            <div className="aspect-[4/5] w-40 overflow-hidden rounded-[--radius-md] border border-line bg-cream">
              <img src={image} alt="Photo de la page à propos" className="size-full object-cover" />
            </div>
          )}
        />
      </CarteRepliable>

      </div>

      <Button type="submit" size="lg" className="mt-6" loading={saving}>
        Enregistrer les réglages
      </Button>
    </form>
  );
}
