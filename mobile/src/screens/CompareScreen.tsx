// Page de comparaison : les produits choisis (2 à 4) côte à côte dans un tableau.
// Elle s'ouvre par-dessus la recherche (Modal), comme la fiche produit :
// en la fermant, on retrouve ses résultats et ses filtres.

import { ReactNode } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NutriScore, show } from '../components/ProductCard';
import { isColorant } from '../controller/ProductController';
import { Product } from '../model/Product';
import { colors } from '../style/theme';

type Props = {
  visible: boolean;
  products: Product[]; // les produits sélectionnés (0 à 4)
  onRemove: (code: string) => void; // retire un produit de la comparaison
  onClear: () => void; // vide la comparaison
  onClose: () => void;
};

export function CompareScreen({ visible, products, onRemove, onClear, onClose }: Props) {
  // Pour chaque ligne, la plus petite valeur connue est la meilleure (moins de sucre, de gras...)
  // Pour le Nutri-Score, "a" < "b" < ... dans l'ordre alphabétique, donc la plus petite lettre est la meilleure.
  const bestSugars = smallest(products.map((p) => p.sugars));
  const bestFat = smallest(products.map((p) => p.fat));
  const bestSalt = smallest(products.map((p) => p.salt));
  const bestAdditives = smallest(products.map((p) => p.additives.length));
  const bestScore = products.map((p) => p.nutriScore).filter((s) => s !== null).sort()[0] ?? null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={styles.page} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={onClose}>
            <Text style={styles.link}>‹ Retour</Text>
          </Pressable>
          {products.length > 0 && (
            <Pressable onPress={onClear}>
              <Text style={styles.link}>Tout retirer</Text>
            </Pressable>
          )}
        </View>

        <Text style={styles.title}>Comparaison ({products.length} / 4)</Text>

        {/* Il faut au moins 2 produits pour comparer */}
        {products.length < 2 ? (
          <Text style={styles.message}>
            Choisissez au moins 2 produits à comparer avec le bouton « + Comparer » sur les résultats.
          </Text>
        ) : (
          <>
            <Text style={styles.grey}>En vert : la meilleure valeur de chaque ligne.</Text>

            {/* Le tableau défile horizontalement sur petit écran (4 colonnes) */}
            <ScrollView horizontal>
              <View>
                {/* Ligne 1 : image, nom, bouton retirer */}
                <View style={styles.row}>
                  <View style={styles.labelCell} />
                  {products.map((p) => (
                    <View key={p.code} style={styles.cell}>
                      {p.image ? <Image source={{ uri: p.image }} style={styles.image} resizeMode="contain" /> : <View style={styles.image} />}
                      <Text style={styles.name} numberOfLines={3}>
                        {p.name}
                      </Text>
                      <Text style={styles.grey}>{p.brand}</Text>
                      <Pressable onPress={() => onRemove(p.code)}>
                        <Text style={styles.remove}>Retirer</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>

                <Line label="Nutri-Score">
                  {products.map((p) => (
                    <View key={p.code} style={[styles.cell, p.nutriScore !== null && p.nutriScore === bestScore && styles.best]}>
                      <NutriScore score={p.nutriScore} />
                    </View>
                  ))}
                </Line>

                <Line label="Sucres (100 g)">
                  {products.map((p) => (
                    <Value key={p.code} text={show(p.sugars)} best={p.sugars !== null && p.sugars === bestSugars} />
                  ))}
                </Line>

                <Line label="Gras (100 g)">
                  {products.map((p) => (
                    <Value key={p.code} text={show(p.fat)} best={p.fat !== null && p.fat === bestFat} />
                  ))}
                </Line>

                <Line label="Sel (100 g)">
                  {products.map((p) => (
                    <Value key={p.code} text={show(p.salt)} best={p.salt !== null && p.salt === bestSalt} />
                  ))}
                </Line>

                <Line label="Additifs">
                  {products.map((p) => {
                    const colorants = p.additives.filter(isColorant).length;
                    return (
                      <View key={p.code} style={[styles.cell, p.additives.length === bestAdditives && styles.best]}>
                        <Text style={styles.text}>{p.additives.length}</Text>
                        {colorants > 0 && <Text style={styles.red}>dont {colorants} colorant(s)</Text>}
                      </View>
                    );
                  })}
                </Line>
              </View>
            </ScrollView>
          </>
        )}
      </ScrollView>
    </Modal>
  );
}

// Une ligne du tableau : le nom du critère à gauche, puis une case par produit
function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.labelCell}>
        <Text style={styles.label}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

// Une case avec une valeur, surlignée en vert si c'est la meilleure de la ligne
function Value({ text, best }: { text: string; best: boolean }) {
  return (
    <View style={[styles.cell, best && styles.best]}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

// La plus petite valeur connue d'une liste (null si aucune n'est connue)
function smallest(values: (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null);
  return known.length === 0 ? null : Math.min(...known);
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.background },
  content: { padding: 16, paddingTop: 48, gap: 12, width: '100%', maxWidth: 900, alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { color: colors.green, fontSize: 16, fontWeight: 'bold' },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.text },
  message: { color: colors.grey, fontSize: 15, marginTop: 24, textAlign: 'center' },
  grey: { fontSize: 13, color: colors.grey },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  labelCell: { width: 110, paddingVertical: 10, justifyContent: 'center' },
  label: { fontWeight: 'bold', color: colors.text },
  cell: { width: 150, padding: 10, gap: 4, alignItems: 'flex-start' },
  best: { backgroundColor: colors.lightGreen },
  image: { width: 64, height: 64, borderRadius: 8, backgroundColor: colors.lightGreen },
  name: { fontWeight: 'bold', color: colors.text },
  text: { fontSize: 15, color: colors.text },
  red: { fontSize: 13, color: colors.red, fontWeight: 'bold' },
  remove: { color: colors.red, fontSize: 13, fontWeight: 'bold' },
});
