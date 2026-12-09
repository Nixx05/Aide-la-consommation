# Notes du code — NutriChoix

Tout notre code est dans `mobile/App.tsx` et `mobile/src/` (10 fichiers).
Le reste du dossier `mobile/` est créé par les outils (voir la partie 7).

L'organisation reprend celle du projet web de nos collègues (`ProjetWeb-main`, Java / Spring Boot) :

| Projet web des collègues | Notre projet | Rôle |
| --- | --- | --- |
| `Product.java` | `src/model/Product.ts` | À quoi ressemble un produit |
| `DemoApplication.java` | `src/controller/ProductController.ts` | Appel à l'API + filtres |
| `homePage.html` | `src/screens/HomeScreen.tsx` | Page d'accueil |
| `search.html` | `src/screens/SearchScreen.tsx` | Page de recherche |
| `style.css` | `src/style/theme.ts` | Couleurs |
| routes `"/"` et `"/recherche"` | `App.tsx` | Quelle page afficher |
| — | `src/screens/CompareScreen.tsx` | Comparaison de 2 à 4 produits |
| — | `src/components/` | Morceaux réutilisés : barre de recherche, carte produit, fiche produit, scanner |

---

## 1. `App.tsx` — quelle page afficher

```ts
const [page, setPage] = useState<'home' | 'search'>('home');
```

`page` vaut `'home'` (accueil) ou `'search'` (recherche).
Quand on cherche quelque chose sur l'accueil, `goToSearch(texte)` garde le texte et passe à `'search'`.

`useState` = une variable que React surveille : quand elle change, l'écran se redessine.

---

## 2. `src/model/Product.ts` — le modèle (comme `Product.java`)

La liste des informations d'un produit : nom, marque, image, Nutri-Score, NOVA,
valeurs pour 100 g (sucres, gras, sel…), additifs, allergènes.
`null` veut dire « information inconnue ».

En Java il faut une classe avec getters et setters ; en TypeScript un simple `type` suffit.

---

## 3. `src/controller/ProductController.ts` — l'API et les filtres (comme `DemoApplication.java`)

C'est **le seul fichier qui va sur internet**.

### `searchProducts(query)`
1. **Si on a tapé un code-barres** (que des chiffres), on demande directement ce produit
   à l'API (`/api/v2/product/<code>.json`), car la recherche classique ne trouve pas les codes-barres.
2. Sinon, on construit l'URL de recherche Open Food Facts (la même que nos collègues).
   `fetch(url)` envoie la requête, `response.json()` lit la réponse (JSON).
