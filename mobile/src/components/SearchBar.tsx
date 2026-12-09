// Barre de recherche : champ de texte + bouton "Rechercher" (+ bouton caméra pour scanner).
// Utilisée sur la page d'accueil et sur la page de recherche.

import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../style/theme';

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSearch: () => void;
  onScan?: () => void; // ouvre le scanner de code-barres (optionnel)
};

// Le scan ne marche que sur téléphone : dans le navigateur, la lecture de code-barres
// dépend du navigateur (absente sur Chrome Windows par exemple). Sur le web, on garde la saisie manuelle.
const CAN_SCAN = Platform.OS !== 'web';

export function SearchBar({ value, onChange, onSearch, onScan }: Props) {
  return (
    <View style={styles.row}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSearch} // touche Entrée
        placeholder="Nom ou code-barres"
        placeholderTextColor={colors.grey}
      />
      {onScan && CAN_SCAN && (
        <Pressable style={styles.scan} onPress={onScan} accessibilityLabel="Scanner un code-barres">
          <Text style={styles.scanText}>📷</Text>
        </Pressable>
      )}
      <Pressable style={styles.button} onPress={onSearch}>
        <Text style={styles.buttonText}>Rechercher</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    height: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  scan: { width: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.green, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  scanText: { fontSize: 20 },
  button: { backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  buttonText: { color: colors.white, fontWeight: 'bold' },
});
