# ADR-027 : Refonte visuelle — détail à côté de la liste, barre d'envoi collée en bas

## Statut
Accepté — 2026-12-17. Décidé par l'auteur après comparaison de trois maquettes puis d'une quatrième (la mise en page de la troisième avec le ton de la deuxième) ; livré en plusieurs livraisons, la deuxième décrite ici. Les jetons et le ton sont dans l'ADR-009 (révision du même jour).

## Contexte
Dans la v1 (ADR-026), la liste des erreurs, le détail de l'erreur choisie et le panneau « Envoi à l'IA » sont empilés : choisir une erreur dans le détail oblige à descendre, sous la liste, jusqu'au bouton d'envoi, et la page est longue. L'auteur a demandé une refonte complète de l'interface.

## Décision
- **Le détail est à côté de la liste** à partir de 1100 px de large (tablette en paysage). La liste et le détail ont la même hauteur (75 % de la fenêtre, 46 rem au plus) : le détail défile à l'intérieur au lieu d'allonger la page. En dessous de 1100 px, la disposition de la v1 est conservée (le détail sous la liste). La page est plus large (78 rem) pour que la liste garde l'horodatage tel qu'il est écrit dans le journal.
- **Le détail est toujours présent**, vide (avec sa consigne) tant qu'aucune erreur n'est sélectionnée : pas de bouton « Fermer », pas de gestion du focus à l'ouverture, comportement et tests de la v1 conservés.
- **Une barre d'envoi collée en bas de la fenêtre** (`position: sticky`) tant que les résultats sont à l'écran : nombre d'erreurs choisies, ce que fera le clic (fournisseur, modèle, « rien n'est envoyé avant »), bouton « Envoyer à l'IA », « Annuler », progression, « Analyse terminée : N sur M » et la raison d'un échec de l'analyse. Le panneau « Envoi à l'IA » garde le reste : erreurs choisies, texte exact, masquages, réglages du fournisseur.
- **`SendPanel` rend deux éléments frères** (le panneau et la barre), dont le parent est le conteneur des résultats. Un élément collant ne colle qu'à l'intérieur de son parent : placée dans le panneau, la barre n'aurait paru qu'une fois le panneau lui-même à l'écran. La barre est une région nommée « Barre d'envoi », distincte du panneau.
- **La page garde de la place sous ce qui défile** (`scroll-padding-bottom` sur `html`) : sans cela, l'élément qui reçoit le focus pourrait rester caché derrière la barre (WCAG 2.2, critère 2.4.11, niveau AA).

## Alternatives écartées
- **Détail fermé tant qu'aucune erreur n'est choisie** (liste pleine largeur au départ) : demande un bouton de fermeture, la touche Échap et le retour du focus, donc de nouveaux comportements à tester pour un gain d'espace.
- **Contenu de l'envoi replié dans la barre** : un élément collant dans une grille ne colle pas (son bloc d'appartenance est la ligne de la grille), et replier les réglages du fournisseur cache l'étape dont dépend le premier envoi. Séparer la barre du panneau règle les deux.
- **Onglets dans le détail** : ils ajoutent un motif ARIA à écrire et à tester ; les sections empilées de la v1 sont gardées.
- **Cases à cocher sur les lignes de la liste** : la liste est un `listbox` virtualisé dont les lignes sont des `option` ; une case dans une `option` n'est pas valide en ARIA, il faudrait passer au motif `grid` (livraison 4 du plan, optionnelle, non faite).

## Conséquences
- Les tests qui cherchaient le bouton, les consignes et la progression dans le panneau les cherchent dans la barre (`tests/ErrorBrowser*.test.tsx`, `tests/LogWorkspaceProvider.test.tsx`). `tests/layout.test.ts` garde les règles de mise en page qui ne se voient pas en jsdom (barre collée, place sous ce qui défile, seuil des deux colonnes) ; `tests/ErrorBrowserSend.test.tsx` garde que la barre est le frère du panneau.
- Le texte des consignes de l'ADR-026 a changé (voir sa révision).
- **Correctif après usage réel** : un échec de l'appel au modèle (clé refusée, modèle inconnu…) n'apparaissait que dans le détail et dans le panneau, hors de vue depuis le bouton devenu collé en bas : le clic ne semblait rien faire. La barre dit désormais pourquoi (`tests/ErrorBrowserAnalysis.test.tsx`, preuve par mutation). Le test de bout en bout ne le voyait pas, car il lit le DOM et non l'écran.
- La barre couvre le bas du détail tant que la page n'est pas défilée jusqu'à la fin : c'est le prix d'un bouton toujours à portée.

