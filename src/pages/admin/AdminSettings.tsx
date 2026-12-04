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
import { FondAccueilEditor } from '@/src/components/admin/FondAccueilEditor';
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

      <CarteRepliable titre="Questions fréquentes" resume={resume.faq}>
        <FaqEditor faq={draft.faq} onChange={(faq) => setDraft({ ...draft, faq })} />
      </CarteRepliable>

      {/*
        La photo d'arrière-plan s'enregistre toute seule, par un autre
        chemin que les réglages : elle a donc ses propres boutons, et le
        bouton « Enregistrer les réglages » ne la concerne pas.
      */}
      <CarteRepliable
        titre="Photo d'arrière-plan de l'accueil"
        resume="Derrière le grand cadre de la page d'accueil"
      >
        <FondAccueilEditor />
      </CarteRepliable>

      </div>

      <Button type="submit" size="lg" className="mt-6" loading={saving}>
        Enregistrer les réglages
      </Button>
    </form>
  );
}
