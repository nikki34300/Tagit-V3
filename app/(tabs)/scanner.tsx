import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  Modal,
  TextInput,
} from 'react-native';
import { QrCode, Package, User, X, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';

interface Article {
  id: string;
  code: string;
  deposantCode: string;
  deposantNom: string;
  photo: string;
  taille: string;
  sexe: string;
  prix: number;
  emplacement?: string;
  vendu: boolean;
  dateCreation: string;
}

interface Vente {
  id: string;
  articles: Article[];
  total: number;
  date: string;
  ticketNumber: string;
}

export default function ScannerScreen() {
  const [scannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [recentScans, setRecentScans] = useState<Article[]>([]);

  useEffect(() => {
    loadRecentScans();
  }, []);

  const loadRecentScans = async () => {
    try {
      const stored = await AsyncStorage.getItem('recent_scans');
      if (stored) {
        setRecentScans(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Erreur chargement scans récents:', error);
    }
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission requise', 'L\'accès à la caméra est nécessaire pour scanner les QR codes.');
        return;
      }
    }
    setScannerVisible(true);
  };

  const handleQRCodeScanned = async (data: string) => {
    setScannerVisible(false);
    
    try {
      // Simulation de récupération d'article
      const article: Article = {
        id: Date.now().toString(),
        code: data,
        deposantCode: 'DEP001',
        deposantNom: 'Jean Dupont',
        photo: '',
        taille: 'M',
        sexe: 'Homme',
        prix: 25,
        vendu: false,
        dateCreation: new Date().toISOString(),
      };

      const updatedScans = [article, ...recentScans.slice(0, 9)];
      setRecentScans(updatedScans);
      await AsyncStorage.setItem('recent_scans', JSON.stringify(updatedScans));

      Alert.alert('Article scanné', `Article ${data} ajouté à l'inventaire`);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de traiter le QR code scanné');
    }
  };

  const CameraComponent = () => (
    <CameraView
      style={styles.camera}
      facing="back"
      onBarcodeScanned={({ data }) => handleQRCodeScanned(data)}
    >
      <View style={styles.cameraOverlay}>
        <TouchableOpacity
          style={styles.closeCamera}
          onPress={() => setScannerVisible(false)}
        >
          <X size={24} color="#FFFFFF" />
        </TouchableOpacity>
        
        <View style={styles.scanInstruction}>
          <Text style={styles.scanInstructionText}>
            Pointez vers le QR code pour inventorier l'article
          </Text>
        </View>
        
        <View style={styles.scanFrame}>
          <View style={styles.scanCorner} />
          <View style={[styles.scanCorner, styles.scanCornerTopRight]} />
          <View style={[styles.scanCorner, styles.scanCornerBottomLeft]} />
          <View style={[styles.scanCorner, styles.scanCornerBottomRight]} />
        </View>
      </View>
    </CameraView>
  );

  const RecentScanCard = ({ article }: { article: Article }) => (
    <View style={styles.scanCard}>
      <View style={styles.scanCardInfo}>
        <Text style={styles.scanCardCode}>{article.code}</Text>
        <Text style={styles.scanCardDetails}>
          {article.taille} - {article.sexe} - {article.prix}€
        </Text>
        <Text style={styles.scanCardDeposant}>
          {article.deposantCode} - {article.deposantNom}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Inventaire</Text>
        <TouchableOpacity
          style={styles.scanButton}
          onPress={openScanner}
        >
          <QrCode size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Articles scannés récemment</Text>
          
          {recentScans.length === 0 ? (
            <View style={styles.emptyState}>
              <Package size={48} color="#D1D5DB" />
              <Text style={styles.emptyText}>Aucun scan récent</Text>
              <Text style={styles.emptySubtext}>
                Scannez des articles pour les voir apparaître ici
              </Text>
            </View>
          ) : (
            recentScans.map((article, index) => (
              <RecentScanCard key={`${article.code}-${index}`} article={article} />
            ))
          )}
        </View>
      </ScrollView>

      {/* Modal Scanner QR */}
      <Modal
        visible={scannerVisible}
        animationType="slide"
        onRequestClose={() => setScannerVisible(false)}
      >
        <View style={styles.cameraContainer}>
          <CameraComponent />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 60,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  scanButton: {
    backgroundColor: '#3B82F6',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modeSelector: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 12,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    gap: 8,
  },
  modeButtonActive: {
    backgroundColor: '#3B82F6',
  },
  modeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  totalContainer: {
    alignItems: 'flex-end',
  },
  totalLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10B981',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#D1D5DB',
    marginTop: 4,
    textAlign: 'center',
  },
  scanCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  scanCardInfo: {
    flex: 1,
  },
  scanCardCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  scanCardDetails: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  scanCardDeposant: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  scanCardStatus: {
    marginLeft: 12,
  },
  panierItem: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  panierItemInfo: {
    flex: 1,
  },
  panierItemCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  panierItemDetails: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  panierItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  panierActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  clearButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  checkoutButton: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  checkoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  closeCamera: {
    alignSelf: 'flex-end',
    marginRight: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanInstruction: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginHorizontal: 20,
  },
  scanInstructionText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  scanFrame: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  scanCorner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#FFFFFF',
    borderWidth: 4,
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  scanCornerTopRight: {
    top: 0,
    right: 0,
    left: 'auto',
    borderLeftWidth: 0,
    borderRightWidth: 4,
    borderBottomWidth: 0,
  },
  scanCornerBottomLeft: {
    bottom: 0,
    left: 0,
    top: 'auto',
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomWidth: 4,
  },
  scanCornerBottomRight: {
    bottom: 0,
    right: 0,
    top: 'auto',
    left: 'auto',
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderRightWidth: 4,
    borderBottomWidth: 4,
  },
});