## Vérification
- Rendu contrôlé sous la CSP de production : thèmes clair et sombre à 1280 px (deux colonnes, barre collée), thème clair à 1024 px (détail sous la liste, barre collée).
- Preuve par mutation des tests de mise en page : retirer le `position: sticky`, le `scroll-padding-bottom`, ou placer la barre dans le panneau fait échouer 3 tests.

## Livraison 3 — sources en tuiles (2026-12-17)
Les quatre façons de donner un journal (fichier, dossier, adresse, texte collé) sont quatre tuiles en grille deux par deux, chacune avec son icône décorative, son titre (`h2`) et ce dont la source a besoin ; la tuile « fichier », la voie habituelle, a le contour d'accent. Les séparateurs « ou » disparaissent. **Le formulaire d'adresse reste dans sa tuile.** Le texte collé est la seule exception, à la demande de l'auteur après usage : sa tuile n'a qu'un bouton « Coller du texte », et le champ n'apparaît, sous les quatre tuiles et sur leur largeur, que lorsqu'on clique (le focus y va, ce qui a été collé est gardé si on referme). Sous 960 px (60 rem), les tuiles s'empilent. Textes et infobulles inchangés ; `tests/SourcePicker.test.tsx` garde les quatre titres, le contenu de chaque tuile, la tuile mise en avant et les icônes décoratives (prouvé par mutation : 3 échecs).

