# Organisation de l'équipe (5 membres)

Proposition de répartition — à adapter et à compléter avec vos prénoms.

| Rôle | Membre | Branche(s) | Périmètre |
| --- | --- | --- | --- |
| Lead technique / intégration | _à définir_ | `develop`, `main` | Relecture des PR, releases, CI, architecture |
| Recherche & liste de résultats | _à définir_ | `feature/recherche-produit` ✅, puis `feature/filtres` | Barre de recherche, filtres (Nutri-Score, colorants, sucres…), tri |
| Fiche produit | _à définir_ | `feature/fiche-produit` | Écran détaillé, additifs, allergènes (labels volontairement laissés de côté) |
| Comparaison | _à définir_ | `feature/comparaison` | Sélection de 2 à 4 produits, tableau comparatif |
| API & données | _à définir_ | `feature/integration-api` | Back-end / Open Food Facts, remplacement du mock |

## Branches

| Branche | Statut |
| --- | --- |
| `main` | v0.1.0 — recherche sur données fictives |
| `develop` | Intégration |
| `feature/integration-api` | API Open Food Facts, page d'accueil, filtres, fiche produit — PR #1 vers `develop` |
| `feature/filtres-tri` | Filtres colorants et sucres, tri (part de `feature/integration-api`) |
| `feature/comparaison` | Comparaison de 2 à 4 produits (part de `feature/filtres-tri`) |
| `feature/scan-code-barres` | Scan avec expo-camera (part de `feature/comparaison`) |

Pour une nouvelle fonctionnalité (ex : favoris), créer la branche à partir de `develop` :
`git switch develop`, `git pull`, puis `git switch -c feature/favoris`.

## Jalons

| Version | Contenu |
| --- | --- |
| v0.1.0 | Front-end : recherche de produits (données fictives) ✅ |
| v0.2.0 | API Open Food Facts, page d'accueil, filtres Nutri-Score et allergènes, fiche produit ✅ |
| v0.3.0 | Filtres colorants et sucres, tri, comparaison, scan de code-barres ✅ |
| v1.0.0 | Version finale du projet tutoré |

## Rituels conseillés

- Point d'équipe de 15 min chaque semaine : ce qui est fait, ce qui bloque.
- Relecture des PR sous 48 h.
- Une release (`develop` → `main`) à chaque jalon, avec un tag `vX.Y.Z`.
