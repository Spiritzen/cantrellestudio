// CS-R06B.1 — contenu éditorial des 18 pages régionales. Contenu uniquement ; présentation dans
// src/pages/regions/. Chaque texte est écrit pour sa région : ne jamais assembler un paragraphe par
// substitution d'un nom de région.
//
// RÈGLES : studio basé à Amiens, accompagnement à distance. Aucune implantation, client, déplacement,
// rendez-vous sur place, tarif, délai, maintenance ou statistique. Les situations sont des
// hypothèses formulées au conditionnel, pas des faits économiques. Villes : exemples non exhaustifs,
// rattachement vérifié (geo.api.gouv.fr, 07/12/2026), jamais dans les métadonnées.
// CS-R06B.5 : `coverage.cities` est affiché intégralement dans la section « Couverture régionale »
// (graphies officielles du référentiel des communes).

export type ProofId = "belkhir-depannage" | "sereno" | "agencyos";

export interface Region {
  slug: string;
  name: string;
  area: "metropole" | "outre-mer";
  /** « en Bretagne », « à La Réunion »… */
  locative: string;
  /** État d'avancement éditorial (l'indexation se décide dans regionStatus.mjs). */
  readiness: "brouillon" | "pret-a-valider";
  /** Angle de la page, aussi affiché sur le hub. */
  angle: string;
  title: string;
  h1: string;
  description: string;
  intro: string;
  /** Trois cas d'usage, dans l'ordre : site, application métier, développement sur mesure. */
  uses: [Block, Block, Block];
  guide: { title: string; points: [Block, Block, Block] };
  proof: { id: ProofId; why: string };
  collaboration: string;
  coverage: { title: string; text: string; cities: string[] };
  faq: Block[];
}

export interface Block {
  title: string;
  text: string;
}