## Livraison 4 — préparation en onglets et masquage en cartes (2026-12-17)
Demandée par l'auteur après usage, d'après la variante D de la maquette. Elle revient sur deux choix du plan (« pas d'onglets », « pas de panneau qui se déplie ») : l'auteur les a vus à l'écran et préfère la maquette.

- **Les quatre réglages sont dans des onglets** (Format, Ignorer, Période, Masquer) : un seul est à l'écran, les autres restent dans la page, masqués par l'attribut `hidden`, donc ce qui y a été saisi ou coché est gardé. Les onglets suivent le motif ARIA des onglets (`tablist`, `tab`, `tabpanel`, flèches, Début et Fin, un seul onglet dans l'ordre de tabulation). Les onglets Ignorer et Masquer portent le nombre de réglages qu'ils contiennent. Sans format, il n'y a pas d'onglets : seul le choix du format est offert, comme avant.
- **Les flèches de repliage des quatre réglages disparaissent** (`FoldablePanel` est remplacé par `ToolPanel` pour eux) : les onglets font déjà la place. L'aperçu garde sa flèche.
- **Le masquage est une grille de six cartes à interrupteur**, trois par deux. Toute la carte est le bouton ; la case reste dans la page pour le clavier et le lecteur d'écran, et la carte montre le focus. La description de la règle n'est plus affichée en toutes lettres : elle est l'**infobulle** de la carte, au survol et au focus clavier, et la description accessible de la case (`Tip`, fermable par Échap).
- **« Afficher le texte d'origine » passe dans l'aperçu**, là où il agit, et « Choisir un autre journal » à côté du nom du journal.
- **« Analyser ce journal » est dans une barre collée en bas de la fenêtre**, avec le nombre d'entrées prêtes, comme la barre d'envoi. Elle disparaît une fois le journal analysé, pour ne pas en avoir deux à l'écran. Elle dit aussi pourquoi le bouton est refusé quand la période est invalide : la raison est dans l'onglet Période, et l'onglet affiché peut être un autre (même leçon que pour l'échec de l'analyse, livraison 2).
- **Le champ de collage n'est affiché qu'au clic sur « Coller du texte »** (voir la livraison 3).
- Au retour d'une analyse, l'écran de préparation est remonté : l'onglet affiché redevient Format, comme l'état des flèches avant.
- Non fait ici, fait à la livraison 5 : les quatre tuiles de sources sur une seule ligne.
- Tests : `tests/PreparationTabs.test.tsx`, cartes et infobulles dans `tests/LogWorkspaceMasking.test.tsx`, barre d'analyse dans `tests/LogWorkspacePreparation.test.tsx`, barre collée dans `tests/layout.test.ts`.

## Livraison 5 — accueil à quatre tuiles sur une ligne, en-tête de préparation (2026-12-17)
Demandée par l'auteur sur deux paires d'images « actuel → cible » (la cible vient de la variante D), après validation d'une maquette HTML qui montrait chaque écran et trois hypothèses.

- **Barre du haut** : logo, étapes, identité. Les étapes y sont centrées sur toutes les pages ; elles ne sont plus en ligne sous le titre. Libellés raccourcis (« Choisir », « Préparer (facultatif) », « Analyser », « Envoyer à l'IA »). La mention « pas encore disponible » de la dernière étape n'est plus écrite à l'écran (le disque en tirets le dit) ; elle reste lue par les lecteurs d'écran. Pour que les étapes puissent y être, `LogWorkspace` rend lui-même la barre du haut et reçoit l'identité en propriété (`App` n'a plus d'en-tête).
- **Accueil** : titre et sous-titre centrés, plus de cadre « Aucune source de logs chargée » (c'était aussi la cible du focus au retour au choix : c'est maintenant le titre). Quatre tuiles sur une ligne, chacune une phrase et un seul bouton, alignés en bas ; une ligne de confidentialité en dessous. Le titre n'est montré que pendant le choix ; ensuite, le nom du journal est le `h1` de la page.
- **Ce qui demande de la place s'ouvre sous les tuiles, au clic, sur leur largeur** (hypothèse 1, validée) : le champ de collage (livraison 3), le formulaire d'adresse (« Saisir l'adresse ») et la liste des fichiers d'un dossier. Un seul bloc ouvert à la fois (adresse ou texte). Le formulaire d'adresse reste monté quand il est fermé (un téléchargement en cours continue, ce qui a été saisi reste) et porte l'attribut `hidden` ; la liste d'un dossier est dessinée par `FolderSource` dans un emplacement fourni par `SourcePicker` (portail React), pour que la logique du dossier reste en un seul endroit. Sous 960 px les tuiles passent à deux colonnes, sous 640 px à une.
- **En-tête de préparation** (hypothèse 2, validée) : le nom du journal en grand titre, puis « Lu sur cet ordinateur », le format (« Format reconnu » ou « Format choisi », qui quitte l'onglet Format) et, poussé à droite, « Choisir un autre journal » ; les quatre chiffres sont quatre cartes sur la largeur.
- **L'aperçu est toujours ouvert** (hypothèse 3, validée) : plus de flèche. Il garde sa zone qui défile. Son titre est suivi de « après vos réglages » (ou « texte d'origine »), le bouton devient « Voir le texte d'origine » ; les lignes sont étiquetées « erreur » et « écartée », les autres ne portent plus d'étiquette de niveau (le niveau est dans le texte de la ligne), comme sur la cible. `FoldablePanel` reste utilisé ailleurs.
- Retiré : le curseur clignotant et son animation (`.empty`, `.cursor`).
- Tests : tuiles, blocs ouverts à la demande et focus dans `tests/SourcePicker.test.tsx` ; liste du dossier dans un emplacement dans `tests/FolderSource.test.tsx` ; étapes dans la barre, titre, en-tête, étiquettes dans `tests/LogWorkspacePreparation.test.tsx` ; aperçu dans `tests/LogWorkspaceMasking.test.tsx` ; mise en page (quatre colonnes, bloc fermé vraiment caché, barre du haut) dans `tests/layout.test.ts`. Preuve par mutation : panneau d'adresse toujours visible (2 échecs), liste du dossier dans la tuile (2), étiquette d'erreur (1), titre d'accueil gardé après le choix (1), `hidden` sans `display: none` (1).
