// Scanner de code-barres avec la caméra (librairie expo-camera).
// S'ouvre par-dessus la page (Modal). Quand un code est lu, on le renvoie à la page
// avec onScanned(code), qui lance la même recherche que la saisie manuelle.

import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../style/theme';

type Props = {
  visible: boolean;
  onScanned: (code: string) => void;
  onClose: () => void;
};

export function BarcodeScanner({ visible, onScanned, onClose }: Props) {
  // permission : null tant qu'on ne sait pas encore, puis { granted, canAskAgain, ... }
  const [permission, requestPermission] = useCameraPermissions();

  // Verrou anti-scan en boucle : la caméra détecte le même code plusieurs fois par seconde.
  // On utilise useRef (et pas useState) car le changement doit être immédiat, sans attendre un nouvel affichage.
  const locked = useRef(false);

  // À chaque ouverture du scanner, on déverrouille
  useEffect(() => {
    if (visible) locked.current = false;
  }, [visible]);

  function handleScan(code: string) {
    if (locked.current) return; // un code a déjà été lu : on ignore les suivants
    locked.current = true;
    onScanned(code);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.page}>
        {/* 1) On ne connaît pas encore l'état de la permission */}
        {permission === null && <Text style={styles.text}>Chargement de la caméra…</Text>}

        {/* 2) Permission pas encore accordée, mais on peut la demander */}
        {permission !== null && !permission.granted && permission.canAskAgain && (
          <View style={styles.box}>
            <Text style={styles.title}>Accès à la caméra</Text>
            <Text style={styles.text}>NutriChoix utilise la caméra uniquement pour lire le code-barres des produits.</Text>
            <Pressable style={styles.button} onPress={requestPermission}>
              <Text style={styles.buttonText}>Autoriser la caméra</Text>
            </Pressable>
            <Pressable onPress={onClose}>
              <Text style={styles.link}>Saisir le code à la main</Text>
            </Pressable>
          </View>
        )}

        {/* 3) Permission refusée définitivement : le téléphone ne redemandera plus,
               il faut passer par les réglages. On propose la saisie manuelle en repli. */}
        {permission !== null && !permission.granted && !permission.canAskAgain && (
          <View style={styles.box}>
            <Text style={styles.title}>Caméra refusée</Text>
            <Text style={styles.text}>
              Pour scanner, autorisez la caméra pour NutriChoix (ou Expo Go) dans les réglages du téléphone.
              Vous pouvez aussi taper le code-barres dans la barre de recherche.
            </Text>
            <Pressable style={styles.button} onPress={() => Linking.openSettings()}>
              <Text style={styles.buttonText}>Ouvrir les réglages</Text>
            </Pressable>
            <Pressable onPress={onClose}>
              <Text style={styles.link}>Saisir le code à la main</Text>
            </Pressable>
          </View>
        )}

        {/* 4) Permission accordée : on affiche la caméra */}
        {permission?.granted && (
          <View style={styles.cameraZone}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              // Seulement les codes-barres des produits alimentaires (pas les QR codes)
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
              onBarcodeScanned={(result) => handleScan(result.data)}
            />
            <View style={styles.overlay}>
              <View style={styles.frame} />
              <Text style={styles.hint}>Placez le code-barres dans le cadre</Text>
              <Pressable style={styles.button} onPress={onClose}>
                <Text style={styles.buttonText}>Annuler</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background, justifyContent: 'center' },
  box: { padding: 24, gap: 16, alignItems: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', color: colors.text },
  text: { fontSize: 15, color: colors.text, textAlign: 'center' },
  button: { backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 12 },
  buttonText: { color: colors.white, fontWeight: 'bold', fontSize: 16 },
  link: { color: colors.green, fontWeight: 'bold', fontSize: 15 },
  cameraZone: { flex: 1, backgroundColor: '#000' },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  frame: { width: 260, height: 140, borderWidth: 3, borderColor: colors.white, borderRadius: 12 },
  hint: { color: colors.white, fontSize: 16, fontWeight: 'bold' },
});