export const regions: Region[] = [
  {
    slug: "hauts-de-france",
    name: "Hauts-de-France",
    area: "metropole",
    locative: "dans les Hauts-de-France",
    readiness: "pret-a-valider",
    angle: "Interventions et dépannage : être appelé, puis suivre ce qui a été fait.",
    title: "Sites et interventions, Hauts-de-France | Cantrelle Studio",
    h1: "Sites et outils d'intervention pour les entreprises des Hauts-de-France",
    description:
      "Artisans et services d'intervention des Hauts-de-France : un site qui déclenche l'appel et des outils pour suivre les demandes, avec un interlocuteur direct.",
    intro:
      "Quand votre activité se joue sur le terrain, le site doit dire en quelques secondes ce que vous faites, où vous allez et comment vous joindre. La suite se passe dans votre organisation : noter la demande, planifier, ne rien oublier.",
    uses: [
      { title: "Un site qui qualifie la demande avant l'appel", text: "Une page par métier, les communes ou secteurs couverts clairement indiqués et un numéro toujours à portée de pouce : le visiteur sait s'il est au bon endroit avant de vous appeler." },
      { title: "Un suivi d'intervention qui remplace le carnet", text: "De la demande reçue au passage effectué : statut, adresse du chantier, notes et pièces à prévoir, consultables par la personne sur place comme par celle au bureau." },
      { title: "Relier ce que vous saisissez deux fois", text: "Si une demande est recopiée du téléphone vers un tableur puis vers la facturation, ces passages peuvent être étudiés pour n'en garder qu'un." },
    ],
    guide: {
      title: "Trois décisions qui changent un site de dépannage",
      points: [
        { title: "La zone réellement servie", text: "Annoncer trop large fait perdre du temps aux deux côtés. Listez les secteurs où vous vous déplacez vraiment, et ceux pour lesquels vous refusez." },
        { title: "L'urgence et le devis", text: "Une fuite et un projet de rénovation n'attendent pas la même chose. Deux parcours séparés évitent de faire remplir un formulaire à quelqu'un qui a de l'eau par terre." },
        { title: "Qui répond, et quand", text: "Un bouton d'appel permanent n'a de sens que si quelqu'un décroche. Sinon, mieux vaut dire quand vous rappelez." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Un service de dépannage d'urgence de la région : une page par métier, la vérification de la zone d'intervention et l'appel accessible en permanence sur mobile." },
    collaboration:
      "Pour démarrer, rassemblez vos métiers, vos secteurs, quelques photos de chantiers qui vous appartiennent et la façon dont une demande vous arrive aujourd'hui. Les échanges se font par e-mail et par téléphone.",
    coverage: {
      title: "De la métropole lilloise à l'Oise",
      text: "Que vous interveniez autour de Lille, d'Arras, de Dunkerque ou de Beauvais, le point de départ est le même : votre zone de travail réelle. Le studio est basé à Amiens, qui a sa propre page.",
      cities: ["Amiens", "Lille", "Arras", "Dunkerque", "Calais", "Beauvais", "Valenciennes", "Saint-Quentin"],
    },
    faq: [
      { title: "Mon activité n'est pas le dépannage, suis-je concerné ?", text: "Oui. La même logique sert à tout métier qui reçoit des demandes puis se déplace : entretien, pose, diagnostic, services à domicile." },
      { title: "Faut-il une page par commune ?", text: "Non. Des pages presque identiques par commune n'aident pas vos clients. Mieux vaut une zone expliquée clairement et des pages utiles par métier." },
    ],
  },
  {
    slug: "ile-de-france",
    name: "Île-de-France",
    area: "metropole",
    locative: "en Île-de-France",
    readiness: "brouillon",
    angle: "Indépendants et prestataires B2B : se rendre lisible, qualifier les demandes.",
    title: "Sites B2B et automatisation en Île-de-France | Cantrelle Studio",
    h1: "Un site B2B clair et des demandes mieux qualifiées en Île-de-France",
    description:
      "Indépendants et prestataires B2B d'Île-de-France : un site qui explique votre offre, des demandes de devis mieux cadrées et moins de ressaisie.",
    intro:
      "Un acheteur professionnel compare plusieurs prestataires en peu de temps. Il cherche à savoir ce que vous faites précisément, pour quel type d'entreprise, et comment se passe un premier contact.",
    uses: [
      { title: "Une offre compréhensible sans vous au téléphone", text: "Des pages organisées par problème traité plutôt que par jargon interne, avec le périmètre, les livrables et ce que vous ne faites pas." },
      { title: "Un pipeline de demandes qui tient dans un écran", text: "Qui a demandé quoi, où en est la réponse, quelle relance est due : un outil simple quand la boîte de réception ne suffit plus." },
      { title: "Faire circuler les données entre vos logiciels", text: "Formulaire vers CRM, commande vers facturation, export mensuel : les liaisons possibles dépendent des accès qu'offre chaque logiciel, à vérifier avant de promettre quoi que ce soit." },
    ],
    guide: {
      title: "Avant de refaire un site B2B",
      points: [
        { title: "Relisez vos cinq dernières demandes", text: "Les questions que l'on vous repose à chaque fois devraient avoir leur réponse sur le site." },
        { title: "Choisissez ce que le formulaire doit filtrer", text: "Budget, échéance, taille de l'équipe : chaque champ obligatoire écarte aussi des prospects. N'en gardez que ceux qui changent votre réponse." },
        { title: "Vérifiez ce que vous avez le droit de montrer", text: "Logos et références clients demandent un accord. Un cas décrit sans nom vaut mieux qu'un logo non autorisé." },
      ],
    },
    proof: { id: "agencyos", why: "Une plateforme qui réunit clients, projets, temps et finance d'une activité de service : l'illustration d'un outil à plusieurs modules, quand les fichiers séparés ne tiennent plus." },
    collaboration:
      "Un interlocuteur unique, joignable par e-mail et par téléphone. Il est utile de désigner chez vous une seule personne qui tranche : les validations multiples sont la première cause d'allers-retours.",
    coverage: {
      title: "Paris, petite et grande couronne",
      text: "Une société installée à Paris, Nanterre, Créteil ou Versailles n'a pas besoin que son prestataire web soit dans la même rue : cadrage, validations et mise en ligne peuvent se faire à distance depuis Amiens.",
      cities: ["Paris", "Versailles", "Boulogne-Billancourt", "Créteil", "Nanterre", "Saint-Denis"],
    },
    faq: [
      { title: "Peut-on connecter le site à notre CRM ?", text: "Cela dépend de l'accès que propose votre CRM (API, import, e-mail). Le cadrage commence par cette vérification." },
      { title: "Nous avons déjà un site : faut-il tout refaire ?", text: "Pas forcément. Si la structure tient, réécrire les pages clés et revoir le formulaire peut suffire." },
    ],
  },
  {
    slug: "normandie",
    name: "Normandie",
    area: "metropole",
    locative: "en Normandie",
    readiness: "brouillon",
    angle: "Activités à saisons : ouvrir, fermer, annoncer complet sans y passer la soirée.",
    title: "Sites pour activités saisonnières en Normandie | Cantrelle Studio",
    h1: "Un site normand qui suit vos saisons",
    description:
      "Hébergements, loisirs, artisans de saison en Normandie : un site que vous tenez à jour facilement et des demandes de réservation mieux organisées.",
    intro:
      "Quand l'activité change selon le mois, un site figé devient vite faux : horaires d'été affichés en novembre, prestation complète encore proposée. La première question est de savoir ce que vous devez pouvoir changer vous-même.",
    uses: [
      { title: "Des informations datées, jamais périmées", text: "Périodes d'ouverture, prestations de saison et fermetures présentées à un seul endroit, pour éviter les versions contradictoires." },
      { title: "Les demandes de dates au même endroit", text: "Un tableau des demandes reçues, confirmées ou refusées, quand les messages, appels et réseaux sociaux se croisent." },
      { title: "Composer avec les plateformes de réservation", text: "Si vous utilisez déjà un service de réservation, le site peut y renvoyer proprement plutôt que de le dupliquer. Une synchronisation ne s'envisage que si le service la permet." },
    ],
    guide: {
      title: "Réservation en ligne ou simple demande ?",
      points: [
        { title: "La demande suffit souvent", text: "Si vous confirmez de toute façon à la main, un formulaire avec dates souhaitées est plus simple et moins coûteux qu'un calendrier en temps réel." },
        { title: "Le calendrier engage", text: "Une disponibilité affichée doit être exacte. Cela suppose une seule source tenue à jour, y compris le dimanche en pleine saison." },
        { title: "Préparez la basse saison", text: "C'est le moment de rassembler photos et textes : en pleine activité, personne n'a le temps de les chercher." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Projet client situé dans les Hauts-de-France, pas en Normandie. Il montre un parcours mobile où l'information utile et le contact passent avant le reste." },
    collaboration:
      "Mieux vaut cadrer et réaliser hors de votre pointe d'activité. Les validations peuvent se faire à distance, à votre rythme, par e-mail ou par téléphone.",
    coverage: {
      title: "Entre littoral et intérieur",
      text: "Une activité à Caen, Rouen, Le Havre ou loin de toute grande ville a le même besoin : des informations justes au bon moment. La liste n'a rien de limitatif.",
      cities: ["Rouen", "Caen", "Le Havre", "Évreux", "Cherbourg-en-Cotentin"],
    },
    faq: [
      { title: "Puis-je modifier les dates d'ouverture moi-même ?", text: "C'est un besoin à dire dès le départ : il change la façon de construire le site." },
      { title: "Que se passe-t-il quand tout est complet ?", text: "Le site peut l'annoncer et proposer les dates suivantes, à condition que l'information soit mise à jour." },
    ],
  },
  {
    slug: "bretagne",
    name: "Bretagne",
    area: "metropole",
    locative: "en Bretagne",
    readiness: "brouillon",
    angle: "Métiers de service : un catalogue de prestations lisible et des rendez-vous.",
    title: "Services et rendez-vous en Bretagne | Cantrelle Studio",
    h1: "Des prestations bien rangées, des rendez-vous plus simples en Bretagne",
    description:
      "Métiers de service en Bretagne : présentez vos prestations clairement et organisez les demandes de rendez-vous, avec un studio à distance.",
    intro:
      "Soins, conseil, réparation, cours : quand vous proposez beaucoup de prestations, le visiteur se perd avant de vous appeler. Le travail commence par les ranger comme lui les cherche.",
    uses: [
      { title: "Un catalogue qui se parcourt en trois gestes", text: "Des familles nommées avec les mots de vos clients, la durée ou les conditions quand elles comptent, et une action claire sur chaque prestation." },
      { title: "Un carnet de rendez-vous à vos règles", text: "Durées différentes, temps de trajet, jours réservés à certaines prestations : un outil dédié ne se justifie que si les agendas existants ne savent pas le faire." },
      { title: "Rappels et confirmations", text: "L'envoi automatique d'une confirmation ou d'un rappel peut être étudié, en tenant compte des coûts du service d'envoi et de la protection des données." },
    ],
    guide: {
      title: "Avant d'écrire votre carte de prestations",
      points: [
        { title: "Regroupez par besoin", text: "« J'ai mal au dos » ou « mon vélo ne freine plus » guide mieux qu'un nom de technique." },
        { title: "Décidez pour les prix", text: "Tarif, fourchette ou « sur devis » : choisissez une règle et tenez-la sur toutes les prestations." },
        { title: "Retirez ce que vous ne voulez plus faire", text: "Un catalogue plus court amène des demandes plus justes." },
      ],
    },
    proof: { id: "agencyos", why: "Un outil qui organise clients, projets et temps passé : utile comme repère quand les rendez-vous doivent aussi alimenter le suivi et la facturation." },
    collaboration:
      "Envoyez votre liste actuelle de prestations, même brouillonne : elle sert de base au premier échange. La suite se fait par e-mail et téléphone, entre vos rendez-vous.",
    coverage: {
      title: "Votre activité, en ville ou en centre-bourg",
      text: "À Rennes, Brest, Vannes ou Quimper comme dans une commune plus petite, vos clients veulent d'abord savoir si vous faites ce qu'ils cherchent. L'accompagnement se fait à distance.",
      cities: ["Rennes", "Brest", "Lorient", "Vannes", "Quimper", "Saint-Malo"],
    },
    faq: [
      { title: "Faut-il abandonner mon outil de rendez-vous actuel ?", text: "Non s'il vous convient : le site peut simplement y conduire." },
      { title: "Combien de prestations peut-on présenter ?", text: "Le nombre n'est pas la contrainte ; la lisibilité l'est. Au-delà d'une dizaine, il faut des familles." },
    ],
  },
  {
    slug: "grand-est",
    name: "Grand Est",
    area: "metropole",
    locative: "dans le Grand Est",
    readiness: "brouillon",
    angle: "Fournisseurs techniques : catalogue B2B, devis précis, échanges de données.",
    title: "Catalogue B2B et devis, Grand Est | Cantrelle Studio",
    h1: "Catalogue technique et demandes de devis pour le Grand Est",
    description:
      "Fabricants et fournisseurs du Grand Est : un catalogue consultable, des demandes de devis complètes dès le premier envoi et des données qui circulent.",
    intro:
      "Un devis technique mal renseigné coûte plusieurs allers-retours : dimensions manquantes, matière non précisée, quantité floue. Le site peut obtenir ces informations au bon moment.",
    uses: [
      { title: "Des références que l'on retrouve", text: "Fiches structurées par famille, caractéristiques comparables et documents à télécharger, plutôt qu'un long PDF difficile à lire sur téléphone." },
      { title: "Un chiffrage suivi de bout en bout", text: "Demande, étude, offre envoyée, relance, commande : voir d'un coup d'œil les devis en attente et qui doit agir." },
      { title: "Passer des fichiers aux échanges réguliers", text: "Import de tarifs, export vers votre gestion commerciale, formats imposés par un donneur d'ordre : chaque échange est à spécifier avec un exemple réel de fichier." },
    ],
    guide: {
      title: "Préparer un catalogue en ligne",
      points: [
        { title: "Une source unique des références", text: "Si trois fichiers se contredisent, le site reproduira la confusion. Désignez le fichier qui fait foi." },
        { title: "Ce qui est public", text: "Prix, plans et fiches détaillées ne sont pas toujours à montrer à tous : décidez avant la conception." },
        { title: "Les pièces jointes", text: "Recevoir des plans demande de fixer formats, taille et durée de conservation. C'est un choix de sécurité autant que de confort." },
      ],
    },
    proof: { id: "sereno", why: "Un SaaS de facturation dont le travail principal est la donnée structurée et les contrôles avant émission ; sa transmission à un tiers reste simulée." },
    collaboration:
      "Un premier lot d'exemples aide beaucoup : une dizaine de références, deux devis passés, un fichier d'échange. Ces éléments sont examinés avant toute proposition.",
    coverage: {
      title: "De la Champagne à l'Alsace",
      text: "Entreprises de Reims, Troyes, Metz, Nancy, Strasbourg ou Mulhouse : l'étude de vos fichiers et les validations se font à distance, sans déplacement à prévoir de votre côté.",
      cities: ["Strasbourg", "Reims", "Metz", "Nancy", "Mulhouse", "Troyes"],
    },
    faq: [
      { title: "Le catalogue peut-il exister en deux langues ?", text: "La structure peut le prévoir. Les traductions techniques doivent venir d'une personne qui maîtrise la langue et le métier ; le besoin s'évalue au cadrage." },
      { title: "Peut-on importer notre tableur de références ?", text: "En général oui après nettoyage. Un extrait permet de juger de l'effort." },
    ],
  },
  {
    slug: "pays-de-la-loire",
    name: "Pays de la Loire",
    area: "metropole",
    locative: "dans les Pays de la Loire",
    readiness: "brouillon",
    angle: "Équipes commerciales : du premier contact à la prise en charge, sans perte.",
    title: "Demandes commerciales, Pays de la Loire | Cantrelle Studio",
    h1: "Ne plus perdre une demande entre deux personnes, en Pays de la Loire",
    description:
      "PME des Pays de la Loire : un site qui oriente les demandes et un outil pour que l'équipe sache qui répond, à quoi et quand.",
    intro:
      "À deux ou à quinze, le même problème revient : chacun croit qu'un collègue a répondu. Le site n'est que la porte d'entrée ; ce qui compte est ce qui se passe derrière.",
    uses: [
      { title: "Des portes d'entrée séparées", text: "Nouveau client, client existant, fournisseur, candidature : orienter dès la page de contact évite que tout arrive dans la même boîte." },
      { title: "Une prise en charge visible", text: "Chaque demande a un responsable et un état. Les rôles limitent ce que chacun voit et modifie." },
      { title: "Prévenir au bon endroit", text: "Notification par e-mail ou dans l'outil que l'équipe consulte déjà, selon ce que celui-ci permet." },
    ],
    guide: {
      title: "Décrire votre circuit avant de l'outiller",
      points: [
        { title: "Suivez une demande réelle", text: "Notez chaque personne et chaque outil qu'elle traverse. Les trous apparaissent tout de suite." },
        { title: "Peu d'états", text: "« À traiter », « en cours », « en attente du client », « terminé » suffisent souvent. Plus il y en a, moins ils sont tenus." },
        { title: "Prévoyez les absences", text: "Décidez qui reprend les demandes d'une personne en congé." },
      ],
    },
    proof: { id: "agencyos", why: "La gestion d'équipe, les rôles et les invitations font partie de ce projet : un exemple concret de répartition des accès." },
    collaboration:
      "Associez au cadrage la personne qui reçoit réellement les demandes, pas seulement la direction. Les échanges se font à distance, par e-mail et téléphone.",
    coverage: {
      title: "Plusieurs sites, une même file d'attente",
      text: "Une équipe répartie entre Nantes, Angers, Le Mans ou La Roche-sur-Yon peut partager le même suivi en ligne. Le studio, à Amiens, accompagne le projet à distance.",
      cities: ["Nantes", "Angers", "Le Mans", "Saint-Nazaire", "Laval", "La Roche-sur-Yon"],
    },
    faq: [
      { title: "Un logiciel du marché ne suffirait-il pas ?", text: "Souvent si. Le développement n'a de sens que si votre circuit ne rentre dans aucun outil existant ; le cadrage sert aussi à le dire." },
      { title: "Qui verra les données ?", text: "Les accès se définissent par rôle. Il faut décider avant qui voit les coordonnées et les montants." },
    ],
  },
  {
    slug: "centre-val-de-loire",
    name: "Centre-Val de Loire",
    area: "metropole",
    locative: "en Centre-Val de Loire",
    readiness: "brouillon",
    angle: "Commerces indépendants : horaires, informations pratiques, commandes simples.",
    title: "Sites de commerces, Centre-Val de Loire | Cantrelle Studio",
    h1: "Un site de commerce utile au quotidien, en Centre-Val de Loire",
    description:
      "Commerces indépendants du Centre-Val de Loire : un site sobre avec les informations que vos clients cherchent, et des commandes mieux notées.",
    intro:
      "Avant de venir, on veut savoir si c'est ouvert, ce que vous vendez et comment s'y rendre. Un petit site qui répond juste à cela rend plus service qu'une boutique en ligne abandonnée.",
    uses: [
      { title: "Les informations pratiques d'abord", text: "Horaires, jours de fermeture, produits phares, moyens de paiement et contact, lisibles sans zoomer." },
      { title: "Commandes à retirer, sans carnet égaré", text: "Une liste des commandes par jour de retrait, pour un traiteur, un fleuriste ou un artisan alimentaire." },
      { title: "Relier la vitrine à la caisse", text: "Quand le logiciel de caisse permet d'exporter ses produits, on peut éviter de les ressaisir. Sinon, mieux vaut une sélection courte tenue à la main." },
    ],
    guide: {
      title: "Faut-il vendre en ligne ?",
      points: [
        { title: "Comptez le temps de préparation", text: "Photos, stocks, emballage, retours : une boutique en ligne est une seconde activité." },
        { title: "Testez avec le retrait en magasin", text: "Prendre des commandes sans paiement en ligne permet de vérifier la demande à moindre frais." },
        { title: "Choisissez qui met à jour", text: "Sans personne désignée, les horaires affichés deviennent faux en quelques mois." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Projet client réalisé pour une entreprise des Hauts-de-France : structure de pages claire et contact immédiat sur mobile, deux qualités utiles à un commerce." },
    collaboration:
      "Un premier échange téléphonique en dehors des heures d'affluence, puis des validations par e-mail : le projet ne doit pas vous prendre la boutique.",
    coverage: {
      title: "Du centre-ville au village",
      text: "À Tours, Orléans, Bourges ou Chartres, et tout autant dans une commune où vous êtes le seul commerce du genre, la distance avec le studio ne change rien au travail.",
      cities: ["Tours", "Orléans", "Bourges", "Blois", "Chartres", "Châteauroux"],
    },
    faq: [
      { title: "J'ai déjà une page sur un réseau social, pourquoi un site ?", text: "La page sert à animer ; le site garde les informations stables à une adresse qui vous appartient. Les deux se complètent." },
      { title: "Puis-je commencer petit ?", text: "Oui : une page bien faite aujourd'hui peut être complétée plus tard." },
    ],
  },
  {
    slug: "bourgogne-franche-comte",
    name: "Bourgogne-Franche-Comté",
    area: "metropole",
    locative: "en Bourgogne-Franche-Comté",
    readiness: "brouillon",
    angle: "Savoir-faire de fabrication : montrer le travail, recevoir des demandes précises.",
    title: "Savoir-faire, Bourgogne-Franche-Comté | Cantrelle Studio",
    h1: "Montrer un savoir-faire de Bourgogne-Franche-Comté sans le résumer à un slogan",
    description:
      "Ateliers et fabricants de Bourgogne-Franche-Comté : un site qui montre votre travail, des demandes mieux détaillées et un suivi des commandes sur mesure.",
    intro:
      "Un client qui commande une pièce ou une série veut voir comment vous travaillez avant de vous confier son projet. Des photos réelles et des explications précises font plus qu'une liste de qualités.",
    uses: [
      { title: "Le geste et le résultat", text: "Pages par type d'ouvrage, étapes de fabrication, matières et limites de ce que l'atelier sait faire, avec vos propres photos." },
      { title: "Le suivi d'une commande sur mesure", text: "Croquis validé, acompte, fabrication, finition, livraison : un tableau où chaque commande garde ses décisions et ses échéances." },
      { title: "Un configurateur seulement s'il est justifié", text: "Quand les variantes suivent des règles stables (dimensions, essences, finitions), une demande guidée peut éviter des échanges. Si chaque pièce est unique, un bon formulaire suffit." },
    ],
    guide: {
      title: "Réunir la matière avant le site",
      points: [
        { title: "Photographiez en cours de travail", text: "Les étapes intermédiaires disent plus que l'objet fini posé sur fond blanc." },
        { title: "Écrivez vos contraintes", text: "Dimensions maximales, quantités minimales, périodes chargées : ces informations trient les demandes à votre place." },
        { title: "Vérifiez les droits", text: "Une réalisation faite pour un client n'est pas toujours publiable : demandez avant." },
      ],
    },
    proof: { id: "sereno", why: "Sereno traduit un processus à règles strictes en étapes explicites. La même démarche s'applique au suivi d'une commande qui ne doit rien sauter." },
    collaboration:
      "Vous connaissez votre métier, pas forcément le web : le cadrage part de vos mots et d'exemples de commandes passées. Tout peut se valider à distance.",
    coverage: {
      title: "Ateliers de Dijon au Territoire de Belfort",
      text: "Que l'atelier soit à Dijon, Besançon, Auxerre, Belfort ou à l'écart, vos photos et vos explications sont la matière première ; elles voyagent très bien par e-mail.",
      cities: ["Dijon", "Besançon", "Belfort", "Auxerre", "Chalon-sur-Saône", "Nevers"],
    },
    faq: [
      { title: "Je n'ai pas de belles photos, est-ce bloquant ?", text: "Non pour démarrer, oui pour convaincre. Quelques prises de vue nettes à la lumière du jour valent mieux que des images de banque." },
      { title: "Peut-on vendre des pièces uniques en ligne ?", text: "C'est possible, mais la gestion des stocks à l'unité et des expéditions doit être cadrée avant." },
    ],
  },
  {
    slug: "nouvelle-aquitaine",
    name: "Nouvelle-Aquitaine",
    area: "metropole",
    locative: "en Nouvelle-Aquitaine",
    readiness: "brouillon",
    angle: "Activités et loisirs : afficher les disponibilités et absorber les pics de demandes.",
    title: "Disponibilités, Nouvelle-Aquitaine | Cantrelle Studio",
    h1: "Absorber les pics de demandes en Nouvelle-Aquitaine",
    description:
      "Activités encadrées, loisirs et services de Nouvelle-Aquitaine : disponibilités lisibles, demandes triées et réponses plus rapides aux périodes chargées.",
    intro:
      "Quand les mêmes questions arrivent vingt fois par jour, répondre devient un second métier. Le site peut en traiter une partie à votre place, à condition de savoir lesquelles.",
    uses: [
      { title: "Répondre avant qu'on vous demande", text: "Niveau requis, âge, équipement, point de rendez-vous, conditions en cas de mauvais temps : des réponses placées là où la question se pose." },
      { title: "Des créneaux et des jauges", text: "Quand les places sont limitées par séance, un outil peut compter les inscrits et éviter les doublons entre appels et messages." },
      { title: "Informer en cas d'annulation", text: "Prévenir tous les inscrits d'un créneau en une action peut être étudié, avec leur consentement et un moyen d'envoi adapté." },
    ],
    guide: {
      title: "Alléger la boîte de réception",
      points: [
        { title: "Triez un mois de messages", text: "Les questions répétées forment le plan de votre page d'informations." },
        { title: "Annoncez votre délai de réponse", text: "En période chargée, dire « réponse sous deux jours » évite les relances, si vous le tenez." },
        { title: "Fixez la règle d'annulation", text: "Elle doit être écrite avant d'ouvrir les inscriptions en ligne." },
      ],
    },
    proof: { id: "agencyos", why: "Planification, temps et suivi regroupés dans un même outil : un repère pour des activités organisées en créneaux et en équipes." },
    collaboration:
      "Planifiez le projet en dehors de vos semaines les plus pleines. Les validations par e-mail permettent d'avancer sans réunion imposée.",
    coverage: {
      title: "Un territoire étendu, un fonctionnement à distance",
      text: "De La Rochelle à Bayonne, de Limoges à Bordeaux ou Pau, l'accompagnement se déroule de la même façon : à distance, avec un interlocuteur direct.",
      cities: ["Bordeaux", "Limoges", "Poitiers", "La Rochelle", "Pau", "Bayonne", "Angoulême"],
    },
    faq: [
      { title: "Le paiement à l'inscription est-il possible ?", text: "Techniquement oui via un prestataire de paiement, dont les frais et conditions sont à votre charge ; à décider au cadrage." },
      { title: "Et si je préfère garder les inscriptions par téléphone ?", text: "Alors le site doit surtout réduire les questions préalables : c'est un projet plus simple." },
    ],
  },
  {
    slug: "occitanie",
    name: "Occitanie",
    area: "metropole",
    locative: "en Occitanie",
    readiness: "brouillon",
    angle: "Projets à plusieurs étapes : demande sur mobile, rendez-vous, suivi partagé.",
    title: "Demandes et suivi en Occitanie | Cantrelle Studio",
    h1: "De la demande sur téléphone au projet suivi, en Occitanie",
    description:
      "Prestataires d'Occitanie : un parcours de demande pensé pour le mobile et un suivi de projets à étapes partagé avec vos clients ou votre équipe.",
    intro:
      "Rénovation, aménagement, événement : un projet de plusieurs semaines commence souvent par un message tapé sur un téléphone. Ce premier message doit être facile à écrire et suffisant pour répondre.",
    uses: [
      { title: "Un formulaire que l'on termine", text: "Peu de champs, des choix à toucher plutôt que du texte à saisir, et la possibilité d'envoyer les détails ensuite." },
      { title: "Les jalons d'un projet au clair", text: "Visite, devis, accord, travaux, réception : chaque dossier montre où il en est et ce qui bloque." },
      { title: "Un espace client, si le suivi le mérite", text: "Donner au client un accès à l'avancement et aux documents se justifie pour des dossiers longs ; pour une prestation d'une heure, c'est inutile." },
    ],
    guide: {
      title: "Tester votre parcours mobile en deux minutes",
      points: [
        { title: "D'une seule main", text: "Essayez d'envoyer une demande depuis votre téléphone, debout. Tout ce qui agace agace aussi vos clients." },
        { title: "Avec une connexion moyenne", text: "Des photos énormes retardent la page avant même le formulaire." },
        { title: "Jusqu'à la réponse", text: "Que reçoit la personne après l'envoi ? Un simple accusé clair évite le doute." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Un projet client des Hauts-de-France conçu d'abord pour le téléphone : choix du métier, vérification de secteur puis contact." },
    collaboration:
      "Vous pouvez tester les étapes sur votre propre téléphone et renvoyer vos remarques par message : c'est la meilleure recette pour un parcours mobile.",
    coverage: {
      title: "Autour des métropoles comme loin d'elles",
      text: "Toulouse et Montpellier ne sont pas les seuls cas : une entreprise à Nîmes, Perpignan, Albi ou Tarbes, ou dans une vallée, travaille avec le studio de la même manière.",
      cities: ["Toulouse", "Montpellier", "Nîmes", "Perpignan", "Béziers", "Albi", "Tarbes"],
    },
    faq: [
      { title: "Faut-il une application à installer ?", text: "Rarement. Un site bien conçu fonctionne dans le navigateur, sans installation." },
      { title: "Les clients peuvent-ils envoyer des photos ?", text: "C'est faisable, avec des limites de taille et de format et une durée de conservation définie." },
    ],
  },
  {
    slug: "auvergne-rhone-alpes",
    name: "Auvergne-Rhône-Alpes",
    area: "metropole",
    locative: "en Auvergne-Rhône-Alpes",
    readiness: "brouillon",
    angle: "Prestations techniques : intégrations, suivi des opérations, reprise de l'existant.",
    title: "Intégrations, Auvergne-Rhône-Alpes | Cantrelle Studio",
    h1: "Faire évoluer vos outils techniques en Auvergne-Rhône-Alpes",
    description:
      "Entreprises techniques d'Auvergne-Rhône-Alpes : reprise d'un existant, intégrations entre logiciels et suivi des opérations, étudiés avant d'être promis.",
    intro:
      "Vous avez déjà des logiciels, des fichiers et peut-être un développement ancien que plus personne n'ose toucher. Repartir de zéro est rarement la première bonne réponse.",
    uses: [
      { title: "Un site à la hauteur de votre technicité", text: "Domaines d'intervention, équipements, normes que vous appliquez réellement et exemples autorisés, pour des interlocuteurs qui savent lire une fiche technique." },
      { title: "Le suivi des opérations en cours", text: "Ordres de travail, contrôles, anomalies et historique réunis, avec des droits différents selon les rôles." },
      { title: "Reprendre un code ou un fichier critique", text: "Audit de l'existant, identification de ce qui est fragile, puis évolution par petites étapes vérifiables." },
    ],
    guide: {
      title: "Avant d'intégrer deux logiciels",
      points: [
        { title: "Qui est la référence ?", text: "Pour chaque donnée, un seul système doit faire foi. Sans cette règle, la synchronisation propage les erreurs." },
        { title: "Obtenez la documentation", text: "Demandez à l'éditeur ce que son logiciel permet et à quel coût, avant tout chiffrage." },
        { title: "Prévoyez la panne", text: "Que faites-vous si la liaison s'arrête un matin ? Une procédure manuelle doit rester possible." },
      ],
    },
    proof: { id: "sereno", why: "API versionnée, contrôles avant émission et tests automatisés : la partie la plus proche d'un travail d'intégration. L'envoi à une plateforme externe y est simulé." },
    collaboration:
      "Le cadrage a besoin d'un accès en lecture aux exemples, jamais de mots de passe envoyés par e-mail. La personne qui connaît l'existant doit être associée.",
    coverage: {
      title: "De Clermont-Ferrand aux Alpes",
      text: "Sociétés de Lyon, Grenoble, Saint-Étienne, Annecy, Chambéry, Valence ou Clermont-Ferrand : l'analyse de l'existant se mène très bien à distance quand les accès sont préparés.",
      cities: ["Lyon", "Grenoble", "Clermont-Ferrand", "Saint-Étienne", "Annecy", "Chambéry", "Valence"],
    },
    faq: [
      { title: "Pouvez-vous reprendre un logiciel que vous n'avez pas écrit ?", text: "Cela se juge sur pièces : langage, tests, documentation et accès au code. La réponse peut être non." },
      { title: "Faut-il arrêter l'activité pendant la migration ?", text: "L'objectif est de l'éviter en procédant par lots, mais cela dépend de l'existant et se décide au cadrage." },
    ],
  },
  {
    slug: "provence-alpes-cote-d-azur",
    name: "Provence-Alpes-Côte d'Azur",
    area: "metropole",
    locative: "en Provence-Alpes-Côte d'Azur",
    readiness: "brouillon",
    angle: "Services à clientèle de passage : être compris vite, y compris par un visiteur.",
    title: "Sites de services en PACA | Cantrelle Studio",
    h1: "Être compris d'un client de passage en Provence-Alpes-Côte d'Azur",
    description:
      "Services en Provence-Alpes-Côte d'Azur : un site compris en quelques secondes par un visiteur qui ne vous connaît pas, et des demandes bien reçues.",
    intro:
      "Une partie de vos clients ne connaît ni le quartier ni vos habitudes. Ils décident depuis un écran, parfois dans une autre langue, avec peu de temps. Tout ce qui est implicite pour vous doit être écrit.",
    uses: [
      { title: "Qui, où, quand, comment payer", text: "La zone desservie, les conditions d'accès, les langues réellement parlées et le moyen de réserver, visibles sans chercher." },
      { title: "Garder l'historique des demandes", text: "Quand un client revient la saison suivante, retrouver sa demande précédente évite de tout redemander, dans le respect des durées de conservation." },
      { title: "Versions linguistiques", text: "Un site peut être structuré pour plusieurs langues. Mieux vaut deux langues relues que cinq traduites automatiquement." },
    ],
    guide: {
      title: "Penser au visiteur qui ne vous connaît pas",
      points: [
        { title: "Pas de raccourcis locaux", text: "Un nom de quartier ou de plage ne dit rien à un nouveau venu : ajoutez un repère." },
        { title: "Des prix et conditions explicites", text: "Supplément, acompte, annulation : l'incertitude fait partir plus que le montant." },
        { title: "Un contact qui accepte le différé", text: "Un formulaire reste utile quand l'appel est impossible ou la langue hésitante." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Ce projet client, situé dans les Hauts-de-France, montre comment faire vérifier à un inconnu qu'il est dans la bonne zone avant de vous contacter." },
    collaboration:
      "Envoyez les questions que vos clients de passage posent le plus : elles guident les textes. Les validations se font à distance.",
    coverage: {
      title: "Littoral, villes et arrière-pays",
      text: "À Marseille, Nice, Toulon, Aix-en-Provence, Avignon ou Cannes, comme dans un village de l'arrière-pays, le site s'adresse à quelqu'un qui découvre. L'accompagnement est assuré à distance.",
      cities: ["Marseille", "Nice", "Toulon", "Aix-en-Provence", "Avignon", "Cannes"],
    },
    faq: [
      { title: "Traduisez-vous les textes ?", text: "Prévoyez des textes traduits ou relus par une personne compétente : le site est construit pour accueillir les versions que vous fournissez." },
      { title: "Peut-on masquer une prestation hors saison ?", text: "Oui, si ce besoin est prévu dès la conception." },
    ],
  },
  {
    slug: "corse",
    name: "Corse",
    area: "metropole",
    locative: "en Corse",
    readiness: "brouillon",
    angle: "Informations qui changent : tenir à jour et prendre contact à distance.",
    title: "Site à jour et contact en Corse | Cantrelle Studio",
    h1: "Un site corse dont les informations restent justes",
    description:
      "Prestataires en Corse : des informations pratiques faciles à tenir à jour et une prise de contact claire, avec un accompagnement entièrement à distance.",
    intro:
      "Quand un client organise sa venue à l'avance, une information fausse lui coûte un trajet. La priorité est de pouvoir corriger vite ce qui change : disponibilité, accès, conditions.",
    uses: [
      { title: "Un bandeau d'information qui compte", text: "Un emplacement unique pour les changements du moment, daté, que l'on retire quand il n'a plus lieu d'être." },
      { title: "Demandes préparées à l'avance", text: "Dates, nombre de personnes, lieu : un suivi des demandes lointaines avec les confirmations à envoyer à l'approche." },
      { title: "Mise à jour sans développeur", text: "Si les changements sont fréquents, prévoir une interface de saisie simple pour les zones concernées, plutôt que de tout rendre modifiable." },
    ],
    guide: {
      title: "Ce qui doit pouvoir changer en cinq minutes",
      points: [
        { title: "La disponibilité", text: "Complet, sur liste d'attente, fermé : trois états clairs." },
        { title: "L'accès", text: "Itinéraire, lieu de remise, contraintes de saison : dites-le avant qu'on vous le demande." },
        { title: "La date de mise à jour", text: "L'afficher montre au visiteur que l'information est vivante, et vous rappelle de la tenir." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Projet client situé sur le continent, dans les Hauts-de-France : un exemple de pages structurées autour d'une zone et d'un contact immédiat." },
    collaboration:
      "Aucun déplacement n'est prévu : cadrage, validations et mise en ligne se font à distance. Regroupez vos retours par écrit pour avancer sans dépendre d'un appel.",
    coverage: {
      title: "D'un bout à l'autre de l'île",
      text: "Ajaccio, Bastia, Porto-Vecchio, Corte ou Calvi ne sont que des exemples : seul compte l'endroit où vos clients doivent vous trouver.",
      cities: ["Ajaccio", "Bastia", "Porto-Vecchio", "Corte", "Calvi"],
    },
    faq: [
      { title: "Peut-on travailler sans se rencontrer ?", text: "Oui : l'accompagnement proposé ici est à distance, par e-mail et téléphone." },
      { title: "Un contenu en corse est-il possible ?", text: "La structure peut l'accueillir. Les textes doivent venir de vous ou d'un locuteur compétent." },
    ],
  },
  {
    slug: "guadeloupe",
    name: "Guadeloupe",
    area: "outre-mer",
    locative: "en Guadeloupe",
    readiness: "pret-a-valider",
    angle: "Commerces et services sur mobile, avec des échanges organisés malgré le décalage.",
    title: "Sites pour commerces et services en Guadeloupe | Cantrelle Studio",
    h1: "Un site mobile pour votre commerce ou service en Guadeloupe",
    description:
      "Commerces et services de Guadeloupe : un site pensé pour le téléphone et un travail à distance organisé en tenant compte du décalage avec l'Hexagone.",
    intro:
      "Votre client vous cherche souvent depuis son téléphone et veut agir tout de suite : appeler, écrire, vérifier que vous êtes ouvert. Et votre prestataire est de l'autre côté de l'Atlantique : cela s'organise.",
    uses: [
      { title: "L'essentiel sur un petit écran", text: "Activité, horaires, secteur et boutons d'action en tête de page, sans carrousel ni images lourdes." },
      { title: "Noter les commandes et demandes", text: "Un suivi simple de qui a demandé quoi et pour quand, quand tout arrive par messagerie instantanée." },
      { title: "Partir de vos outils actuels", text: "Tableur, messagerie, logiciel de caisse : regarder d'abord ce qui peut être relié avant d'ajouter un outil." },
    ],
    guide: {
      title: "Travailler avec un décalage de 5 à 6 heures",
      points: [
        { title: "Votre matin, l'après-midi d'Amiens", text: "La Guadeloupe a 5 heures de retard sur Paris en hiver et 6 en été : le créneau commun est surtout votre matinée." },
        { title: "Un appel utile, le reste par écrit", text: "Un point téléphonique préparé, puis des retours écrits que chacun traite à son heure." },
        { title: "Des validations groupées", text: "Rassembler les remarques en une fois évite d'attendre un jour entre chaque question." },
      ],
    },
    proof: { id: "belkhir-depannage", why: "Un projet client de l'Hexagone (Hauts-de-France) : parcours mobile direct entre le besoin et l'appel." },
    collaboration:
      "Le créneau des échanges est convenu selon les disponibilités de chacun, sans engagement d'horaire. L'e-mail permet d'avancer entre deux points.",
    coverage: {
      title: "Grande-Terre, Basse-Terre et au-delà",
      text: "Que vous soyez aux Abymes, à Baie-Mahault, à Basse-Terre ou au Gosier, le travail se fait à distance de la même façon ; les autres communes sont bien sûr concernées.",
      cities: ["Pointe-à-Pitre", "Les Abymes", "Baie-Mahault", "Basse-Terre", "Le Gosier"],
    },
    faq: [
      { title: "Quand pouvons-nous nous parler ?", text: "En pratique, en fin de matinée chez vous, ce qui correspond à la fin d'après-midi dans l'Hexagone. Le créneau précis se fixe ensemble." },
      { title: "Le site sera-t-il utilisable avec un téléphone modeste ?", text: "C'est un objectif de conception : pages légères et actions simples. Précisez les appareils de vos clients si vous les connaissez." },
    ],
  },
  {
    slug: "martinique",
    name: "Martinique",
    area: "outre-mer",
    locative: "en Martinique",
    readiness: "pret-a-valider",
    angle: "Devis et rendez-vous : des échanges asynchrones qui avancent quand même.",
    title: "Devis et rendez-vous en ligne en Martinique | Cantrelle Studio",
    h1: "Des demandes de devis claires, même à des heures différentes, en Martinique",
    description:
      "Prestataires de Martinique : un parcours de devis et de rendez-vous qui recueille les bonnes informations, et un projet mené à distance par écrit.",
    intro:
      "Un échange qui demande trois relances pour obtenir une adresse ou une date fatigue tout le monde. Un bon parcours de demande fait ce travail avant que vous n'interveniez.",
    uses: [
      { title: "Une demande complète du premier coup", text: "Type de prestation, commune, période souhaitée et moyen de rappel : juste ce qu'il faut pour chiffrer ou proposer une date." },
      { title: "Devis et rendez-vous reliés", text: "Un devis accepté devient une date à planifier sans nouvelle saisie." },
      { title: "Confirmer automatiquement la réception", text: "Un message indiquant que la demande est arrivée et quand vous répondrez peut être mis en place, après vérification du service d'envoi." },
    ],
    guide: {
      title: "Réussir un projet par échanges différés",
      points: [
        { title: "Un message, un sujet", text: "Les retours mélangés se perdent. Un point par remarque, avec la page concernée." },
        { title: "Une capture d'écran", text: "Elle remplace un quart d'heure d'explication, surtout quand on ne peut pas se parler tout de suite." },
        { title: "Compter le décalage", text: "5 heures de moins qu'à Paris en hiver, 6 en été : une question envoyée votre après-midi sera lue le lendemain matin dans l'Hexagone." },
      ],
    },
    proof: { id: "sereno", why: "Sereno enchaîne les états d'une facture et de son avoir : le même principe relie une demande, un devis et sa suite. Sa transmission externe est simulée." },
    collaboration:
      "L'écrit porte l'essentiel du projet ; le téléphone sert aux points qui méritent discussion, à un horaire convenu ensemble selon les disponibilités.",
    coverage: {
      title: "Sur toute l'île",
      text: "Fort-de-France, Le Lamentin, Schœlcher, Le Robert ou Le Marin : ces exemples ne limitent rien, puisque aucune intervention sur place n'est en jeu.",
      cities: ["Fort-de-France", "Le Lamentin", "Schœlcher", "Le Robert", "Le Marin"],
    },
    faq: [
      { title: "Le devis peut-il être calculé automatiquement ?", text: "Seulement si vos prix suivent des règles stables. Sinon la demande est préparée et vous gardez la main sur le montant." },
      { title: "Puis-je valider sans appel ?", text: "Oui, les validations par écrit conviennent très bien au travail à distance." },
    ],
  },
  {
    slug: "guyane",
    name: "Guyane",
    area: "outre-mer",
    locative: "en Guyane",
    readiness: "pret-a-valider",
    angle: "Dossiers à suivre : formulaires sobres, pages légères, rien qui se perde.",
    title: "Formulaires et dossiers en Guyane | Cantrelle Studio",
    h1: "Des formulaires sobres et des dossiers suivis, pour la Guyane",
    description:
      "Structures et entreprises de Guyane : des pages légères, des formulaires qui ne font pas perdre la saisie et un suivi de dossiers conçu à distance.",
    intro:
      "Un formulaire long qui échoue à la dernière étape ne sera pas rempli deux fois. La sobriété n'est pas un style : c'est la condition pour que les demandes arrivent, quel que soit l'appareil ou la connexion.",
    uses: [
      { title: "Des pages qui se chargent avec peu", text: "Images compressées, pas de vidéo automatique, texte utile avant les décorations." },
      { title: "Un dossier, ses pièces, son état", text: "Pour une structure qui instruit des demandes : pièces reçues, pièces manquantes, prochaine action et historique." },
      { title: "Saisie qui résiste aux interruptions", text: "Découper un formulaire et conserver la saisie en cas d'échec se prévoit ; un fonctionnement hors connexion est un besoin distinct, à étudier." },
    ],
    guide: {
      title: "Alléger un formulaire",
      points: [
        { title: "Chaque champ doit servir", text: "Si une information n'est jamais utilisée, ne la demandez pas." },
        { title: "Les pièces ensuite", text: "Accepter la demande d'abord et les justificatifs après évite de tout perdre sur un envoi lourd." },
        { title: "Travailler à 4 ou 5 heures d'écart", text: "La Guyane a 4 heures de retard sur Paris en hiver, 5 en été. Votre matinée recoupe l'après-midi de l'Hexagone." },
      ],
    },
    proof: { id: "sereno", why: "Contrôles avant validation et statuts successifs : Sereno illustre la logique d'un dossier qui ne passe à l'étape suivante que s'il est complet." },
    collaboration:
      "Dites au cadrage dans quelles conditions réelles les utilisateurs saisiront : c'est à vous de le savoir, et cela oriente la conception. Les échanges se font à distance.",
    coverage: {
      title: "Du littoral au Maroni",
      text: "Que le projet parte de Cayenne, Kourou, Matoury ou Saint-Laurent-du-Maroni, les utilisateurs n'ont pas tous les mêmes conditions d'accès : on part de leur situation, pas d'une hypothèse.",
      cities: ["Cayenne", "Kourou", "Saint-Laurent-du-Maroni", "Matoury", "Remire-Montjoly"],
    },
    faq: [
      { title: "Le site peut-il fonctionner sans connexion ?", text: "Un site ordinaire non. Un mode hors ligne avec synchronisation est un développement spécifique, dont le besoin doit être confirmé." },
      { title: "Comment protéger les pièces envoyées ?", text: "Accès restreints, transport chiffré et durée de conservation définie : ces points sont à cadrer avant d'accepter le moindre fichier." },
    ],
  },
  {
    slug: "la-reunion",
    name: "La Réunion",
    area: "outre-mer",
    locative: "à La Réunion",
    readiness: "pret-a-valider",
    angle: "Catalogue de services : demandes organisées et validations avec une avance horaire.",
    title: "Catalogue de services et demandes à La Réunion | Cantrelle Studio",
    h1: "Un catalogue de services et des demandes bien rangées à La Réunion",
    description:
      "Entreprises de services à La Réunion : un catalogue lisible, des demandes organisées et un projet à distance qui tire parti du décalage horaire.",
    intro:
      "Quand votre offre couvre plusieurs services, le client doit trouver le bon sans vous appeler pour demander lequel. Et quand le prestataire a quelques heures de décalage, les retours peuvent s'enchaîner utilement.",
    uses: [
      { title: "Un catalogue par situation", text: "Services regroupés par besoin du client, avec ce qui est inclus, ce qui ne l'est pas et comment le demander." },
      { title: "Une demande, un responsable", text: "Répartir les demandes reçues selon le service concerné et voir celles qui attendent." },
      { title: "Un catalogue alimenté par vos données", text: "Si vos services et prix vivent déjà dans un fichier tenu à jour, il peut devenir la source du site." },
    ],
    guide: {
      title: "Mettre à profit 2 à 3 heures d'avance",
      points: [
        { title: "Vos retours le soir", text: "La Réunion est en avance de 3 heures sur Paris en hiver et de 2 en été : ce que vous envoyez en fin de journée arrive dans l'après-midi de l'Hexagone." },
        { title: "Un créneau commun large", text: "Le début d'après-midi réunionnais correspond à la matinée d'Amiens." },
        { title: "Des jalons écrits", text: "Noter ce qui est validé à chaque étape évite de rouvrir les décisions." },
      ],
    },
    proof: { id: "agencyos", why: "Plusieurs domaines métier réunis dans une même interface sans les confondre : un repère pour organiser une offre à plusieurs services." },
    collaboration:
      "Les échanges se calent sur le créneau commun, convenu ensemble ; le reste avance par e-mail, sans engagement d'horaire.",
    coverage: {
      title: "Du nord au sud de l'île",
      text: "Saint-Denis, Saint-Paul, Saint-Pierre, Le Tampon ou Saint-André : l'accompagnement à distance ne dépend pas de la commune.",
      cities: ["Saint-Denis", "Saint-Paul", "Saint-Pierre", "Le Tampon", "Saint-André"],
    },
    faq: [
      { title: "Qui met le catalogue à jour ensuite ?", text: "À décider au cadrage : saisie par vos soins ou modifications à demander. Les deux se conçoivent différemment." },
      { title: "Le décalage ralentit-il le projet ?", text: "Pas nécessairement : le créneau commun est confortable et les retours écrits peuvent s'enchaîner." },
    ],
  },
  {
    slug: "mayotte",
    name: "Mayotte",
    area: "outre-mer",
    locative: "à Mayotte",
    readiness: "pret-a-valider",
    angle: "Présenter une activité et organiser ses informations, par étapes.",
    title: "Présenter et organiser son activité à Mayotte | Cantrelle Studio",
    h1: "Présenter votre activité à Mayotte, puis l'organiser pas à pas",
    description:
      "Activités à Mayotte : une présentation claire en ligne, des demandes de contact reçues au même endroit et vos informations organisées par étapes.",
    intro:
      "Il n'est pas nécessaire de tout informatiser d'un coup. Une page claire qui dit qui vous êtes et comment vous joindre, puis, si le besoin se confirme, un endroit unique pour vos informations.",
    uses: [
      { title: "Une page qui vous présente", text: "Activité, zone, contact et quelques photos à vous : un premier support à partager par message." },
      { title: "Sortir les informations des conversations", text: "Clients, demandes et suivis réunis dans un outil simple quand ils ne tiennent plus dans le téléphone d'une seule personne." },
      { title: "Une première version volontairement petite", text: "Construire la partie la plus utile, l'essayer, puis décider de la suite sur des faits." },
    ],
    guide: {
      title: "Commencer sans se disperser",
      points: [
        { title: "Un seul objectif d'abord", text: "Être trouvé, recevoir des demandes ou suivre des dossiers : choisissez le premier." },
        { title: "Qui utilisera l'outil", text: "Appareil, langue de travail et habitudes des personnes concernées guident la simplicité attendue." },
        { title: "1 à 2 heures d'avance sur Paris", text: "Mayotte a 2 heures d'avance en hiver et 1 en été : les journées se recoupent presque entièrement pour les échanges." },
      ],
    },
    proof: { id: "agencyos", why: "Un exemple d'informations clients, projets et finance rassemblées ; un premier outil n'en reprendrait qu'une partie." },
    collaboration:
      "Les horaires se recoupant largement, un échange téléphonique se cale facilement selon les disponibilités ; les validations peuvent aussi se faire par écrit.",
    coverage: {
      title: "En Grande-Terre comme en Petite-Terre",
      text: "Mamoudzou, Koungou, Dzaoudzi ou Pamandzi : où que vous soyez, le projet se mène à distance depuis Amiens.",
      cities: ["Mamoudzou", "Koungou", "Dzaoudzi", "Pamandzi", "Dembeni"],
    },
    faq: [
      { title: "Je n'ai pas encore de contenu, que faut-il préparer ?", text: "Une description de votre activité en quelques lignes, vos coordonnées et quelques photos dont vous êtes l'auteur." },
      { title: "Peut-on prévoir plusieurs langues ?", text: "La structure peut le permettre. Les textes doivent être rédigés ou relus par une personne qui maîtrise la langue." },
    ],
  },
];
