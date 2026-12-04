import { ArrowDown, ArrowUp, ListRestart, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/Button';
import { FormRow, Input, Label, Textarea } from '@/src/components/ui/Field';
import { FAQ_PAR_DEFAUT } from '@/src/config/faq';
import { uid } from '@/src/lib/orderNumber';
import type { FaqQuestion } from '@/src/types';

/**
 * Les questions fréquentes, modifiables depuis l'administration.
 *
 * Tant que la liste est vide, le site affiche les questions livrées avec
 * lui : la page FAQ ne se vide jamais parce que personne n'est encore venu
 * ici. Le bouton « Partir des questions du site » recopie ces questions
 * dans la liste pour pouvoir les retoucher — ce n'est qu'une copie de
 * départ, rien n'est enregistré avant le bouton d'enregistrement.
 *
 * Une question décochée reste enregistrée et disparaît du site : une
 * réponse longue à écrire ne doit pas se perdre le jour où on hésite.
 */
export function FaqEditor({
  faq,
  onChange,
}: {
  faq: FaqQuestion[];
  onChange: (next: FaqQuestion[]) => void;
}) {
  const patch = (index: number, champs: Partial<FaqQuestion>) =>
    onChange(faq.map((q, i) => (i === index ? { ...q, ...champs } : q)));

  /** Déplace une question d'un cran : l'ordre de la liste est celui du site. */
  const deplacer = (index: number, pas: -1 | 1) => {
    const cible = index + pas;
    if (cible < 0 || cible >= faq.length) return;
    const suite = [...faq];
    [suite[index], suite[cible]] = [suite[cible], suite[index]];
    onChange(suite);
  };

  /* Les rubriques déjà employées, sans doublon et dans l'ordre
     d'apparition : c'est ce que la saisie propose. */
  const rubriques = Array.from(
    new Set(faq.map((q) => (q.category ?? '').trim()).filter(Boolean)),
  );

  const ajouter = () =>
    onChange([...faq, { id: uid(), question: '', answer: '', active: true }]);

  return (
    <div>
      {faq.length === 0 ? (
        <>
          <p className="text-[12.5px] leading-relaxed text-stone">
            La page FAQ affiche en ce moment les {FAQ_PAR_DEFAUT.length} questions livrées avec le
            site. Recopiez-les ici pour les retoucher, ou commencez votre propre liste — dans les
            deux cas, rien ne change sur le site avant l'enregistrement.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<ListRestart className="size-4" />}
              onClick={() => onChange(FAQ_PAR_DEFAUT.map((q) => ({ ...q })))}
            >
              Partir des questions du site
            </Button>
            <Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={ajouter}>
              Commencer une liste vide
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-[12.5px] leading-relaxed text-stone">
            Ces questions remplacent celles livrées avec le site, dans cet ordre. Une question
            décochée reste enregistrée mais n'apparaît pas sur la page FAQ.
          </p>

          <datalist id="faq-rubriques">
            {rubriques.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>

          <div className="mt-4 grid gap-4">
            {faq.map((item, index) => (
              <div key={item.id} className="rounded-[--radius-md] border border-line bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-[13.5px]">
                    <input
                      type="checkbox"
                      className="size-4 accent-[#8e2961]"
                      checked={item.active}
                      onChange={(e) => patch(index, { active: e.target.checked })}
                    />
                    Affichée sur le site
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => deplacer(index, -1)}
                      disabled={index === 0}
                      aria-label={`Monter la question ${index + 1}`}
                      className="press grid size-8 place-items-center rounded-full bg-cream disabled:opacity-40"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deplacer(index, 1)}
                      disabled={index === faq.length - 1}
                      aria-label={`Descendre la question ${index + 1}`}
                      className="press grid size-8 place-items-center rounded-full bg-cream disabled:opacity-40"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(faq.filter((_, i) => i !== index))}
                      className="press ml-1 inline-flex items-center gap-1.5 text-[12.5px] text-stone"
                    >
                      <Trash2 className="size-3.5" /> Retirer
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-x-3 sm:grid-cols-[1fr_minmax(0,14rem)]">
                  <FormRow>
                    <Label htmlFor={`faq-q-${index}`}>Question</Label>
                    <Input
                      id={`faq-q-${index}`}
                      value={item.question}
                      placeholder="Où livrez-vous ?"
                      onChange={(e) => patch(index, { question: e.target.value })}
                    />
                  </FormRow>
                  <FormRow>
                    <Label htmlFor={`faq-c-${index}`} hint="vide = Autres questions">
                      Rubrique
                    </Label>
                    {/* Texte libre, avec les rubriques déjà employées en
                        suggestion : on peut en créer une sans attendre
                        une modification du site. */}
                    <Input
                      id={`faq-c-${index}`}
                      list="faq-rubriques"
                      value={item.category ?? ''}
                      placeholder="Livraison & Délais"
                      onChange={(e) => patch(index, { category: e.target.value })}
                    />
                  </FormRow>
                </div>

                <FormRow className="mb-0">
                  <Label htmlFor={`faq-r-${index}`}>Réponse</Label>
                  <Textarea
                    id={`faq-r-${index}`}
                    rows={4}
                    value={item.answer}
                    placeholder="Répondez comme vous le diriez sur WhatsApp."
                    onChange={(e) => patch(index, { answer: e.target.value })}
                  />
                </FormRow>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Plus className="size-4" />}
              onClick={ajouter}
            >
              Ajouter une question
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onChange([])}>
              Revenir aux questions du site
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
