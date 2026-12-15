# Vocabulaire S7

Application de révision anglais–français en Vue 3, Vite et Tailwind CSS. Les cartes sont générées à partir de [vocab.csv](vocab.csv).

## Démarrage

Avec Node.js 24 et npm, lance ces commandes depuis le dossier du projet.

```sh
npm ci
npm run dev
```

## Révision

- **Cartes** · Clique sur la carte ou appuie sur **Espace** pour la retourner. Les flèches permettent de naviguer et **F** ajoute ou retire un favori.
- **Écriture** · Utilise le bouton avec les deux drapeaux pour choisir le sens de traduction. Appuie sur **Entrée** pour vérifier ta réponse, puis une seconde fois pour continuer.
- **Liste des mots** · Recherche une expression en anglais ou en français et sélectionne-la pour ouvrir sa carte. Le compteur étoilé donne accès aux favoris.

## Progression en mode Écriture

Le mode **Cartes** permet de parcourir librement la liste. Retourner une carte ne change aucun résultat.

En mode **Écriture**, la barre au-dessus de la question ouvre ton bilan. L’application retient la dernière réponse de chaque mot séparément pour le français et l’anglais. Elle privilégie les mots nouveaux et les erreurs.

- **Nouveau** indique un mot que tu n’as pas encore testé dans ce sens.
- **À revoir** indique une erreur ou une réponse « Je ne sais pas ». Le mot revient après quelques autres questions. Tu peux aussi le retrouver dans la liste avec le filtre **À revoir**.
- **Rappel** indique un mot déjà réussi. En général, une question sur cinq sert de rappel. Une erreur remet le mot parmi les mots à revoir. Quand tout est connu, les rappels continuent à tour de rôle.

Si ta réponse est refusée alors qu’elle est valable, par exemple un synonyme, clique sur **Ma réponse était juste**. Le mot compte comme réussi et cette réponse sera acceptée les fois suivantes, pour ce mot et dans ce sens. **Ne plus accepter cette réponse** annule ce choix, tout de suite ou quand tu la donnes à nouveau.

Le navigateur enregistre automatiquement les résultats et l’historique récent des exercices dans `localStorage` sous la clé `vocab-s7`, avec le mode, le sens de traduction, la position, les favoris, les réponses acceptées et l’ordre mélangé. Après une correction, recharger la page ouvre la question suivante. La sauvegarde reste propre au navigateur et à l’adresse du site.

**Recommencer** relance la série sans effacer les résultats. Pour les effacer, ouvre le bilan et confirme **Réinitialiser la progression**. Quand tu révises tes favoris, le bilan et la réinitialisation concernent uniquement ces mots. La réinitialisation conserve les réponses que tu as acceptées.

## Modifier les mots

Le fichier CSV est en UTF-8. Conserve l’en-tête et une paire par ligne, avec un point-virgule entre les deux langues. Un seul des choix séparés par `/` suffit.

```csv
Anglais;Français
creative;créatif / créative
organised / organized / well-organised;organisé / bien organisé
```

La correction tolère les différences de casse, d’accents, d’espacement et les apostrophes typographiques. Elle affiche toujours la traduction originale. Pour les sigles comme `HR (Human Resources)`, la forme courte et la forme développée sont acceptées.

## GitHub Pages

1. Dans le dépôt GitHub, ouvre **Settings → Pages** et sélectionne **GitHub Actions** comme source. Le [guide de déploiement Vite](https://vite.dev/guide/static-deploy.html#github-pages) décrit ce réglage.
2. Pousse le projet sur la branche `main` ou lance le workflow **GitHub Pages** depuis l’onglet **Actions** sur cette branche.

Le [workflow](.github/workflows/pages.yml) exécute `npm ci`, `npm test` et `npm run build`. Les pull requests vers `main` sont testées sans publication. Sur `main`, le dossier `dist/` est publié avec des chemins relatifs pour fonctionner sous le nom du dépôt.

Pour contrôler le résultat en local, lance `npm run build` puis `npm run preview`.