3. Si ça plante (le serveur d'Open Food Facts est souvent surchargé) ou si on ne trouve rien,
   on réessaie avec leur autre moteur de recherche (`search.openfoodfacts.org`).
4. Une boucle `for` parcourt les produits et crée un `Product` pour chacun,
   comme la boucle `for (JsonNode product : products)` de nos collègues.

Petites transformations dans la boucle :
- Nutri-Score : on garde seulement `a` à `e` (l'API peut répondre `"unknown"`).
- Additifs : `"en:e322"` devient `"E322"`.
- Allergènes : `"en:milk"` devient `"Lait"` grâce à la liste `ALLERGENS`.
- `?? null` veut dire « si la valeur n'existe pas, mettre `null` ».

`async` / `await` : la requête prend du temps, `await` attend la réponse.

### Les filtres (mêmes noms que chez nos collègues)
- `isValidNutriScore(produit, "b")` : on traduit les lettres en nombres
  (`a = 1` … `e = 5`) et on garde le produit si son score est meilleur ou égal.
- `isAllergenFree(produit, ["Lait"])` : renvoie `false` si le produit contient un allergène coché.
- `isColorant("E150D")` : un colorant est un additif entre E100 et E199.
- `isColorantFree(produit, true)` : filtre « sans colorants ». Il réutilise `isColorant`
  sur chaque additif et renvoie `false` dès qu'il trouve un colorant.
- `isUnderSugarMax(produit, 10)` : filtre « sucres maximum ». Garde le produit s'il a 10 g
  de sucres ou moins pour 100 g. Si les sucres sont inconnus, le produit est enlevé
  (on ne peut pas garantir le seuil) : même règle que pour le Nutri-Score.

Chaque filtre renvoie `true` quand il est désactivé : c'est ce qui permet de les cumuler
avec des `&&` dans la page de recherche.

### Le tri : `sortProducts(produits, critère, ordre)`
- Critère : `'none'` (ordre de l'API = pertinence), `'nutriscore'` ou `'sugars'`.
- Ordre : `'asc'` (croissant) ou `'desc'` (décroissant).
- Pour le Nutri-Score, on réutilise la même idée que le filtre : `a = 1` … `e = 5`.
- Les produits dont la valeur est inconnue vont **toujours à la fin**, quel que soit l'ordre.
- `[...products].sort(...)` : on trie une **copie**, pour ne pas abîmer la liste reçue de l'API.

---

## 4. `src/screens/HomeScreen.tsx` — la page d'accueil (comme `homePage.html`)

De haut en bas : le titre, la barre de recherche, des idées de recherche,
3 cartes qui expliquent Nutri-Score / NOVA / additifs, un bouton « Faire une recherche ».

`Card` est une petite fonction en bas du fichier pour ne pas écrire 3 fois la même carte.

---

## 5. `src/screens/SearchScreen.tsx` — la page de recherche (comme `search.html`)

Les variables (`useState`) :

| Variable | Rôle |
| --- | --- |
| `text` | ce qui est tapé dans la barre |
| `products` | les produits reçus de l'API |
| `message` | le texte affiché s'il n'y a pas de produits (« Aucun produit trouvé »…) |
| `loading` | vrai pendant la recherche (rond qui tourne) |
| `selected` | le produit dont la fiche est ouverte |
| `showFilters`, `nutriScore`, `allergens`, `noColorants`, `sugarMax` | les filtres |
| `sortBy`, `sortOrder` | le tri |
| `compareList`, `showCompare` | les produits choisis pour la comparaison, et la page de comparaison ouverte ou non |
| `showScanner` | le scanner de code-barres ouvert ou non |

- `search(value)` : appelle `searchProducts`, range les produits ou met un message d'erreur.
  `value` est ce qui est tapé, ou le code-barres scanné : **les deux passent par la même fonction**.
- `filteredProducts` : les produits qui passent les 4 filtres (Nutri-Score, allergènes,
  colorants, sucres), puis `shownProducts` : les mêmes, triés. **On filtre d'abord, on trie ensuite.**
- `Choice` : un bouton de filtre, coloré quand il est sélectionné.
- Sucres maximum : des boutons (5 g, 10 g, 20 g) plutôt qu'un champ à taper, pour éviter les saisies
  invalides. 5 g est le seuil « faible en sucres » des repères nutritionnels.
- `useEffect(..., [])` : s'exécute une seule fois à l'ouverture de la page,
  pour lancer la recherche tapée sur l'accueil.

On ne cherche pas à chaque lettre tapée : seulement au clic sur « Rechercher » ou avec Entrée.

### La comparaison (2 à 4 produits)
- `toggleCompare(produit)` : ajoute le produit s'il n'y est pas (et s'il reste de la place),
  sinon le retire. `MAX_COMPARE = 4`.
- On garde les **produits entiers** dans `compareList` (pas seulement leurs codes) :
  ils restent dans la comparaison même si on fait une nouvelle recherche.
- Une barre en bas apparaît dès qu'un produit est choisi : « 2 / 4 produit(s) · Vider · Comparer ».

---

## 5 bis. `src/screens/CompareScreen.tsx` — la comparaison

- S'ouvre **par-dessus** la recherche (`Modal`), comme la fiche produit :
  en la fermant, on retrouve ses résultats et ses filtres. Pas besoin de toucher `App.tsx`.
- Moins de 2 produits : message « Choisissez au moins 2 produits à comparer ».
- Sinon, un tableau : une colonne par produit, une ligne par critère
  (Nutri-Score, sucres, gras, sel, additifs avec le nombre de colorants).
- **En vert : la meilleure valeur de chaque ligne**, c'est-à-dire la plus petite
  (moins de sucre, de gras, de sel, d'additifs ; pour le Nutri-Score, la lettre la plus proche de A).
  La fonction `smallest` cherche la plus petite valeur connue en ignorant les `null`.
- Le tableau est dans un `ScrollView horizontal` : sur téléphone, on fait défiler les 4 colonnes.
- « Retirer » sous chaque produit, « Tout retirer » en haut.

---

## 6. `src/components/` — les morceaux réutilisés

| Fichier | Ce qu'il affiche |
| --- | --- |
| `SearchBar.tsx` | Le champ de texte, le bouton 📷 (scanner) et le bouton « Rechercher » (utilisé sur les 2 pages). Le 📷 n'apparaît que sur téléphone. |
| `ProductCard.tsx` | Une carte produit : image, nom, marque, Nutri-Score, NOVA, sucres, gras, additifs, et le bouton « + Comparer ». Contient aussi `NutriScore` (le carré de couleur avec la lettre, comme la div `.nutriscore` de nos collègues) et `show` (affiche `"12.5 g"` ou `"?"`). |
| `ProductDetail.tsx` | La fiche complète qui s'ouvre au clic (`Modal`) : valeurs pour 100 g, additifs (colorants en rouge), allergènes |
| `BarcodeScanner.tsx` | Le scanner de code-barres avec la caméra (voir ci-dessous) |

Détail du bouton « + Comparer » : quand la comparaison est pleine (4), il affiche
« Comparaison pleine » et ne fait rien. On n'utilise **pas** `disabled` : un bouton désactivé
laisse passer le clic à la carte en dessous, ce qui ouvrait la fiche produit (bug trouvé en test).

### `BarcodeScanner.tsx` — le scan avec `expo-camera`
- `useCameraPermissions()` donne l'état de la permission caméra et une fonction pour la demander.
- 4 cas affichés :
  1. **état inconnu** (`permission === null`) : « Chargement de la caméra… » ;
  2. **pas encore autorisé** mais on peut demander : bouton « Autoriser la caméra » ;
  3. **refusé définitivement** (`canAskAgain` faux) : le téléphone ne redemandera plus, on propose
     « Ouvrir les réglages » et **« Saisir le code à la main »** (repli vers la recherche manuelle) ;
  4. **autorisé** : la caméra (`CameraView`), avec un cadre et un bouton « Annuler ».
- On ne lit que les codes-barres alimentaires : EAN-13, EAN-8, UPC-A, UPC-E (pas les QR codes).
- **Anti-scan en boucle** : la caméra voit le même code plusieurs fois par seconde.
  Un verrou `useRef` passe à `true` au premier code lu, les suivants sont ignorés.
  On utilise `useRef` et pas `useState` car le verrou doit être pris **immédiatement**.
  Il est remis à `false` à chaque ouverture du scanner.
- Le code lu est renvoyé à la page (`onScanned`), qui lance **la même recherche** que la saisie
  manuelle. Comme c'est un code-barres, le contrôleur demande directement le produit à l'API.
- Pourquoi pas sur le web ? La lecture de code-barres dans le navigateur dépend du navigateur
  (absente sur Chrome Windows par exemple). Sur le web, on garde la saisie manuelle.
- `app.json` : le plugin `expo-camera` donne le texte affiché par iOS quand il demande
  la permission, et désactive le micro (inutile pour scanner).

### Le style
En bas de chaque fichier, `StyleSheet.create({...})` = l'équivalent du CSS.
Les noms ressemblent au CSS : `backgroundColor`, `borderRadius`, `fontSize`…
Les couleurs viennent de `src/style/theme.ts`.

---

## 7. Le reste du dossier (créé par les outils)

| Élément | C'est quoi |
| --- | --- |
| `node_modules/` | Les frameworks téléchargés par `npm install` (pas envoyé sur GitHub) |
| `package.json` | La liste des frameworks et les commandes (`npm start`, `npm run web`) |
| `package-lock.json` | Les versions exactes, écrit automatiquement |
| `app.json` | Nom et icône de l'appli, et le texte de permission caméra |
| `assets/` | Les icônes |
| `index.ts` | Dit à Expo que l'appli commence dans `App.tsx` |
| `tsconfig.json` | Réglages de TypeScript |
| `.expo/` | Fichiers temporaires d'Expo |

---

## 8. Téléphone et ordinateur : un seul code

- **React Native** transforme le code en appli téléphone (`View` devient un composant natif).
- **react-native-web** transforme le même code en page web (`View` devient une `div`).
- **Expo** lance le tout : QR code pour **Expo Go** sur le téléphone, ou navigateur sur le PC.
- `SafeAreaView` évite l'encoche du téléphone ; `maxWidth` garde le contenu centré sur ordinateur.

## 9. Lancer le projet

- `LANCER_WEB.bat` : double-clic → l'appli s'ouvre dans le navigateur (http://localhost:8081).
- `LANCER_TELEPHONE.bat` : double-clic → QR code à scanner avec Expo Go (même Wi-Fi que le PC).

La première fois, le script fait `npm install` pour télécharger les frameworks.

## 10. Outils utilisés

TypeScript, React, React Native, Expo + Expo Go, react-native-web,
react-native-safe-area-context, expo-status-bar, expo-camera (scan de code-barres),
API Open Food Facts, Node.js / npm,
Git, GitHub, GitHub Actions (vérification automatique `npm run typecheck`).
