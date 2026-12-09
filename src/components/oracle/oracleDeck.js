/**
 * Oracle Terre & Ciel — jeu original de 32 cartes.
 * 16 cartes du Ciel (l'esprit, le mouvement, l'imprévu)
 * 16 cartes de la Terre (le concret, la durée, le cœur des choses)
 *
 * polarity : 2 très favorable · 1 favorable · 0 neutre · -1 délicate · -2 éprouvante
 * Chaque carte porte : une image (ce que « voit » la voyante), un sens par domaine,
 * une ombre (lecture quand la carte tombe en position d'obstacle) et un conseil.
 */

export const REALMS = {
  ciel: { label: 'Ciel', element: 'l’Air et la Lumière' },
  terre: { label: 'Terre', element: 'la Matière et la Durée' },
}

export const ORACLE_DECK = [
  // ─────────────────────────── LE CIEL ───────────────────────────
  {
    n: 1,
    id: 'aube',
    name: 'L’Aube',
    realm: 'ciel',
    polarity: 1,
    keywords: ['renouveau', 'premier pas', 'espoir'],
    image: 'une lueur rose qui perce l’horizon, encore timide mais déjà certaine',
    general:
      'Un cycle neuf commence. Ce qui paraissait figé se remet doucement en mouvement, et vous sentez revenir l’envie.',
    amour:
      'Une relation entre dans une phase de renouveau : un regard change, une conversation rouvre une porte. Pour un cœur libre, une rencontre discrète au départ, mais lumineuse.',
    travail:
      'Un projet démarre ou redémarre. Les premiers résultats seront modestes, mais la direction est la bonne.',
    argent:
      'Une amélioration lente mais réelle se dessine. Le plus dur est derrière vous ; reste à poser des bases saines.',
    ombre:
      'Vous attendez un signe parfait pour commencer, et ce perfectionnisme retarde l’aube elle-même.',
    conseil: 'Faites le premier pas, même petit : l’aube ne demande pas la permission de se lever.',
  },
  {
    n: 2,
    id: 'soleil',
    name: 'Le Soleil d’Or',
    realm: 'ciel',
    polarity: 2,
    keywords: ['réussite', 'joie', 'rayonnement'],
    image: 'un soleil plein, couronné de rayons d’or, qui réchauffe tout ce qu’il touche',
    general:
      'C’est l’une des plus belles cartes du jeu : clarté, succès, vitalité. Ce que vous entreprenez est vu et reconnu.',
    amour:
      'Amour partagé, complicité, chaleur. Une relation au grand jour, assumée, dont on peut être fier. Un engagement est possible.',
    travail:
      'Reconnaissance, réussite visible, mise en lumière. On remarque enfin vos qualités ; une promotion ou un succès public est favorisé.',
    argent:
      'Période faste : rentrées d’argent, bonne nouvelle financière, projet rentable.',
    ombre:
      'Trop de lumière éblouit : l’orgueil ou le besoin de briller vous fait négliger ceux qui vous entourent.',
    conseil: 'Montrez-vous. Ce n’est pas le moment de rester dans l’ombre ou de minimiser vos talents.',
  },
  {
    n: 3,
    id: 'lune',
    name: 'La Lune Voilée',
    realm: 'ciel',
    polarity: -1,
    keywords: ['intuition', 'illusion', 'non-dit'],
    image: 'un croissant derrière un voile de brume, qui éclaire à moitié le chemin',
    general:
      'Tout n’est pas encore visible. Votre intuition est forte, mais vos peurs aussi : il faut apprendre à distinguer l’une des autres.',
    amour:
      'Des émotions intenses mais floues. Un non-dit, une jalousie ou une attente idéalisée brouille la relation. Quelqu’un ne dit pas tout.',
    travail:
      'Climat incertain, informations incomplètes. Ne signez rien les yeux fermés et vérifiez ce qu’on vous promet.',
    argent:
      'Méfiance avec les promesses trop belles. Une dépense ou un placement mérite d’être examiné à la lumière du jour.',
    ombre:
      'Vous vous racontez une histoire. L’imagination comble les vides et crée des peurs qui n’ont pas lieu d’être.',
    conseil: 'Écoutez votre intuition, mais vérifiez les faits avant d’agir.',
  },
  {
    n: 4,
    id: 'etoile',
    name: 'L’Étoile Guide',
    realm: 'ciel',
    polarity: 2,
    keywords: ['protection', 'chance', 'foi'],
    image: 'une étoile plus brillante que les autres, fixe au-dessus de votre route',
    general:
      'Vous êtes guidé et protégé. Une chance réelle accompagne la situation, à condition de garder le cap.',
    amour:
      'Un lien sincère, presque prédestiné. Espoir fondé pour un couple ; pour un célibataire, une rencontre qui ressemble à une évidence.',
    travail:
      'Inspiration et bonne étoile : une opportunité arrive par chance ou par recommandation. Vos idées ont de l’avenir.',
    argent:
      'Une aide ou un coup de chance améliore la situation. Les démarches engagées aboutissent favorablement.',
    ombre:
      'Vous comptez trop sur la chance et pas assez sur vous-même ; l’espoir devient attente passive.',
    conseil: 'Gardez la foi et votre cap : la direction que vous sentez juste l’est vraiment.',
  },
  {
    n: 5,
    id: 'vent',
    name: 'Le Vent du Large',
    realm: 'ciel',
    polarity: 1,
    keywords: ['changement', 'voyage', 'liberté'],
    image: 'des voiles gonflées par un vent franc qui pousse vers le large',
    general:
      'Le mouvement s’accélère. Un changement de décor, un déplacement ou une décision rapide fait bouger les lignes.',
    amour:
      'Besoin d’air et de nouveauté dans la relation. Une rencontre en voyage ou loin de chez vous est possible. Évitez les liens qui étouffent.',
    travail:
      'Mobilité, mutation, nouveaux horizons. Une proposition venue d’ailleurs ou un changement de poste se profile.',
    argent:
      'L’argent circule : il entre et sort vite. Bonne période pour bouger, moins pour immobiliser.',
    ombre:
      'La fuite en avant : vous changez de cap pour ne pas affronter ce qui vous dérange vraiment.',
    conseil: 'Laissez le vent vous porter, mais tenez fermement le gouvernail.',
  },
  {
    n: 6,
    id: 'orage',
    name: 'L’Orage',
    realm: 'ciel',
    polarity: -2,
    keywords: ['conflit', 'rupture', 'choc'],
    image: 'un ciel noir zébré d’éclairs, juste avant que la pluie ne lave tout',
    general:
      'Une tension accumulée éclate. Le choc est réel, mais l’orage nettoie l’air : après lui, on respire mieux.',
    amour:
      'Dispute, crise ou remise en question brutale. Des paroles fortes sont échangées. Ce qui survit à cet orage en sortira plus vrai.',
    travail:
      'Conflit avec la hiérarchie ou un collègue, changement imposé. Restez factuel et ne prenez pas de décision sous la colère.',
    argent:
      'Dépense imprévue ou mauvaise surprise. Prudence absolue avant tout engagement.',
    ombre:
      'La colère retenue trop longtemps : vous accumulez au lieu de dire, et l’explosion menace.',
    conseil: 'Mettez-vous à l’abri, laissez passer la tempête, puis parlez à tête reposée.',
  },
  {
    n: 7,
    id: 'arc',
    name: 'L’Arc-en-Ciel',
    realm: 'ciel',
    polarity: 2,
    keywords: ['réconciliation', 'promesse', 'apaisement'],
    image: 'un arc de sept couleurs qui relie deux rives après la pluie',
    general:
      'Après l’épreuve, l’apaisement. Une situation tendue se dénoue et laisse place à une promesse sincère.',
    amour:
      'Réconciliation, retour, pardon. Un lien que vous pensiez abîmé se répare. Belle carte pour une seconde chance.',
    travail:
      'Un malentendu se dissipe ; une collaboration repart sur de bonnes bases. Le climat s’éclaircit nettement.',
    argent:
      'Un litige se règle, un remboursement ou une aide arrive. Fin d’une période de restriction.',
    ombre:
      'Vous voulez la paix à tout prix, quitte à pardonner trop vite ce qui mérite d’être dit.',
    conseil: 'Tendez la main la première : l’arc-en-ciel n’apparaît que si quelqu’un ose regarder le ciel.',
  },
  {
    n: 8,
    id: 'comete',
    name: 'La Comète',
    realm: 'ciel',
    polarity: 1,
    keywords: ['imprévu', 'coup de foudre', 'accélération'],
    image: 'une traînée de feu qui traverse la nuit sans prévenir',
    general:
      'L’inattendu s’invite. Un événement soudain bouscule vos plans — le plus souvent pour le meilleur.',
    amour:
      'Coup de foudre, passion soudaine, rencontre fulgurante. Intense, mais il faudra vérifier que la flamme dure.',
    travail:
      'Opportunité éclair à saisir vite. Une idée, un contact ou une proposition arrive de nulle part.',
    argent:
      'Gain inattendu ou dépense impulsive : la comète va dans les deux sens. Gardez la tête froide.',
    ombre:
      'L’impatience : vous voulez tout, tout de suite, et vous brûlez des étapes nécessaires.',
    conseil: 'Saisissez l’occasion quand elle passe, elle ne repassera pas de sitôt.',
  },
  {
    n: 9,
    id: 'oiseau',
    name: 'L’Oiseau Messager',
    realm: 'ciel',
    polarity: 1,
    keywords: ['nouvelle', 'message', 'communication'],
    image: 'un oiseau aux ailes d’or qui porte un pli scellé dans son bec',
    general:
      'Une nouvelle arrive. Un message, un appel ou une réponse attendue débloque la situation.',
    amour:
      'Un message, un signe, un retour de contact. La communication est la clé : ce qui se dit maintenant compte.',
    travail:
      'Réponse à une candidature, un mail important, un contrat. Les échanges sont favorisés ; relancez si besoin.',
    argent:
      'Un courrier ou une information financière tombe à point. Une démarche administrative avance.',
    ombre:
      'Les malentendus : un message mal interprété, ou une parole que vous attendez de l’autre au lieu de la dire vous-même.',
    conseil: 'Écrivez ce message que vous repoussez : il est attendu.',
  },
  {
    n: 10,
    id: 'nuage',
    name: 'Le Nuage Gris',
    realm: 'ciel',
    polarity: -1,
    keywords: ['doute', 'mélancolie', 'attente'],
    image: 'un nuage lourd qui voile le soleil sans pour autant l’éteindre',
    general:
      'Une période de doute ou de fatigue morale. Rien de grave, mais un manque de clarté qui pèse sur l’humeur.',
    amour:
      'Froideur passagère, distance, routine. On s’éloigne sans conflit, par lassitude. Il faut raviver la flamme.',
    travail:
      'Démotivation, projet qui stagne, manque de reconnaissance. La situation n’est pas bloquée, seulement ralentie.',
    argent:
      'Finances ternes, sans catastrophe. Attendez une meilleure fenêtre pour les grandes décisions.',
    ombre:
      'Le pessimisme : vous voyez la pluie partout et vous ne remarquez plus les éclaircies.',
    conseil: 'Patientez sans vous replier : les nuages passent toujours plus vite qu’on ne le croit.',
  },
  {
    n: 11,
    id: 'constellation',
    name: 'La Constellation',
    realm: 'ciel',
    polarity: 1,
    keywords: ['entourage', 'soutien', 'alliances'],
    image: 'des étoiles reliées entre elles par des fils de lumière, formant une figure',
    general:
      'Vous n’êtes pas seul. Les autres jouent un rôle décisif : amis, famille ou réseau vous soutiennent.',
    amour:
      'L’entourage influence la relation, en bien le plus souvent. Une rencontre par des amis est favorisée.',
    travail:
      'Travail d’équipe, réseau, recommandations. Une alliance ou un partenariat fait avancer les choses.',
    argent:
      'Aide d’un proche, bon conseil, projet collectif. Unir vos forces est plus rentable que d’agir seul.',
    ombre:
      'Vous écoutez trop les avis des autres et vous ne savez plus ce que vous, vous voulez.',
    conseil: 'Demandez de l’aide : quelqu’un autour de vous n’attend que ça.',
  },
  {
    n: 12,
    id: 'eclipse',
    name: 'L’Éclipse',
    realm: 'ciel',
    polarity: -2,
    keywords: ['blocage', 'secret', 'retard'],
    image: 'un soleil noir cerclé de feu, le temps suspendu au milieu du jour',
    general:
      'Quelque chose est caché ou bloqué. Un retard, un secret ou une influence extérieure empêche la situation d’avancer pour l’instant.',
    amour:
      'Une part de l’histoire reste dans l’ombre : un tiers, un secret, un engagement ailleurs. La relation ne peut s’épanouir tant que la lumière n’est pas faite.',
    travail:
      'Dossier bloqué, décision reportée, jeu de coulisses. Protégez vos idées et vos documents.',
    argent:
      'Retard de paiement ou somme qui se fait attendre. Ne comptez pas sur cet argent avant de l’avoir.',
    ombre:
      'Ce que vous refusez de voir vous gouverne : une vérité que vous connaissez déjà, au fond.',
    conseil: 'Ne forcez rien : une éclipse ne dure jamais. Attendez que la lumière revienne pour trancher.',
  },
  {
    n: 13,
    id: 'pluie',
    name: 'La Pluie Fine',
    realm: 'ciel',
    polarity: 0,
    keywords: ['libération', 'émotions', 'purification'],
    image: 'une pluie douce qui lave les pierres et fait briller les feuilles',
    general:
      'Des émotions remontent et ont besoin de s’exprimer. Ces larmes ne sont pas un échec : elles nettoient.',
    amour:
      'Moment de sensibilité, de vérité émotionnelle. Pleurer ensemble, se dire les choses : la relation peut en sortir plus tendre.',
    travail:
      'Fin d’une période de pression, besoin de lâcher prise. Un nettoyage s’impose : tâches, contacts, priorités.',
    argent:
      'Petites fuites d’argent à surveiller. Faites le tri dans vos abonnements et dépenses.',
    ombre:
      'Vous retenez vos émotions et elles débordent ailleurs, en fatigue ou en irritabilité.',
    conseil: 'Laissez couler ce qui doit couler : après la pluie, la terre est plus fertile.',
  },
  {
    n: 14,
    id: 'zenith',
    name: 'Le Zénith',
    realm: 'ciel',
    polarity: 2,
    keywords: ['accomplissement', 'sommet', 'victoire'],
    image: 'le soleil au point le plus haut du ciel, sans aucune ombre au sol',
    general:
      'Le point culminant : un objectif est atteint, une victoire est acquise. Vous récoltez la reconnaissance de vos efforts.',
    amour:
      'Plénitude amoureuse, engagement, projet de vie. Une relation arrive à maturité et se concrétise.',
    travail:
      'Succès majeur, objectif atteint, réussite d’examen ou de concours. C’est le moment de viser haut.',
    argent:
      'Sommet financier : gain important, contrat signé, réussite d’un investissement.',
    ombre:
      'Une fois au sommet, la peur de redescendre vous paralyse ; vous n’osez plus rien changer.',
    conseil: 'Visez le plus haut : votre énergie actuelle le permet.',
  },
  {
    n: 15,
    id: 'crepuscule',
    name: 'Le Crépuscule',
    realm: 'ciel',
    polarity: -1,
    keywords: ['fin de cycle', 'lâcher-prise', 'transition'],
    image: 'un ciel pourpre où le jour se retire lentement derrière les collines',
    general:
      'Une page se tourne. Quelque chose touche à sa fin, naturellement, pour laisser place à autre chose.',
    amour:
      'Fin d’une histoire ou d’une manière de s’aimer. Si le lien doit continuer, il devra se réinventer.',
    travail:
      'Fin de contrat, de mission ou d’un état d’esprit. Préparez la suite plutôt que de retenir ce qui part.',
    argent:
      'Une source de revenus se tarit ou se transforme. Anticipez pour éviter d’être surpris.',
    ombre:
      'Vous vous accrochez à ce qui est déjà terminé, et cela vous empêche de voir ce qui commence.',
    conseil: 'Acceptez la fin avec gratitude : la nuit précède toujours une autre aube.',
  },
  {
    n: 16,
    id: 'voielactee',
    name: 'La Voie Lactée',
    realm: 'ciel',
    polarity: 1,
    keywords: ['destin', 'sens', 'élévation'],
    image: 'un fleuve d’étoiles qui traverse toute la voûte céleste',
    general:
      'La situation dépasse le simple hasard : elle a un sens dans votre chemin de vie. Ce qui arrive vous fait grandir.',
    amour:
      'Un lien karmique, profond, qui vous transforme. Rencontre d’âme ou relation qui donne du sens.',
    travail:
      'Appel vers une activité plus alignée avec vos valeurs. Une vocation se précise.',
    argent:
      'L’argent n’est pas le vrai sujet : ce que vous cherchez est une sécurité intérieure. Les choses matérielles suivront.',
    ombre:
      'Vous attendez un destin tout tracé et oubliez que le chemin se fait aussi en marchant.',
    conseil: 'Prenez de la hauteur : demandez-vous ce que cette situation veut vous apprendre.',
  },

  // ─────────────────────────── LA TERRE ───────────────────────────
  {
    n: 17,
    id: 'graine',
    name: 'La Graine',
    realm: 'terre',
    polarity: 1,
    keywords: ['potentiel', 'projet', 'patience'],
    image: 'une graine dorée qui s’ouvre dans la terre sombre et lance sa première pousse',
    general:
      'Tout est en germe. Le potentiel est là, intact ; il demande du temps et des soins pour devenir réalité.',
    amour:
      'Un sentiment naissant, encore fragile. Il faut l’arroser de gestes et de patience. Possible désir d’enfant ou de projet commun.',
    travail:
      'Un projet en gestation : formation, création, idée d’entreprise. Les fruits viendront, pas tout de suite.',
    argent:
      'Petit investissement prometteur, épargne qui commence. C’est en semant aujourd’hui que vous récolterez.',
    ombre:
      'Vous déterrez la graine chaque jour pour voir si elle pousse : l’impatience empêche la croissance.',
    conseil: 'Plantez maintenant et faites confiance au temps.',
  },
  {
    n: 18,
    id: 'source',
    name: 'La Source',
    realm: 'terre',
    polarity: 2,
    keywords: ['abondance', 'vitalité', 'pureté'],
    image: 'une eau claire qui jaillit d’entre les rochers et ne tarit jamais',
    general:
      'Une énergie neuve vous traverse. Les ressources sont là, et elles se renouvellent : vous avez plus de forces que vous ne le pensez.',
    amour:
      'Amour sincère, généreux, sans calcul. Les sentiments coulent naturellement ; c’est une période fertile pour le couple.',
    travail:
      'Créativité abondante, idées fluides, motivation retrouvée. Vos projets sont nourris et avancent sans forcer.',
    argent:
      'Revenus réguliers, flux qui s’améliore, abondance qui revient. L’argent circule bien.',
    ombre:
      'Vous donnez sans compter et vous vous épuisez ; même une source a besoin d’être protégée.',
    conseil: 'Ressourcez-vous à ce qui vous fait du bien : votre énergie est votre premier capital.',
  },
  {
    n: 19,
    id: 'chene',
    name: 'Le Chêne',
    realm: 'terre',
    polarity: 1,
    keywords: ['stabilité', 'protection', 'force tranquille'],
    image: 'un chêne centenaire aux racines profondes, qui abrite sous ses branches',
    general:
      'Stabilité, solidité, protection. Une situation qui tient, ou une personne fiable sur qui vous pouvez compter.',
    amour:
      'Relation solide et durable, partenaire loyal et protecteur. Pas de passion folle, mais une profonde sécurité.',
    travail:
      'Poste stable, entreprise solide, soutien d’une personne d’expérience. Contrat durable favorisé.',
    argent:
      'Sécurité financière, patrimoine, placements sûrs. Ce que vous construisez maintenant tiendra.',
    ombre:
      'La rigidité : vous restez par peur du changement, même quand l’arbre ne donne plus d’ombre.',
    conseil: 'Appuyez-vous sur ce qui est solide, et devenez vous-même ce point d’ancrage.',
  },
  {
    n: 20,
    id: 'rose',
    name: 'La Rose',
    realm: 'terre',
    polarity: 2,
    keywords: ['amour', 'séduction', 'tendresse'],
    image: 'une rose épanouie, perlée de rosée, dont le parfum emplit l’air',
    general:
      'La carte du cœur par excellence. Douceur, beauté, harmonie : la situation est portée par des sentiments sincères.',
    amour:
      'Amour, séduction, déclaration. Les sentiments sont réciproques et s’épanouissent. Pour un célibataire, une très belle rencontre se prépare.',
    travail:
      'Bonne entente, charme, diplomatie. Vous obtenez beaucoup par la douceur. Favorable aux métiers de la beauté, de l’art et du lien.',
    argent:
      'Cadeau, plaisir, dépense liée au cœur ou à la beauté. Une aide affectueuse améliore les choses.',
    ombre:
      'Les épines : la peur d’être blessé vous fait garder vos distances, ou la séduction devient jeu.',
    conseil: 'Ouvrez votre cœur : la tendresse que vous offrez vous reviendra.',
  },
  {
    n: 21,
    id: 'pont',
    name: 'Le Pont',
    realm: 'terre',
    polarity: 1,
    keywords: ['passage', 'lien', 'négociation'],
    image: 'un pont de pierre qui enjambe une rivière vive et relie deux villages',
    general:
      'Un passage s’ouvre entre deux étapes. Il s’agit de relier, de négocier, de trouver le terrain d’entente.',
    amour:
      'Rapprochement, dialogue, compromis. Deux personnes font chacune un pas vers l’autre. Une distance peut être franchie.',
    travail:
      'Négociation, transition professionnelle, rôle d’intermédiaire. Un accord est possible si chacun cède un peu.',
    argent:
      'Transaction, accord financier, prêt. Les démarches de transition (vente, achat, transfert) sont favorisées.',
    ombre:
      'Vous restez au milieu du pont, ni d’un côté ni de l’autre, et l’indécision vous coûte.',
    conseil: 'Traversez : de l’autre côté, quelqu’un vous attend.',
  },
  {
    n: 22,
    id: 'montagne',
    name: 'La Montagne',
    realm: 'terre',
    polarity: -1,
    keywords: ['obstacle', 'effort', 'ambition'],
    image: 'un sommet enneigé, abrupt, dont le chemin se perd dans les nuages',
    general:
      'Un obstacle réel se dresse. Il n’est pas infranchissable, mais il demandera de l’effort, du temps et de la méthode.',
    amour:
      'Difficultés à surmonter : distance, différence, opposition de l’entourage. L’amour est possible, il demande du courage.',
    travail:
      'Charge lourde, objectif ambitieux, concurrence forte. La réussite viendra de la persévérance, pas de la chance.',
    argent:
      'Effort financier nécessaire, dette à gravir pas à pas. Plan rigoureux recommandé.',
    ombre:
      'Vous voyez la montagne entière au lieu du prochain pas, et l’ampleur vous décourage d’avance.',
    conseil: 'Un pas après l’autre : on ne gravit jamais une montagne d’un seul bond.',
  },
  {
    n: 23,
    id: 'labyrinthe',
    name: 'Le Labyrinthe',
    realm: 'terre',
    polarity: -1,
    keywords: ['confusion', 'détour', 'choix'],
    image: 'des haies hautes et sinueuses, et au centre, une lueur qu’on devine',
    general:
      'Vous tournez en rond. Trop d’options, trop de pensées : la confusion empêche de voir la sortie, pourtant bien réelle.',
    amour:
      'Sentiments ambivalents, hésitation entre deux personnes ou deux voies. On ne sait plus ce qu’on veut.',
    travail:
      'Désorganisation, consignes contradictoires, choix difficile. Simplifiez avant d’avancer.',
    argent:
      'Paperasse, comptes embrouillés, démarches compliquées. Faites appel à quelqu’un de clair.',
    ombre:
      'Vous compliquez ce qui est simple pour éviter de choisir.',
    conseil: 'Posez la main sur un mur et suivez-le : choisissez une règle simple et tenez-la.',
  },
  {
    n: 24,
    id: 'maison',
    name: 'La Maison',
    realm: 'terre',
    polarity: 1,
    keywords: ['foyer', 'famille', 'sécurité'],
    image: 'une maison aux volets ouverts, une lumière chaude à la fenêtre',
    general:
      'Le foyer et la sécurité sont au cœur de la question. Un besoin de se poser, de construire un nid.',
    amour:
      'Vie de couple, emménagement, projet de famille. La relation s’installe dans le concret du quotidien.',
    travail:
      'Travail à domicile, entreprise familiale ou ambiance de travail chaleureuse. Stabilité retrouvée.',
    argent:
      'Immobilier : achat, location, travaux. Une affaire liée au logement est favorisée.',
    ombre:
      'Le confort vous retient : vous préférez la sécurité connue à la vie que vous désirez vraiment.',
    conseil: 'Prenez soin de votre base : tout part de là.',
  },
  {
    n: 25,
    id: 'cle',
    name: 'La Clé',
    realm: 'terre',
    polarity: 2,
    keywords: ['solution', 'ouverture', 'réponse'],
    image: 'une clé d’or ouvragée posée sur une porte entrouverte',
    general:
      'La solution existe et elle est à portée de main. Une porte qui semblait fermée s’ouvre enfin.',
    amour:
      'Déblocage affectif : un aveu, une décision, une compréhension qui change tout. La relation trouve sa clé.',
    travail:
      'Solution trouvée, accord obtenu, embauche. Ce que vous tentez maintenant a toutes les chances de réussir.',
    argent:
      'Déblocage de fonds, prêt accordé, problème financier résolu.',
    ombre:
      'Vous avez la clé en main mais vous n’osez pas tourner la serrure.',
    conseil: 'Osez ouvrir : la réponse est déjà entre vos mains.',
  },
  {
    n: 26,
    id: 'serpent',
    name: 'Le Serpent',
    realm: 'terre',
    polarity: -2,
    keywords: ['méfiance', 'jalousie', 'mue'],
    image: 'un serpent lové dans l’herbe haute, qui abandonne derrière lui sa vieille peau',
    general:
      'Méfiance : une personne ou une situation n’est pas aussi bienveillante qu’elle le paraît. Mais le serpent est aussi la mue : une transformation profonde.',
    amour:
      'Jalousie, rivalité, manipulation possible. Quelqu’un s’immisce ou ne joue pas franc jeu. Protégez votre cœur.',
    travail:
      'Rivalité, rumeurs, coups bas. Ne vous confiez pas trop et gardez des traces écrites.',
    argent:
      'Risque d’escroquerie ou de mauvaise affaire. Lisez les petites lignes et refusez la précipitation.',
    ombre:
      'La rancune vous empoisonne : vous ruminez une blessure ancienne qui vous ronge plus que l’autre.',
    conseil: 'Restez vigilant et changez de peau : laissez derrière vous ce qui vous nuit.',
  },
  {
    n: 27,
    id: 'moisson',
    name: 'La Moisson',
    realm: 'terre',
    polarity: 2,
    keywords: ['récompense', 'gains', 'abondance'],
    image: 'des gerbes de blé doré sous un ciel d’été, prêtes à être engrangées',
    general:
      'Le temps de la récolte est venu. Vos efforts passés portent leurs fruits : vous recevez ce que vous avez semé.',
    amour:
      'Une relation récompense la patience. Stabilité heureuse, engagement, projets concrets à deux.',
    travail:
      'Prime, augmentation, résultat tangible. Le travail accompli est enfin reconnu et rémunéré.',
    argent:
      'Très bonne carte d’argent : gains, rentrées, profit. Une période d’abondance matérielle.',
    ombre:
      'Vous récoltez sans semer à nouveau, et l’abondance d’aujourd’hui prépare la disette de demain.',
    conseil: 'Recevez sans culpabilité, et gardez une part pour les semailles suivantes.',
  },
  {
    n: 28,
    id: 'puits',
    name: 'Le Puits',
    realm: 'terre',
    polarity: 0,
    keywords: ['introspection', 'mémoire', 'profondeur'],
    image: 'un vieux puits de pierre où l’on voit les étoiles se refléter au fond',
    general:
      'La réponse est en vous. C’est le temps de l’introspection : descendre en soi pour comprendre ce qui se joue vraiment.',
    amour:
      'Besoin de solitude ou de profondeur dans le lien. Un secret du passé peut ressurgir et éclairer la relation.',
    travail:
      'Réflexion, recherche, travail de fond. Avant d’agir, analysez — vous trouverez ce qui manquait.',
    argent:
      'Réserves cachées, ressources oubliées. Regardez ce que vous possédez déjà avant de chercher ailleurs.',
    ombre:
      'Vous vous enfermez dans vos pensées et la réflexion devient repli.',
    conseil: 'Prenez un temps de silence : la réponse remonte quand l’eau est calme.',
  },
  {
    n: 29,
    id: 'feu',
    name: 'Le Feu de Camp',
    realm: 'terre',
    polarity: 1,
    keywords: ['passion', 'amitié', 'chaleur'],
    image: 'un feu crépitant autour duquel des silhouettes partagent le pain et les histoires',
    general:
      'Chaleur humaine, enthousiasme, élan collectif. Ce qui vous anime est contagieux et rassemble autour de vous.',
    amour:
      'Passion, désir, complicité vivante. L’attirance est forte ; une amitié peut aussi se transformer en amour.',
    travail:
      'Motivation, esprit d’équipe, projet qui enthousiasme. Une énergie collective vous porte.',
    argent:
      'Dépenses de plaisir et de convivialité. Un projet partagé peut rapporter, mais surveillez le budget.',
    ombre:
      'Le feu de paille : un enthousiasme qui s’emballe puis retombe aussi vite.',
    conseil: 'Entretenez la flamme avec régularité plutôt qu’avec de grands éclats.',
  },
  {
    n: 30,
    id: 'racines',
    name: 'Les Racines',
    realm: 'terre',
    polarity: 0,
    keywords: ['passé', 'héritage', 'famille'],
    image: 'des racines noueuses qui plongent profondément et se mêlent à celles d’autres arbres',
    general:
      'Le passé éclaire le présent. Une histoire familiale, une habitude ancienne ou un héritage joue un rôle dans la situation.',
    amour:
      'Retour d’une personne du passé, ou schéma familial qui se répète dans le couple. Comprendre d’où l’on vient libère.',
    travail:
      'Retour vers un ancien métier, une ancienne entreprise ou un savoir-faire transmis. Vos bases sont votre force.',
    argent:
      'Héritage, affaire familiale, succession. Les questions d’argent touchent aussi à la loyauté familiale.',
    ombre:
      'Vous répétez un scénario hérité sans l’avoir choisi.',
    conseil: 'Honorez vos racines, mais choisissez vous-même la direction de vos branches.',
  },
  {
    n: 31,
    id: 'pierre',
    name: 'La Pierre Brute',
    realm: 'terre',
    polarity: -1,
    keywords: ['épreuve', 'labeur', 'endurance'],
    image: 'un bloc de pierre brute sur lequel un ciseau commence à dessiner une forme',
    general:
      'Le chemin est exigeant. Rien ne viendra sans travail, mais chaque effort façonne quelque chose de durable.',
    amour:
      'Une relation qui demande des efforts concrets, du temps, de la patience. Rien n’est facile, mais rien n’est perdu.',
    travail:
      'Labeur, charge importante, apprentissage difficile. Vos efforts actuels préparent une réussite solide.',
    argent:
      'Période de restriction : budget serré, efforts à fournir. La stabilité viendra de la rigueur.',
    ombre:
      'Vous croyez que tout doit être dur pour avoir de la valeur, et vous refusez la facilité quand elle se présente.',
    conseil: 'Taillez patiemment : la forme est déjà dans la pierre.',
  },
  {
    n: 32,
    id: 'cristal',
    name: 'Le Cristal',
    realm: 'terre',
    polarity: 1,
    keywords: ['vérité', 'clarté', 'lucidité'],
    image: 'un cristal de roche taillé qui décompose la lumière en mille éclats',
    general:
      'La vérité éclate. Les choses deviennent claires, les intentions se révèlent : vous voyez enfin la situation telle qu’elle est.',
    amour:
      'Sincérité, transparence, explication franche. Vous saurez bientôt ce que l’autre ressent vraiment.',
    travail:
      'Lucidité sur votre position, décision éclairée, contrat clair. Un malentendu professionnel est levé.',
    argent:
      'Comptes au clair, bilan lucide. Vous savez enfin où vous en êtes et pouvez décider en conscience.',
    ombre:
      'Une vérité que vous connaissez mais que vous préférez ne pas formuler.',
    conseil: 'Dites les choses telles qu’elles sont, avec douceur mais sans détour.',
  },
]

export const DECK_SIZE = ORACLE_DECK.length

export function getCardByNumber(n) {
  return ORACLE_DECK.find((c) => c.n === n) || null
}
