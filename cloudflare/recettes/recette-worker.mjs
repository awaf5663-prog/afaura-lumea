/**
 * ═══════════════════════════════════════════════════════════════════════
 *  RECETTE DU WORKER — on l'interroge vraiment, on ne le relit pas
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  Ce fichier n'examine pas le code : il envoie de vraies requêtes à un
 *  Worker qui tourne, et regarde ce qui revient. C'est la différence
 *  entre « le code a l'air juste » et « le code fait ce qu'il faut ».
 *
 *  Il tourne contre un Worker LOCAL (wrangler dev), sur une base locale
 *  jetable. Jamais contre la vraie base : une recette qui écrit dans les
 *  commandes de la boutique n'est pas une recette, c'est un accident.
 *
 *  Usage :
 *    node cloudflare/recettes/recette-worker.mjs [adresse] [mot de passe]
 *
 *  Par défaut : http://127.0.0.1:8787 et « essai-local ».
 */

const ADRESSE = process.argv[2] ?? 'http://127.0.0.1:8787';
const MOT_DE_PASSE = process.argv[3] ?? 'essai-local';
const ORIGINE = 'https://afauralumea.shop';

let verts = 0;
const rouges = [];

function verifier(intitule, condition, detail = '') {
  if (condition) {
    verts += 1;
    console.log(`  OK      ${intitule}`);
  } else {
    rouges.push(intitule);
    console.log(`  ERREUR  ${intitule}${detail ? ` — ${detail}` : ''}`);
  }
}

async function appeler(methode, corps = {}, { motDePasse = null, origine = ORIGINE } = {}) {
  const entetes = { 'content-type': 'application/json' };
  if (origine) entetes['Origin'] = origine;
  if (motDePasse) entetes['authorization'] = `Bearer ${motDePasse}`;
  const r = await fetch(`${ADRESSE}/api/${methode}`, {
    method: 'POST',
    headers: entetes,
    body: JSON.stringify(corps),
  });
  const texte = await r.text();
  let charge = {};
  try {
    charge = texte ? JSON.parse(texte) : {};
  } catch {
    charge = { brut: texte };
  }
  return { statut: r.status, entetes: r.headers, ...charge };
}

const boutique = (methode, corps) => appeler(methode, corps, { motDePasse: MOT_DE_PASSE });

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Qui a le droit d\'appeler quoi ──');

