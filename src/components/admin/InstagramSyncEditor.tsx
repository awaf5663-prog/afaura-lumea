import { ChevronDown, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { ImageSiteEditor } from '@/src/components/admin/ImageSiteEditor';
import { Button } from '@/src/components/ui/Button';
import { Input, Label } from '@/src/components/ui/Field';
import {
  IMAGE_INSTA_1,
  IMAGE_INSTA_2,
  IMAGE_INSTA_3,
  IMAGE_INSTA_4,
  majSiteImage,
} from '@/src/hooks/useSiteImage';
import { useToast } from '@/src/hooks/useToast';
import { compressImage } from '@/src/lib/image';
import { db } from '@/src/services';

const SLOTS = [
  { cle: IMAGE_INSTA_1, titre: 'Publication 1' },
  { cle: IMAGE_INSTA_2, titre: 'Publication 2' },
  { cle: IMAGE_INSTA_3, titre: 'Publication 3' },
  { cle: IMAGE_INSTA_4, titre: 'Publication 4' },
];

interface GraphMediaItem {
  id: string;
  media_type?: string;
  media_url?: string;
  thumbnail_url?: string;
}

interface GraphMediaResponse {
  data?: GraphMediaItem[];
  error?: { message?: string };
}

async function fetchMediaDepuisToken(token: string): Promise<GraphMediaItem[]> {
  const encoded = encodeURIComponent(token);

  // 1. Jeton Instagram Login direct (IGAA...)
  if (token.startsWith('IG')) {
    const res = await fetch(
      `https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url&limit=8&access_token=${encoded}`,
    );
    const body = (await res.json()) as GraphMediaResponse;
    if (!res.ok || body.error) {
      throw new Error(
        body.error?.message ||
          'Jeton refusé par Instagram. Vérifiez qu’il est valide et non expiré.',
      );
    }
    return body.data ?? [];
  }

  // 2a. Jeton Unified Login (SUAT EAA...) : récupérer d'abord le compte IG assigné
  const assignedRes = await fetch(
    `https://graph.facebook.com/v22.0/me/assigned_instagram_accounts?fields=id,username&access_token=${encoded}`,
  );
  const assignedBody = (await assignedRes.json()) as {
    data?: Array<{ id?: string; username?: string }>;
    error?: { message?: string };
  };

  if (assignedRes.ok && !assignedBody.error) {
    for (const account of assignedBody.data ?? []) {
      if (!account.id) continue;
      const mediaRes = await fetch(
        `https://graph.facebook.com/v22.0/${encodeURIComponent(account.id)}/media?fields=id,media_type,media_url,thumbnail_url&limit=8&access_token=${encoded}`,
      );
      const mediaBody = (await mediaRes.json()) as GraphMediaResponse;
      if (mediaRes.ok && !mediaBody.error && (mediaBody.data?.length ?? 0) > 0) {
        return mediaBody.data ?? [];
      }
    }
  }

  // 2b. Pages Facebook reliées à un compte Instagram Business
  const fbRes = await fetch(
    `https://graph.facebook.com/v22.0/me/accounts?fields=instagram_business_account{id,media.limit(8){id,media_type,media_url,thumbnail_url}}&access_token=${encoded}`,
  );
  const fbBody = (await fbRes.json()) as {
    data?: Array<{
      instagram_business_account?: {
        id?: string;
        media?: { data?: GraphMediaItem[] };
      };
    }>;
    error?: { message?: string };
  };

  if (fbRes.ok && !fbBody.error) {
    const items = (fbBody.data ?? []).flatMap(
      (page) => page.instagram_business_account?.media?.data ?? [],
    );
    if (items.length > 0) return items;
  }

  // 3. Fallback si le jeton pointe directement sur l'utilisateur IG via graph.instagram.com
  const igRes = await fetch(
    `https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url&limit=8&access_token=${encoded}`,
  );
  const igBody = (await igRes.json()) as GraphMediaResponse;
  if (igRes.ok && !igBody.error && (igBody.data?.length ?? 0) > 0) {
    return igBody.data ?? [];
  }

  throw new Error(
    assignedBody.error?.message ||
      fbBody.error?.message ||
      igBody.error?.message ||
      "Aucune publication trouvée pour ce jeton. Vérifiez que votre compte @afau.ra est bien relié à l'application.",
  );
}

/**
 * Éditeur & synchronisation Instagram pour l'accueil.
 *
 * Permet à la boutique de :
 *  1. Importer automatiquement ses 4 dernières publications via un jeton
 *     Instagram / Meta Graph API (les photos sont téléchargées, compressées puis
 *     sauvegardées localement/D1 pour ne jamais expirer avec les liens CDN Meta).
 *  2. Ou déposer / remplacer manuellement n'importe quelle des 4 photos.
 */
export function InstagramSyncEditor() {
  const { notify } = useToast();
  const [token, setToken] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [guideOuvert, setGuideOuvert] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const synchroniser = async () => {
    const clean = token.trim();
    if (!clean) {
      notify("Collez d'abord votre jeton d'accès Meta / Instagram.", 'error');
      return;
    }

    setSyncing(true);
    try {
      const data = await fetchMediaDepuisToken(clean);
      const medias = data
        .map((m) => (m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url))
        .filter((u): u is string => Boolean(u))
        .slice(0, 4);

      if (medias.length === 0) {
        throw new Error('Aucune photo ou vidéo récente trouvée sur ce compte Instagram.');
      }

      let enregistrees = 0;
      for (let i = 0; i < medias.length; i += 1) {
        const mediaRes = await fetch(medias[i]);
        if (!mediaRes.ok) continue;
        const blob = await mediaRes.blob();
        const file = new File([blob], `instagram-${i + 1}.jpg`, {
          type: blob.type || 'image/jpeg',
        });
        const reduite = await compressImage(file, 720, 0.78, { rogner: false });
        if (reduite.length > 900_000) continue;
        const cle = SLOTS[i].cle;
        await db.saveSiteImage(cle, reduite);
        majSiteImage(cle, reduite);
        enregistrees += 1;
      }

      if (enregistrees === 0) {
        throw new Error(
          "Instagram a bloqué le téléchargement direct des fichiers. Utilisez l'import manuel ci-dessous.",
        );
      }

      setRefreshKey((k) => k + 1);
      setToken('');
      notify(`${enregistrees} photo(s) Instagram synchronisée(s) sur l'accueil.`);
    } catch (erreur) {
      notify(
        erreur instanceof Error ? erreur.message : 'Synchronisation Instagram impossible.',
        'error',
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="rounded-[--radius-md] border border-line bg-cream/60 p-4">
        <p className="text-[13px] font-semibold text-ink">
          Synchroniser automatiquement avec votre Instagram
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-stone">
          Collez votre jeton Instagram / Meta Graph API (non enregistré sur le site public) puis
          cliquez sur synchroniser : vos 4 dernières publications remplacent aussitôt celles de
          l'accueil.
        </p>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Label htmlFor="insta-token">Jeton d'accès Meta / Instagram</Label>
            <Input
              id="insta-token"
              type="password"
              autoComplete="off"
              placeholder="IGAA... ou EAA..."
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </div>
          <Button
            type="button"
            size="sm"
            loading={syncing}
            icon={<RefreshCw className="size-3.5" />}
            onClick={() => void synchroniser()}
          >
            Synchroniser maintenant
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setGuideOuvert((v) => !v)}
          className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#7E1E3C] hover:underline"
        >
          <ChevronDown
            className={`size-3.5 transition-transform ${guideOuvert ? 'rotate-180' : ''}`}
          />
          <span>Comment obtenir ce jeton étape par étape</span>
        </button>

        {guideOuvert && (
          <ol className="mt-2.5 list-decimal space-y-2 pl-4 text-[12px] leading-relaxed text-graphite">
            <li>
              Dans l'application Instagram sur votre téléphone : allez dans{' '}
              <strong>
                Profil → Menu (☰) → Type de compte et outils → Passer à un compte professionnel
              </strong>{' '}
              (choisissez <em>Créateur</em> ou <em>Entreprise</em>).
            </li>
            <li>
              Ouvrez{' '}
              <a
                href="https://developers.facebook.com/apps/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#7E1E3C] underline"
              >
                developers.facebook.com/apps
              </a>{' '}
              (connectez-vous avec Facebook) puis cliquez sur{' '}
              <strong>Créer une application</strong> → choisissez{' '}
              <em>Autre</em> ou <em>Entreprise</em> → donnez un nom (ex: <em>AFAURA</em>).
            </li>
            <li>
              Dans votre application créée, cherchez <strong>Instagram</strong> →{' '}
              <strong>Configurer</strong>.
            </li>
            <li>
              Dans le menu à gauche, allez dans{' '}
              <strong>Rôles dans l'application → Rôles</strong> →{' '}
              <strong>Ajouter des personnes</strong> → <strong>Testeur Instagram</strong> et
              tapez <code>afau.ra</code>.
            </li>
            <li>
              Allez ensuite sur{' '}
              <a
                href="https://www.instagram.com/accounts/manage_access/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#7E1E3C] underline"
              >
                instagram.com/accounts/manage_access
              </a>{' '}
              (onglet <strong>Invitations de testeur</strong>) et cliquez sur{' '}
              <strong>Accepter</strong>.
            </li>
            <li>
              Revenez sur{' '}
              <a
                href="https://developers.facebook.com/apps/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#7E1E3C] underline"
              >
                developers.facebook.com/apps
              </a>{' '}
              → menu tout en bas à gauche sous <strong>Instagram</strong> → cliquez sur la 1ʳᵉ ligne{' '}
              <strong>API setup with Unified login</strong> → descendez jusqu'à{' '}
              <strong>Générer des jetons d'accès</strong> → cliquez sur{' '}
              <strong>Générer un jeton</strong>, connectez-vous à <strong>@afau.ra</strong>,
              copiez le long texte généré, collez-le ci-dessus et cliquez sur{' '}
              <strong>Synchroniser maintenant</strong>.
            </li>
          </ol>
        )}
      </div>

      <p className="mt-4 text-[12.5px] leading-relaxed text-stone">
        Ou déposez directement vos 4 photos manuellement depuis votre téléphone :
      </p>

      <div key={refreshKey} className="mt-3 grid gap-4 sm:grid-cols-2">
        {SLOTS.map((slot) => (
          <div key={slot.cle} className="rounded-[--radius-md] border border-line bg-cream/40 p-3">
            <p className="mb-1 text-[12px] font-semibold text-graphite">{slot.titre}</p>
            <ImageSiteEditor
              cle={slot.cle}
              largeurMax={720}
              rogner={false}
              explication=""
              intituleVide="Ajouter une photo"
              intitulePlein="Remplacer"
              apercu={(image) => (
                <div className="aspect-square w-24 overflow-hidden rounded-[--radius-md] border border-line bg-white">
                  <img src={image} alt={slot.titre} className="size-full object-cover" />
                </div>
              )}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
