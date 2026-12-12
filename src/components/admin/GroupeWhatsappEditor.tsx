import { ExternalLink } from 'lucide-react';
import { FormRow, Input, Label, Textarea } from '@/src/components/ui/Field';
import type { StoreSettings } from '@/src/types';

/** Un lien d'invitation WhatsApp, et rien d'autre. */
const LIEN_VALIDE = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,}$/;

/**
 * Le groupe privé WhatsApp, réglé depuis l'administration.
 *
 * Ces champs existaient dans le site mais n'étaient ni enregistrés ni
 * relus : la boutique affichait le lien écrit dans le code, et ce lien
 * n'était pas le sien. Le bouton « Rejoindre le groupe » menait donc
 * nulle part — ce qui ne se voit pas depuis l'administration, seulement
 * depuis le téléphone d'une cliente.
 *
 * Sans lien, la carte ne s'affiche pas du tout sur le site. C'est
 * volontaire : mieux vaut pas de bouton qu'un bouton mort.
 */
export function GroupeWhatsappEditor({
  draft,
  onChange,
}: {
  draft: StoreSettings;
  onChange: (champs: Partial<StoreSettings>) => void;
}) {
  const lien = (draft.whatsappGroupLink ?? '').trim();
  const actif = draft.whatsappGroupActive !== false;
  const formeSuspecte = lien.length > 0 && !LIEN_VALIDE.test(lien);

  return (
    <div>
      <p className="text-[12.5px] leading-relaxed text-stone">
        L'encart « Communauté privée VIP » s'affiche sur l'accueil et sur la page SHEIN. Si le
        lien du groupe n'est pas encore saisi, le bouton dirige vers votre WhatsApp pour recevoir
        la demande d'adhésion.
      </p>

      <label className="mt-4 inline-flex items-center gap-2 text-[13.5px]">
        <input
          type="checkbox"
          className="size-4 accent-[#8e2961]"
          checked={actif}
          onChange={(e) => onChange({ whatsappGroupActive: e.target.checked })}
        />
        Afficher l'encart sur le site
      </label>

      <FormRow className="mt-4">
        <Label htmlFor="wg-lien">Lien d'invitation au groupe</Label>
        <Input
          id="wg-lien"
          inputMode="url"
          value={draft.whatsappGroupLink ?? ''}
          placeholder="https://chat.whatsapp.com/…"
          onChange={(e) => onChange({ whatsappGroupLink: e.target.value })}
        />
      </FormRow>

      {formeSuspecte && (
        <p className="-mt-2 mb-4 text-[12px] leading-relaxed text-[#8a2f2f]">
          Ce lien n'a pas la forme d'une invitation WhatsApp. Dans l'application : ouvrez le
          groupe, puis « Inviter via un lien », puis « Copier le lien ».
        </p>
      )}

      {lien && (
        <a
          href={lien}
          target="_blank"
          rel="noopener noreferrer"
          className="press mb-4 inline-flex items-center gap-1.5 rounded-full bg-cream px-3.5 py-2 text-[12.5px] text-graphite"
        >
          <ExternalLink className="size-3.5" />
          Tester le lien
        </a>
      )}

      <div className="grid gap-x-3 sm:grid-cols-2">
        <FormRow>
          <Label htmlFor="wg-titre" hint="facultatif">
            Titre de l'encart
          </Label>
          <Input
            id="wg-titre"
            value={draft.whatsappGroupTitle ?? ''}
            placeholder="Communauté privée WhatsApp AFAURA"
            onChange={(e) => onChange({ whatsappGroupTitle: e.target.value })}
          />
        </FormRow>
        <FormRow>
          <Label htmlFor="wg-badge" hint="facultatif">
            Pastille
          </Label>
          <Input
            id="wg-badge"
            value={draft.whatsappGroupBadge ?? ''}
            placeholder="Groupe VIP & Grossistes"
            onChange={(e) => onChange({ whatsappGroupBadge: e.target.value })}
          />
        </FormRow>
      </div>

      <FormRow className="mb-0">
        <Label htmlFor="wg-texte" hint="facultatif">
          Texte de l'encart
        </Label>
        <Textarea
          id="wg-texte"
          rows={3}
          value={draft.whatsappGroupSubtitle ?? ''}
          placeholder="Ce que vos clientes y trouvent : arrivages en avant-première, achats groupés…"
          onChange={(e) => onChange({ whatsappGroupSubtitle: e.target.value })}
        />
      </FormRow>
    </div>
  );
}
