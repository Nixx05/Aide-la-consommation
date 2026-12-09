// Page de recherche (équivalent de search.html dans le projet web).
// En haut : la barre de recherche et les filtres. En dessous : les produits trouvés.

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BarcodeScanner } from '../components/BarcodeScanner';
import { ProductCard } from '../components/ProductCard';
import { CompareScreen } from './CompareScreen';
import { ProductDetail } from '../components/ProductDetail';
import { SearchBar } from '../components/SearchBar';
import {
  ALLERGENS,
  isAllergenFree,
  isColorantFree,
  isUnderSugarMax,
  isValidNutriScore,
  searchProducts,
  SortBy,
  sortProducts,
  SortOrder,
} from '../controller/ProductController';
import { Product } from '../model/Product';
import { colors, nutriScoreColors } from '../style/theme';

// On compare entre 2 et 4 produits
const MAX_COMPARE = 4;

// Seuils proposés pour le filtre "sucres maximum" (boutons plutôt qu'un champ à taper : pas de saisie invalide)
const SUGAR_STEPS = [5, 10, 20];

type Props = {
  firstSearch: string; // recherche tapée sur la page d'accueil
  goHome: () => void;
};

export function SearchScreen({ firstSearch, goHome }: Props) {
  const [text, setText] = useState(firstSearch); // ce qui est tapé dans la barre
  const [products, setProducts] = useState<Product[]>([]); // produits trouvés
  const [message, setMessage] = useState('Entrez le nom d\'un produit.'); // message affiché à la place des produits
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null); // produit dont la fiche est ouverte

  // Filtres
  const [showFilters, setShowFilters] = useState(false);
  const [nutriScore, setNutriScore] = useState<string | null>(null);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [noColorants, setNoColorants] = useState(false);
  const [sugarMax, setSugarMax] = useState<number | null>(null); // en g pour 100 g

  // Tri
  const [sortBy, setSortBy] = useState<SortBy>('none');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // Comparaison : les produits choisis (on garde les produits entiers, pas juste les codes,
  // pour qu'ils restent dans la comparaison même après une nouvelle recherche)
  const [compareList, setCompareList] = useState<Product[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  // Scanner de code-barres
  const [showScanner, setShowScanner] = useState(false);

  // Code lu par la caméra : on ferme le scanner, on l'affiche dans la barre et on lance la recherche
  function onScanned(code: string) {
    setShowScanner(false);
    setText(code);
    search(code);
  }

  // Si on arrive depuis l'accueil avec une recherche, on la lance tout de suite
  useEffect(() => {
    if (firstSearch !== '') search();
  }, []);

  // `value` = le texte à chercher : ce qui est tapé (par défaut) ou le code-barres scanné
  async function search(value: string = text) {
    if (value.trim() === '') {
      setMessage('Veuillez entrer un nom de produit.');
      return;
    }
    setLoading(true);
    try {
      const result = await searchProducts(value);
      setProducts(result);
      setMessage(result.length === 0 ? 'Aucun produit trouvé.' : '');
    } catch {
      setProducts([]);
      setMessage("Erreur lors de l'appel à l'API. Vérifiez votre connexion et réessayez.");
    }
    setLoading(false);
  }

  // Coche ou décoche un allergène
  function toggleAllergen(allergen: string) {
    if (allergens.includes(allergen)) {
      setAllergens(allergens.filter((a) => a !== allergen));
    } else {
      setAllergens([...allergens, allergen]);
    }
  }

  // Ajoute le produit à la comparaison, ou le retire s'il y est déjà (4 produits maximum)
  function toggleCompare(product: Product) {
    if (compareList.some((p) => p.code === product.code)) {
      setCompareList(compareList.filter((p) => p.code !== product.code));
    } else if (compareList.length < MAX_COMPARE) {
      setCompareList([...compareList, product]);
    }
  }

  // 1) On garde les produits qui passent tous les filtres
  const filteredProducts = products.filter(
    (product) =>
      isValidNutriScore(product, nutriScore) &&
      isAllergenFree(product, allergens) &&
      isColorantFree(product, noColorants) &&
      isUnderSugarMax(product, sugarMax),
  );
  // 2) Puis on les trie (les filtres et le tri se cumulent)
  const shownProducts = sortProducts(filteredProducts, sortBy, sortOrder);

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* En-tête */}
        <View style={styles.header}>
          <Pressable onPress={goHome}>
            <Text style={styles.logo}>‹ NutriChoix</Text>
          </Pressable>
          <Pressable onPress={() => setShowFilters(!showFilters)}>
            <Text style={styles.link}>{showFilters ? 'Masquer les filtres' : 'Filtres'}</Text>
          </Pressable>
        </View>

        <SearchBar value={text} onChange={setText} onSearch={() => search()} onScan={() => setShowScanner(true)} />

        {/* Filtres */}
        {showFilters && (
          <View style={styles.filters}>
            <Text style={styles.title}>NUTRI-SCORE MINIMUM</Text>
            <View style={styles.row}>
              <Choice label="Tous" active={nutriScore === null} onPress={() => setNutriScore(null)} />
              {['a', 'b', 'c', 'd', 'e'].map((score) => (
                <Choice
                  key={score}
                  label={score.toUpperCase()}
                  color={nutriScoreColors[score]}
                  active={nutriScore === score}
                  onPress={() => setNutriScore(score)}
                />
              ))}
            </View>

            <Text style={styles.title}>SANS ALLERGÈNES</Text>
            <View style={styles.row}>
              {Object.values(ALLERGENS).map((allergen) => (
                <Choice
                  key={allergen}
                  label={allergen}
                  active={allergens.includes(allergen)}
                  onPress={() => toggleAllergen(allergen)}
                />
              ))}
            </View>

            <Text style={styles.title}>ADDITIFS</Text>
            <View style={styles.row}>
              <Choice label="Sans colorants" active={noColorants} onPress={() => setNoColorants(!noColorants)} />
            </View>

            <Text style={styles.title}>SUCRES MAXIMUM (POUR 100 G)</Text>
            <View style={styles.row}>
              <Choice label="Tous" active={sugarMax === null} onPress={() => setSugarMax(null)} />
              {/* 5 g = seuil "faible en sucres" des repères nutritionnels */}
              {SUGAR_STEPS.map((grams) => (
                <Choice key={grams} label={grams + ' g'} active={sugarMax === grams} onPress={() => setSugarMax(grams)} />
              ))}
            </View>

            <Text style={styles.title}>TRIER PAR</Text>
            <View style={styles.row}>
              <Choice label="Pertinence" active={sortBy === 'none'} onPress={() => setSortBy('none')} />
              <Choice label="Nutri-Score" active={sortBy === 'nutriscore'} onPress={() => setSortBy('nutriscore')} />
              <Choice label="Sucres" active={sortBy === 'sugars'} onPress={() => setSortBy('sugars')} />
              {sortBy !== 'none' && (
                <Choice
                  label={sortOrder === 'asc' ? '↑ Croissant' : '↓ Décroissant'}
                  active={false}
                  onPress={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                />
              )}
            </View>
          </View>
        )}

        {/* Résultats */}
        {loading && <ActivityIndicator size="large" color={colors.green} style={{ marginTop: 40 }} />}

        {!loading && message !== '' && <Text style={styles.message}>{message}</Text>}

        {!loading && products.length > 0 && (
          <Text style={styles.grey}>
            {filteredProducts.length} produit(s) sur {products.length}
          </Text>
        )}

        {!loading &&
          shownProducts.map((product) => (
            <ProductCard
              key={product.code}
              product={product}
              onPress={() => setSelected(product)}
              compared={compareList.some((p) => p.code === product.code)}
              compareFull={compareList.length >= MAX_COMPARE}
              onToggleCompare={() => toggleCompare(product)}
            />
          ))}
      </ScrollView>

      {/* Barre de comparaison en bas, visible dès qu'un produit est choisi */}
      {compareList.length > 0 && (
        <View style={styles.compareBar}>
          <Text style={styles.compareCount}>
            {compareList.length} / {MAX_COMPARE} produit(s)
          </Text>
          <Pressable onPress={() => setCompareList([])}>
            <Text style={styles.compareClear}>Vider</Text>
          </Pressable>
          <Pressable style={styles.compareButton} onPress={() => setShowCompare(true)}>
            <Text style={styles.compareButtonText}>Comparer</Text>
          </Pressable>
        </View>
      )}

      <ProductDetail product={selected} onClose={() => setSelected(null)} />

      <CompareScreen
        visible={showCompare}
        products={compareList}
        onRemove={(code) => setCompareList(compareList.filter((p) => p.code !== code))}
        onClear={() => setCompareList([])}
        onClose={() => setShowCompare(false)}
      />

      <BarcodeScanner visible={showScanner} onScanned={onScanned} onClose={() => setShowScanner(false)} />
    </SafeAreaView>
  );
}

// Un bouton de filtre, coloré quand il est sélectionné
function Choice({ label, active, color = colors.green, onPress }: { label: string; active: boolean; color?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, active && { backgroundColor: color, borderColor: color }]}>
      <Text style={{ color: active ? colors.white : colors.text }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontSize: 24, fontWeight: 'bold', color: colors.green },
  link: { fontSize: 15, fontWeight: 'bold', color: colors.green },
  filters: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.green, padding: 12, gap: 8 },
  title: { fontSize: 13, fontWeight: 'bold', color: colors.darkGreen },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choice: { borderWidth: 1, borderColor: colors.border, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  message: { textAlign: 'center', color: colors.grey, fontSize: 15, marginTop: 40 },
  grey: { color: colors.grey },
  compareBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 12,
    paddingHorizontal: 16,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  compareCount: { flex: 1, fontWeight: 'bold', color: colors.text },
  compareClear: { color: colors.red, fontWeight: 'bold' },
  compareButton: { backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10 },
  compareButtonText: { color: colors.white, fontWeight: 'bold' },
});
