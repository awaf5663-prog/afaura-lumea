import { TraitEcrit } from '@/src/components/brand/Encre';
import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { WhatsAppLink } from '@/src/components/whatsapp/WhatsAppLink';
import { Button } from '@/src/components/ui/Button';
import { cn } from '@/src/lib/cn';
import { useRouter } from '@/src/lib/router';
import { useSeo } from '@/src/lib/seo';
import { useSettings } from '@/src/hooks/useSettings';
import { FAQ_PAR_DEFAUT } from '@/src/config/faq';


export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  const { navigate } = useRouter();
  const { settings } = useSettings();

  /*
   * Les questions viennent de la boutique dès qu'elle en a enregistré.
   *
   * Tant qu'elle ne l'a pas fait — et pendant le chargement des réglages —
   * ce sont celles livrées avec le site : la page ne s'affiche jamais vide
   * en attendant le serveur. Une liste enregistrée remplace entièrement
   * celle-là, et les questions décochées n'en font pas partie.
   */
  const questions = useMemo(() => {
    const enregistrees = settings?.faq ?? [];
    if (enregistrees.length === 0) return FAQ_PAR_DEFAUT;
    return enregistrees.filter((q) => q.active && q.question.trim() && q.answer.trim());
  }, [settings]);

  /*
   * Les rubriques, dans l'ordre où elles apparaissent.
   *
   * Pas de liste figée dans le code : la boutique crée la rubrique
   * qu'elle veut depuis l'administration, et elle se range ici toute
   * seule. Celles sans rubrique tombent dans « Autres questions » —
   * jamais dans le vide.
   */
  const AUTRES = 'Autres questions';
  const rubriques = useMemo(() => {
    const vues: string[] = [];
    for (const q of questions) {
      const r = (q.category ?? '').trim() || AUTRES;
      if (!vues.includes(r)) vues.push(r);
    }
    return vues;
  }, [questions]);

  const [rubrique, setRubrique] = useState<string | null>(null);

  const affichees = useMemo(
    () =>
      rubrique === null
        ? questions
        : questions.filter((q) => ((q.category ?? '').trim() || AUTRES) === rubrique),
    [questions, rubrique],
  );

  useSeo({
    title: 'Questions fréquentes',
    description:
      'Paiement, livraison, groupage, suivi, service SHEIN : les réponses aux questions les plus posées.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: questions.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  });

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">FAQ</p>
        <h1 className="mt-3 text-[34px] sm:text-[44px]">Questions fréquentes</h1>
        <TraitEcrit className="mt-2.5" largeur="w-[160px] sm:w-[195px]" />

        {/* Une seule rubrique ne mérite pas de barre : elle n'offrirait
            aucun choix et prendrait la place d'une question. */}
        {rubriques.length > 1 && (
          <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {[null, ...rubriques].map((r) => (
              <button
                key={r ?? 'toutes'}
                type="button"
                onClick={() => {
                  setRubrique(r);
                  setOpen(null);
                }}
                aria-pressed={rubrique === r}
                className={cn(
                  'press shrink-0 rounded-full px-4 py-2 text-[13px] transition-colors',
                  rubrique === r
                    ? 'bg-[#581127] text-white'
                    : 'bg-cream text-graphite hover:bg-line/60',
                )}
              >
                {r ?? 'Toutes'}
              </button>
            ))}
          </div>
        )}

        <ul className="mt-8 border-t border-line">
          {affichees.map((item, index) => {
            const isOpen = open === index;
            return (
              <li key={item.id} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="font-display text-[19px] leading-snug">{item.question}</span>
                  <ChevronDown
                    className={cn(
                      'size-5 shrink-0 text-stone transition-transform duration-300',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
                {isOpen && (
                  <p className="animate-fade pb-5 text-[14.5px] leading-relaxed text-graphite">{item.answer}</p>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-10 rounded-[--radius-lg] border border-line bg-white p-6 text-center">
          <h2 className="text-[22px]">Vous ne trouvez pas votre réponse ?</h2>
          <p className="mt-2 text-[14px] text-stone">Écrivez-nous, on répond directement.</p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <WhatsAppLink message="Bonjour, j’ai une question." className="h-12 w-auto text-[14px]">
              Écrire sur WhatsApp
            </WhatsAppLink>
            <Button variant="secondary" onClick={() => navigate('/comment-ca-marche')}>
              Voir comment ça marche
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
