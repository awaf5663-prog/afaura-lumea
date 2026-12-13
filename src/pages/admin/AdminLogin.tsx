import { ArrowLeft, Lock, ShieldAlert, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import symbole from '@/src/assets/brand/logo-afaura.webp';
import { NoeudFleur } from '@/src/components/brand/NoeudFleur';
import { ErrorText, FormRow, Input, Label } from '@/src/components/ui/Field';
import { useAdminAuth } from '@/src/hooks/useAdminAuth';
import { IMAGE_LOGO, useSiteImage } from '@/src/hooks/useSiteImage';
import { useRouter } from '@/src/lib/router';
import { verifierBase } from '@/src/services/supabaseAdapter';

export function AdminLogin() {
  const { signIn, mode } = useAdminAuth();
  const { navigate } = useRouter();
  const logo = useSiteImage(IMAGE_LOGO) ?? symbole;
  const [identifier, setIdentifier] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /*
   * L'état du projet, vérifié avant même qu'on tape quoi que ce soit.
   *
   * Quand la base est en pause ou que sa clé a changé, le formulaire refuse
   * la connexion quoi qu'on saisisse. Le dire ici évite de chercher un mot
   * de passe qui n'a jamais été en cause.
   */
  const [panne, setPanne] = useState<string | null>(null);
  useEffect(() => {
    if (mode !== 'supabase') return;
    let vivant = true;
    void verifierBase().then(
      (message) => {
        if (vivant) setPanne(message);
      },
      () => {
        /* la vérification elle-même a échoué : le formulaire le dira */
      },
    );
    return () => {
      vivant = false;
    };
  }, [mode]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signIn(identifier, secret);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[radial-gradient(circle_at_top,#FCE8EE_0%,#FAF3F4_62%)] py-12">
      <div className="container-page grid place-items-center">
        <form
          onSubmit={submit}
          className="w-full max-w-md overflow-hidden rounded-[28px] border border-[#F4C7D3] bg-white shadow-[0_26px_60px_-22px_rgba(126,30,60,0.24)]"
        >
          {/* En-tête satiné AFAURA */}
          <div className="relative border-b border-[#F4C7D3]/70 bg-[linear-gradient(130deg,#FFF8FA_0%,#FCE8EE_52%,#F2B8C9_100%)] px-7 pb-5 pt-7 text-center">
            <div className="mx-auto flex w-fit items-center gap-2.5 rounded-full border border-[#F4C7D3] bg-white/90 px-3.5 py-1.5 shadow-xs">
              <img src={logo} alt="" className="size-6 rounded-full object-contain" />
              <span className="font-serif text-[12px] font-bold uppercase tracking-[0.22em] text-[#581127]">
                AFAURA
              </span>
              <NoeudFleur className="w-7 shrink-0" />
            </div>
            <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7E1E3C]">
              Espace administrateur
            </p>
            <h1 className="mt-1 font-serif text-[28px] font-bold text-[#3D1220]">
              Connexion atelier
            </h1>
          </div>

          <div className="p-7">
            {panne && (
              <p className="mb-5 flex gap-2.5 rounded-[16px] border border-[#e3b4bd] bg-[#FFF5F7] px-4 py-3 text-[12.5px] leading-relaxed text-[#6d2626]">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <span>
                  <strong className="font-semibold">La base ne répond pas normalement.</strong>
                  <span className="mt-1 block">{panne}</span>
                  <span className="mt-1 block">
                    Tant que ce point n'est pas réglé, aucun mot de passe ne sera accepté — et la
                    boutique n'affiche ni les dates de groupage, ni les nouveautés.
                  </span>
                </span>
              </p>
            )}

            {mode === 'supabase' ? (
              <>
                <FormRow className="mt-1">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                  />
                </FormRow>
                <FormRow>
                  <Label htmlFor="password">Mot de passe</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                  />
                </FormRow>
              </>
            ) : (
              <FormRow className="mt-1">
                <Label htmlFor="passcode">Code secret propriétaire</Label>
                <Input
                  id="passcode"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Entrez votre code secret"
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                />
              </FormRow>
            )}

            <ErrorText>{error}</ErrorText>

            <button
              type="submit"
              disabled={loading}
              className="button-3d-rose-fonce press mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold uppercase tracking-wider text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Lock className="size-4" />
              <span>{loading ? 'Connexion…' : "Déverrouiller l'espace admin"}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#F4C7D3]/80 bg-[#FFF8FA] py-2.5 text-[12.5px] font-medium text-[#581127] transition-colors hover:bg-[#FCE8EE]"
            >
              <ArrowLeft className="size-3.5" />
              Retour à la boutique
            </button>

            {mode === 'local' && (
              <p className="mt-6 flex gap-2 rounded-[16px] border border-[#F4C7D3]/70 bg-[#FFF8FA] px-4 py-3 text-[12px] leading-relaxed text-[#541225]">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#7E1E3C]" />
                <span>
                  Mode local : ce code protège l'accès depuis ce navigateur, mais ne remplace pas une
                  authentification serveur. Renseignez les variables Supabase pour activer une vraie
                  connexion sécurisée.
                </span>
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
