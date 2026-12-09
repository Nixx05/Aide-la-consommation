// Contrôleur des produits (équivalent de DemoApplication.java dans le projet web).
// - searchProducts : appelle l'API Open Food Facts et renvoie une liste de Product
// - isValidNutriScore / isAllergenFree : les filtres

import { Product } from '../model/Product';

// Les 14 allergènes (mêmes que les filtres du projet web)
// À gauche le nom donné par l'API, à droite le nom affiché
export const ALLERGENS: { [tag: string]: string } = {
  'en:peanuts': 'Arachide',
  'en:celery': 'Céleri',
  'en:crustaceans': 'Crustacés',
  'en:gluten': 'Gluten',
  'en:nuts': 'Fruits à coque',
  'en:milk': 'Lait',
  'en:lupin': 'Lupin',
  'en:eggs': 'Œuf',
  'en:fish': 'Poisson',
  'en:molluscs': 'Mollusques',
  'en:mustard': 'Moutarde',
  'en:sesame-seeds': 'Sésame',
  'en:soybeans': 'Soja',
  'en:sulphur-dioxide-and-sulphites': 'Sulfites',
};

export async function searchProducts(query: string): Promise<Product[]> {
  let products = [];

  if (/^[0-9]+$/.test(query.trim())) {
    // Que des chiffres = un code-barres : on demande directement ce produit
    const response = await fetch('https://fr.openfoodfacts.org/api/v2/product/' + query.trim() + '.json');
    const data = await response.json();
    if (data.status === 1) {
      products = [data.product];
    }
  } else {
    try {
      // Construire l'URL de recherche (la même que dans le projet web)
      const url =
        'https://fr.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(query) +
        '&search_simple=1&action=process&json=1&page_size=30';
      const response = await fetch(url);
      const data = await response.json();
      products = data.products;
    } catch {
      // Le serveur est souvent surchargé (erreur) : on passe à l'autre moteur juste en dessous
    }

    if (products.length === 0) {
      // Rien trouvé ou erreur : on essaie l'autre moteur de recherche d'Open Food Facts
      const url = 'https://search.openfoodfacts.org/search?langs=fr&page_size=30&q=' + encodeURIComponent(query);
      const response = await fetch(url);
      const data = await response.json();
      products = data.hits;
    }
  }

  // On récupère tous les éléments que l'on souhaite afficher
  const productList: Product[] = [];

  for (const product of products) {
    if (!product.product_name) continue; // on ignore les produits sans nom

    const n = product.nutriments || {};

    productList.push({
      code: product.code,
      name: product.product_name,
      brand: firstBrand(product.brands),
      quantity: product.quantity || '',
      image: product.image_front_small_url || null,
      nutriScore: ['a', 'b', 'c', 'd', 'e'].includes(product.nutriscore_grade) ? product.nutriscore_grade : null,
      nova: product.nova_group || null,
      energy: n['energy-kcal_100g'] ?? null,
      fat: n.fat_100g ?? null,
      saturatedFat: n['saturated-fat_100g'] ?? null,
      sugars: n.sugars_100g ?? null,
      salt: n.salt_100g ?? null,
      fiber: n.fiber_100g ?? null,
      proteins: n.proteins_100g ?? null,
      // "en:e322" -> "E322"
      additives: (product.additives_tags || []).map((tag: string) => tag.replace('en:', '').toUpperCase()),
      // "en:milk" -> "Lait"
      allergens: (product.allergens_tags || []).map((tag: string) => ALLERGENS[tag] || tag.replace('en:', '')),
    });
  }

  return productList;
}

// La marque arrive sous la forme "Danone, Activia" (ou ["Danone", "Activia"]) : on garde la première
function firstBrand(brands: string | string[] | undefined): string {
  if (!brands || brands.length === 0) return '';
  if (Array.isArray(brands)) return brands[0].replace('xx:', '');
  return brands.split(',')[0].trim();
}

/// Ensemble de fonctions de filtre (mêmes noms que dans le projet web)

// Retourne true si le Nutri-Score du produit est au moins aussi bon que celui sélectionné
export function isValidNutriScore(product: Product, filterScore: string | null): boolean {
  if (filterScore === null) {
    return true; // Pas de filtre, tous les produits sont valides
  }
  if (product.nutriScore === null) {
    return false; // Nutri-Score inconnu
  }

  // Traduire les Nutri-Scores en valeurs numériques
  const nutriScoreMap: { [score: string]: number } = { a: 1, b: 2, c: 3, d: 4, e: 5 };

  return nutriScoreMap[product.nutriScore] <= nutriScoreMap[filterScore];
}

// Retourne false si le produit contient un des allergènes cochés
export function isAllergenFree(product: Product, filterAllergens: string[]): boolean {
  for (const allergen of filterAllergens) {
    if (product.allergens.includes(allergen)) {
      return false;
    }
  }
  return true;
}

// Un additif est un colorant s'il va de E100 à E199
export function isColorant(additive: string): boolean {
  const number = parseInt(additive.slice(1));
  return number >= 100 && number <= 199;
}

// Filtre "sans colorants" : retourne false dès qu'un additif du produit est un colorant
export function isColorantFree(product: Product, filterOn: boolean): boolean {
  if (!filterOn) {
    return true; // Pas de filtre
  }
  for (const additive of product.additives) {
    if (isColorant(additive)) {
      return false;
    }
  }
  return true;
}

// Filtre "sucres maximum" : garde les produits qui ont au plus `max` g de sucres pour 100 g
export function isUnderSugarMax(product: Product, max: number | null): boolean {
  if (max === null) {
    return true; // Pas de filtre
  }
  if (product.sugars === null) {
    return false; // Sucres inconnus : on ne peut pas garantir le seuil, on l'enlève (même règle que le Nutri-Score)
  }
  return product.sugars <= max;
}

/// Tri

export type SortBy = 'none' | 'nutriscore' | 'sugars';
export type SortOrder = 'asc' | 'desc';

// Valeur utilisée pour comparer deux produits (null = inconnue)
function sortValue(product: Product, sortBy: SortBy): number | null {
  if (sortBy === 'nutriscore') {
    const nutriScoreMap: { [score: string]: number } = { a: 1, b: 2, c: 3, d: 4, e: 5 };
    return product.nutriScore === null ? null : nutriScoreMap[product.nutriScore];
  }
  if (sortBy === 'sugars') {
    return product.sugars;
  }
  return null;
}

// Trie les produits par Nutri-Score ou par sucres, croissant ("asc") ou décroissant ("desc").
// Les produits dont la valeur est inconnue vont toujours à la fin.
// On renvoie une copie ([...products]) pour ne pas modifier la liste reçue de l'API.
export function sortProducts(products: Product[], sortBy: SortBy, order: SortOrder): Product[] {
  if (sortBy === 'none') {
    return products; // Ordre de l'API (pertinence)
  }
  return [...products].sort((p1, p2) => {
    const v1 = sortValue(p1, sortBy);
    const v2 = sortValue(p2, sortBy);
    if (v1 === null && v2 === null) return 0;
    if (v1 === null) return 1; // p1 inconnu -> après
    if (v2 === null) return -1; // p2 inconnu -> après
    return order === 'asc' ? v1 - v2 : v2 - v1;
  });
}