{
  const r = await appeler('getSettings');
  verifier('une visiteuse lit les réglages', r.statut === 200 && r.resultat);

  const s = await appeler('listOrders');
  verifier('une visiteuse ne liste PAS les commandes', s.statut === 401, `reçu ${s.statut}`);

  const f = await appeler('listOrders', {}, { motDePasse: 'mauvais-mot-de-passe' });
  verifier('un mauvais mot de passe est refusé', f.statut === 401, `reçu ${f.statut}`);

  const b = await boutique('listOrders');
  verifier('la boutique liste les commandes', b.statut === 200 && Array.isArray(b.resultat));

  const inconnue = await appeler('effacerToutesLesCommandes');
  verifier('une méthode inconnue est refusée', inconnue.statut === 404, `reçu ${inconnue.statut}`);
  verifier(
    "le refus ne dit pas si la méthode existe",
    inconnue.erreur === 'Requête refusée.',
    inconnue.erreur,
  );

  const ailleurs = await appeler('getSettings', {}, { origine: 'https://mechant.example' });
  verifier(
    "une page inconnue ne reçoit pas l'autorisation CORS",
    !ailleurs.entetes.get('access-control-allow-origin'),
    ailleurs.entetes.get('access-control-allow-origin') ?? '',
  );

  const sansJson = await fetch(`${ADRESSE}/api/getSettings`, { method: 'GET' });
  verifier('GET est refusé', sansJson.status === 405, `reçu ${sansJson.status}`);
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Les montants se calculent au Worker, jamais au navigateur ──');

let numeroEssai = null;

{
  /* On relit d'abord les vrais prix : la recette ne doit pas contenir de
     montants écrits à la main, qui deviendraient faux le jour où la
     boutique change un tarif. */
  const catalogue = await appeler('listProducts');
  verifier('le catalogue répond', catalogue.statut === 200 && catalogue.resultat.length > 0,
    `${catalogue.resultat?.length ?? 0} articles`);

  /* Une recette qui plante ne dit rien de plus qu'une recette rouge, et
     elle cache les vérifications suivantes. On s'arrête proprement. */
  const disponibles = (catalogue.resultat ?? []).filter(
    (p) => p.status === 'active' && p.stock === null,
  );
  const a = disponibles[0];
  const b = disponibles[1];
  verifier('deux articles servent à l\'essai', Boolean(a && b));

  if (a && b) {
    const attendu = a.price * 3 + b.price * 2;

    const r = await appeler('createOrder', {
      customer_name: 'Recette Tricheuse',
      phone: '770000000',
      address: 'Rue de la recette',
      city: 'Saint-Louis',
      delivery_zone_id: 'city',
      payment_method: 'wave',
      promo_code: '',
      is_student: false,
      /* Les montants que la cliente aimerait voir appliqués. */
      total: 1,
      subtotal: 1,
      discount: 9_999_999,
      delivery_fee: 0,
      service_fee: 0,
      items: [
        { product_id: a.id, quantity: 3, options: {} },
        { product_id: b.id, quantity: 2, options: {} },
      ],
    });

    verifier('la commande est acceptée', r.statut === 200, r.erreur ?? '');
    const c = r.resultat ?? {};
    numeroEssai = c.order_number ?? null;
    verifier('le sous-total est celui des fiches', c.subtotal === attendu, `${c.subtotal} au lieu de ${attendu}`);
    verifier('la remise envoyée par le navigateur est ignorée', c.discount === 0, String(c.discount));
    verifier('le total n\'est pas celui envoyé', c.total !== 1, String(c.total));
    verifier(
      'les prix unitaires viennent des fiches',
      (c.order_items ?? []).every((l) => {
        const fiche = [a, b].find((p) => p.id === l.product_id);
        return fiche && l.unit_price === fiche.price;
      }),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Le stock, et la numérotation ──');

{
  const avant = await boutique('listOrders');
  const refus = await appeler('createOrder', {
    customer_name: 'X', phone: '770000000', address: 'a', city: 'b',
    delivery_zone_id: 'city', payment_method: 'cash', promo_code: '', is_student: false,
    items: [{ product_id: 'article-qui-n-existe-pas', quantity: 1, options: {} }],
  });
  verifier('un article inconnu fait refuser la commande', refus.statut === 400, `reçu ${refus.statut}`);
  verifier('rien n\'a été enregistré', (await boutique('listOrders')).resultat.length === avant.resultat.length);

  /*
   * LE NUMÉRO NE DOIT PAS SAUTER après un refus. Pour la boutique, un trou
   * dans la suite ressemble à une commande perdue, et on cherche longtemps
   * une commande qui n'a jamais existé.
   */
  const catalogue = await appeler('listProducts');
  const a = (catalogue.resultat ?? []).find((p) => p.status === 'active' && p.stock === null);
  if (a && numeroEssai) {
    const suivante = await appeler('createOrder', {
      customer_name: 'Recette Suite', phone: '771234567', address: 'Sor', city: 'Saint-Louis',
      delivery_zone_id: 'pickup', payment_method: 'cash', promo_code: '', is_student: false,
      items: [{ product_id: a.id, quantity: 1, options: {} }],
    });
    const n = (s) => Number(String(s).split('-').pop());
    verifier(
      'le numéro suit sans trou malgré le refus',
      n(suivante.resultat?.order_number) === n(numeroEssai) + 1,
      `${numeroEssai} puis ${suivante.resultat?.order_number}`,
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Les options d\'une ligne reviennent lisibles ──');

{
  /* Dans Postgres, `options` était du jsonb : il revenait déjà lu. Dans
     SQLite c'est du texte. Rendu tel quel, le site recevait la CHAÎNE
     « {"Couleur":"Noir"} » là où il attend un objet, et l'administration
     affichait « (0 : {, 1 : ") » sur la fiche de la commande. */
  const catalogue = await appeler('listProducts');
  /*
   * Une vraie fiche à variantes, EN VENTE et au stock non suivi.
   *
   * Les trois conditions comptent : des options inventées sont refusées,
   * un brouillon aussi, et une fiche à stock compté peut être épuisée
   * par les blocs qui précèdent. La première version ne vérifiait que
   * les variantes — elle passait ici et échouait sur la machine
   * d'intégration, où le catalogue n'est pas dans le même ordre.
   */
  const article = (catalogue.resultat ?? []).find(
    (p) => (p.variants ?? []).length > 0 && p.status === 'active' && p.stock === null,
  );
  verifier('le catalogue a une fiche à variantes en vente', Boolean(article));
  const groupe = article?.variants?.[0];
  const choix = groupe ? { [groupe.name]: groupe.options[0] } : {};

  if (!article) {
    /* Sans fiche utilisable, on ne peut rien conclure — et surtout pas
       faire planter la recette sur une lecture de `undefined`. */
    rouges.push('aucune fiche à variantes en vente pour éprouver les options');
  } else {

  const pose = await appeler('createOrder', {
    customer_name: 'Recette Options',
    phone: '770000111',
    address: 'Rue de la recette',
    city: 'Saint-Louis',
    delivery_zone_id: 'city',
    payment_method: 'wave',
    promo_code: '',
    is_student: false,
    items: [{ product_id: article.id, quantity: 1, options: choix }],
  });
  verifier('la commande avec options est acceptée', pose.statut === 200, `reçu ${pose.statut}`);

  const ligne = pose.resultat?.order_items?.[0];
  verifier(
    'les options reviennent en objet, pas en texte',
    ligne && typeof ligne.options === 'object' && !Array.isArray(ligne.options),
    typeof ligne?.options,
  );
  verifier('et elles portent ce qui a été envoyé',
    ligne?.options?.[groupe.name] === groupe.options[0],
    JSON.stringify(ligne?.options));

  const liste = await boutique('listOrders');
  const relue = (liste.resultat ?? []).find((c) => c.order_number === pose.resultat?.order_number);
  verifier('dans la liste aussi', typeof relue?.order_items?.[0]?.options === 'object',
    typeof relue?.order_items?.[0]?.options);

  const retrouvee = await appeler('findOrder', {
    orderNumber: pose.resultat?.order_number ?? '', phone: '770000111',
  });
  verifier('et pour la cliente qui retrouve sa commande',
    typeof retrouvee.resultat?.order_items?.[0]?.options === 'object',
    typeof retrouvee.resultat?.order_items?.[0]?.options);
  }
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Retrouver sa commande : le numéro ET le téléphone ──');

{
  const commandes = (await boutique('listOrders')).resultat ?? [];
  const c = commandes[0];
  verifier('il y a une commande à retrouver', Boolean(c));
  if (c) {
    const bonne = await appeler('findOrder', { orderNumber: c.order_number, phone: c.phone });
    verifier('avec les deux, on la retrouve', bonne.resultat?.order_number === c.order_number);

    const mauvaise = await appeler('findOrder', { orderNumber: c.order_number, phone: '700000000' });
    verifier('avec un autre téléphone, non', mauvaise.resultat === null);

    const sansTelephone = await appeler('findOrder', { orderNumber: c.order_number, phone: '' });
    verifier('sans téléphone, non', sansTelephone.resultat === null);
  }
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Ce qui ne regarde pas la cliente ne sort pas ──');

{
  const groupage = await boutique('saveGrouping', {
    grouping: {
      id: 'recette-groupage',
      name: 'Groupage de recette',
      status: 'open',
      logistics_cost: 123456,
      note: 'Note interne qui ne doit pas sortir',
    },
  });
  verifier('la boutique enregistre un groupage', groupage.statut === 200, groupage.erreur ?? '');

  const vueBoutique = await boutique('listGroupings');
  const vuBoutique = (vueBoutique.resultat ?? []).find((g) => g.id === 'recette-groupage');
  verifier('la boutique voit le coût logistique', vuBoutique?.logistics_cost === 123456);

  const vuePublique = await appeler('listGroupings');
  const vuPublic = (vuePublique.resultat ?? []).find((g) => g.id === 'recette-groupage');
  verifier('une visiteuse voit le groupage', Boolean(vuPublic));
  verifier('mais PAS le coût logistique', vuPublic?.logistics_cost === undefined,
    String(vuPublic?.logistics_cost));
  verifier('ni la note interne', vuPublic?.note === undefined, String(vuPublic?.note));

  await boutique('deleteGrouping', { id: 'recette-groupage' });
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Les questions fréquentes font l\'aller-retour ──');

{
  /* La colonne est arrivée après la mise en service : sur une base qui ne
     l'a pas encore, la boutique doit continuer de fonctionner, et la page
     FAQ d'afficher les questions livrées avec le site. On vérifie donc
     d'abord que la lecture répond, puis que l'écriture revient telle
     qu'elle est partie — un tableau perdu en route se verrait ici et pas
     sur le site, où personne ne le remarquerait avant une cliente. */
  const avant = await appeler('getSettings');
  verifier('la FAQ est lisible publiquement', Array.isArray(avant.resultat?.faq),
    JSON.stringify(avant.resultat?.faq));

  const reglages = { ...avant.resultat };
  const liste = [
    { id: 'recette-1', question: 'Livrez-vous à Louga ?', answer: 'Oui, par transporteur.', active: true },
    { id: 'recette-2', question: 'Question masquée', answer: 'Réponse masquée.', active: false },
  ];

  const refus = await appeler('saveSettings', { settings: { ...reglages, faq: liste } });
  verifier('une visiteuse ne peut PAS changer la FAQ', refus.statut === 401, `reçu ${refus.statut}`);

  const ecrit = await boutique('saveSettings', { settings: { ...reglages, faq: liste } });
  verifier('la boutique enregistre sa FAQ', ecrit.statut === 200);
  verifier('les deux questions reviennent dans l\'ordre',
    JSON.stringify(ecrit.resultat?.faq) === JSON.stringify(liste),
    JSON.stringify(ecrit.resultat?.faq));

  const relu = await appeler('getSettings');
  verifier('une visiteuse relit la FAQ enregistrée',
    JSON.stringify(relu.resultat?.faq) === JSON.stringify(liste));

  // On remet la base comme on l'a trouvée.
  await boutique('saveSettings', { settings: { ...reglages, faq: avant.resultat?.faq ?? [] } });
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Les disponibilités se changent sans toucher aux photos ──');

{
  /* L'écran des nuanciers travaille sur la liste du catalogue, qui ne
     porte pas les photos. Passer par `saveProduct` depuis cette liste
     les effacerait toutes — d'où une écriture qui ne touche qu'une
     colonne. Ce que vérifie ce bloc : les variantes changent, et les
     photos sont toujours là après. */
  const catalogue = await appeler('listProducts');
  const fiche = catalogue.resultat.find((p) => (p.variants ?? []).length > 0);
  verifier('une fiche à variantes pour l\'essai', Boolean(fiche));

  const photosAvant = await appeler('getProductImages', { productId: fiche.id });
  const nbPhotos = (photosAvant.resultat ?? []).length;

  const refus = await appeler('updateProductVariants', { id: fiche.id, variants: [] });
  verifier('une visiteuse ne change PAS les disponibilités', refus.statut === 401,
    `reçu ${refus.statut}`);

  const groupe = fiche.variants[0];
  const modifiees = fiche.variants.map((g, i) =>
    i === 0 ? { ...g, soldOutOptions: [g.options[0]] } : g);
  const ecrit = await boutique('updateProductVariants', { id: fiche.id, variants: modifiees });
  verifier('la boutique marque une teinte épuisée', ecrit.statut === 200, `reçu ${ecrit.statut}`);

  const relu = await appeler('listProducts');
  const apres = relu.resultat.find((p) => p.id === fiche.id);
  verifier('la teinte revient bien épuisée',
    (apres.variants[0].soldOutOptions ?? []).includes(groupe.options[0]),
    JSON.stringify(apres.variants[0].soldOutOptions));
  verifier('et les autres options sont intactes',
    apres.variants[0].options.join('|') === groupe.options.join('|'));

  const photosApres = await appeler('getProductImages', { productId: fiche.id });
  verifier('LES PHOTOS SONT TOUJOURS LÀ',
    (photosApres.resultat ?? []).length === nbPhotos,
    `${nbPhotos} avant, ${(photosApres.resultat ?? []).length} après`);

  /* Le nuancier photo : on le rattache, on le relit, on le détache.
     Toutes les pièces n'en ont pas — « aucun » doit donc tenir. */
  const refusNuancier = await appeler('updateProductColorChart', { id: fiche.id, color_chart_id: 'jersey23' });
  verifier('une visiteuse ne rattache PAS de nuancier', refusNuancier.statut === 401,
    `reçu ${refusNuancier.statut}`);

  await boutique('updateProductColorChart', { id: fiche.id, color_chart_id: 'jersey23' });
  const avecNuancier = (await appeler('listProducts')).resultat.find((p) => p.id === fiche.id);
  verifier('le nuancier est rattaché', avecNuancier?.color_chart_id === 'jersey23',
    String(avecNuancier?.color_chart_id));

  await boutique('updateProductColorChart', { id: fiche.id, color_chart_id: '' });
  const sansNuancier = (await appeler('listProducts')).resultat.find((p) => p.id === fiche.id);
  verifier('et il se détache', sansNuancier?.color_chart_id === null,
    String(sansNuancier?.color_chart_id));

  const inconnue = await boutique('updateProductVariants', { id: 'fiche-qui-n-existe-pas', variants: [] });
  verifier('une fiche inconnue est refusée', inconnue.statut === 404, `reçu ${inconnue.statut}`);

  // On remet la fiche comme on l'a trouvée.
  await boutique('updateProductVariants', { id: fiche.id, variants: fiche.variants });
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Le groupe WhatsApp fait l\'aller-retour ──');

{
  /* Ces champs existaient dans le type du site mais n'étaient ni
     enregistrés ni relus : la boutique affichait le lien écrit dans le
     code. Ce bloc vérifie qu'ils vont et reviennent vraiment. */
  const avant = await appeler('getSettings');
  verifier('le groupe est lisible publiquement',
    avant.resultat?.whatsapp_group !== undefined,
    JSON.stringify(avant.resultat?.whatsapp_group));

  const groupe = {
    link: 'https://chat.whatsapp.com/RecetteAbcdef123456',
    title: 'Communauté de recette',
    subtitle: 'Texte de recette',
    badge: 'Essai',
    active: true,
  };
  const ecrit = await boutique('saveSettings', {
    settings: { ...avant.resultat, whatsapp_group: groupe },
  });
  verifier('la boutique enregistre son groupe', ecrit.statut === 200, `reçu ${ecrit.statut}`);
  verifier('il revient tel qu\'il est parti',
    JSON.stringify(ecrit.resultat?.whatsapp_group) === JSON.stringify(groupe),
    JSON.stringify(ecrit.resultat?.whatsapp_group));

  const relu = await appeler('getSettings');
  verifier('une visiteuse relit le lien du groupe',
    relu.resultat?.whatsapp_group?.link === groupe.link);

  await boutique('saveSettings', {
    settings: { ...avant.resultat, whatsapp_group: avant.resultat?.whatsapp_group ?? {} },
  });
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Les images de décor ──');

{
  /* Un PNG d'un pixel, écrit ici : la recette ne télécharge rien et ne
     dépend d'aucun fichier à côté d'elle. */
  const PIXEL =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  const vide = await appeler('getSiteImage', { cle: 'accueil' });
  verifier('une visiteuse peut demander le décor', vide.statut === 200, `reçu ${vide.statut}`);

  const refus = await appeler('saveSiteImage', { cle: 'accueil', image: PIXEL });
  verifier('une visiteuse ne peut PAS déposer de décor', refus.statut === 401, `reçu ${refus.statut}`);

  const pasUneImage = await boutique('saveSiteImage', { cle: 'accueil', image: 'bonjour' });
  verifier("un texte n'est pas accepté comme image", pasUneImage.statut === 400,
    `reçu ${pasUneImage.statut}`);

  /* Une photo non réduite ne doit pas pouvoir entrer : la page d'accueil
     la téléchargerait à chaque première visite. */
  const enorme = 'data:image/png;base64,' + 'A'.repeat(1_000_000);
  const tropLourd = await boutique('saveSiteImage', { cle: 'accueil', image: enorme });
  verifier('une image trop lourde est refusée', tropLourd.statut === 400, `reçu ${tropLourd.statut}`);

  const depose = await boutique('saveSiteImage', { cle: 'accueil', image: PIXEL });
  verifier('la boutique dépose son décor', depose.statut === 200, `reçu ${depose.statut}`);

  const relu = await appeler('getSiteImage', { cle: 'accueil' });
  verifier("le décor revient tel qu'il est parti", relu.resultat?.image === PIXEL);

  const autre = await appeler('getSiteImage', { cle: 'inexistant' });
  verifier('une clé inconnue rend « pas d\'image », pas une erreur',
    autre.statut === 200 && autre.resultat?.image === null, `reçu ${autre.statut}`);

  const retraitRefuse = await appeler('deleteSiteImage', { cle: 'accueil' });
  verifier('une visiteuse ne peut PAS retirer le décor', retraitRefuse.statut === 401,
    `reçu ${retraitRefuse.statut}`);

  await boutique('deleteSiteImage', { cle: 'accueil' });
  const apres = await appeler('getSiteImage', { cle: 'accueil' });
  verifier('retiré, il ne revient plus', apres.resultat?.image === null);
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── La voix d\'accueil ──');

{
  /* Deux octets de MP3, écrits ici : la recette ne télécharge rien. */
  const SON = 'data:audio/mpeg;base64,SUQzAwAAAAAAAA==';

  const vide = await appeler('getSiteSon', { cle: 'bienvenue' });
  verifier('une visiteuse peut demander la voix', vide.statut === 200, `reçu ${vide.statut}`);

  const refus = await appeler('saveSiteSon', { cle: 'bienvenue', son: SON });
  verifier('une visiteuse ne peut PAS déposer de voix', refus.statut === 401, `reçu ${refus.statut}`);

  /* Le contrôle du type n'est pas une politesse : sans lui, on pourrait
     ranger « data:text/html;... » sous une clé que la page d'entrée lit. */
  const pasUnSon = await boutique('saveSiteSon', { cle: 'bienvenue', son: 'bonjour' });
  verifier("un texte n'est pas accepté comme son", pasUnSon.statut === 400, `reçu ${pasUnSon.statut}`);

  const uneImage = await boutique('saveSiteSon', {
    cle: 'bienvenue',
    son: 'data:image/png;base64,AAAA',
  });
  verifier("une image n'est pas acceptée comme son", uneImage.statut === 400,
    `reçu ${uneImage.statut}`);

  const enorme = 'data:audio/mpeg;base64,' + 'A'.repeat(500_000);
  const tropLourd = await boutique('saveSiteSon', { cle: 'bienvenue', son: enorme });
  verifier('un son trop lourd est refusé', tropLourd.statut === 400, `reçu ${tropLourd.statut}`);

  const depose = await boutique('saveSiteSon', { cle: 'bienvenue', son: SON });
  verifier('la boutique dépose sa voix', depose.statut === 200, `reçu ${depose.statut}`);

  const relu = await appeler('getSiteSon', { cle: 'bienvenue' });
  verifier('la voix revient telle qu\'elle est partie', relu.resultat?.son === SON);

  const autre = await appeler('getSiteSon', { cle: 'inconnue' });
  verifier('une clé inconnue rend « pas de son », pas une erreur',
    autre.statut === 200 && autre.resultat?.son === null, `reçu ${autre.statut}`);

  /* Le son et l'image ne doivent pas se marcher dessus : deux tables. */
  const imageIntacte = await appeler('getSiteImage', { cle: 'bienvenue' });
  verifier("déposer un son ne crée pas d'image du même nom",
    imageIntacte.resultat?.image === null);

  const retraitRefuse = await appeler('deleteSiteSon', { cle: 'bienvenue' });
  verifier('une visiteuse ne peut PAS retirer la voix', retraitRefuse.statut === 401,
    `reçu ${retraitRefuse.statut}`);

  await boutique('deleteSiteSon', { cle: 'bienvenue' });
  const apres = await appeler('getSiteSon', { cle: 'bienvenue' });
  verifier('retirée, elle ne revient plus', apres.resultat?.son === null);
}

// ═══════════════════════════════════════════════════════════════════════
console.log('\n── Les alertes portent des secrets ──');

{
  const publique = await appeler('getAlertSettings');
  verifier('le canal ntfy n\'est pas lisible publiquement', publique.statut === 401,
    `reçu ${publique.statut}`);

  const reservee = await boutique('getAlertSettings');
  verifier('la boutique lit ses réglages d\'alerte', reservee.statut === 200);
}

// ═══════════════════════════════════════════════════════════════════════
console.log(`\n${'─'.repeat(60)}`);
console.log(`${verts} vérifications vertes, ${rouges.length} en échec.`);
if (rouges.length) {
  console.log('\nEn échec :');
  for (const r of rouges) console.log(`  · ${r}`);
  process.exit(1);
}
console.log('Le Worker fait ce qu\'il annonce.\n');
