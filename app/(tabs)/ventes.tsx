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
} from 'react-native';
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  Receipt,
  QrCode,
  X
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';

interface Article {
  id: string;
  code: string;
  deposantCode: string;
  deposantNom: string;
  prix: number;
  taille: string;
  sexe: string;
}

interface PanierItem extends Article {
  quantite: number;
}

interface Vente {
  id: string;
  articles: PanierItem[];
  total: number;
  date: string;
  ticketNumber: string;
}

export default function VentesScreen() {
  const [panier, setPanier] = useState<PanierItem[]>([]);
  const [ventes, setVentes] = useState<Vente[]>([]);
  const [total, setTotal] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  useEffect(() => {
    loadPanier();
    loadVentes();
  }, []);

  useEffect(() => {
    calculateTotal();
  }, [panier]);

  const loadPanier = async () => {
    try {
      const stored = await AsyncStorage.getItem('panier_temporaire');
      if (stored) {
        const articles = JSON.parse(stored);
        const panierGrouped = groupArticles(articles);
        setPanier(panierGrouped);
      }
    } catch (error) {
      console.error('Erreur chargement panier:', error);
    }
  };

  const loadVentes = async () => {
    try {
      const stored = await AsyncStorage.getItem('ventes');
      if (stored) {
        const ventesList = JSON.parse(stored);
        setVentes(ventesList.sort((a: Vente, b: Vente) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }
    } catch (error) {
      console.error('Erreur chargement ventes:', error);
    }
  };

  const groupArticles = (articles: Article[]): PanierItem[] => {
    const grouped: { [key: string]: PanierItem } = {};
    
    articles.forEach(article => {
      if (grouped[article.code]) {
        grouped[article.code].quantite += 1;
      } else {
        grouped[article.code] = { ...article, quantite: 1 };
      }
    });

    return Object.values(grouped);
  };

  const calculateTotal = () => {
    const newTotal = panier.reduce((sum, item) => sum + (item.prix * item.quantite), 0);
    setTotal(newTotal);
  };

  const updateQuantity = async (articleCode: string, change: number) => {
    const updatedPanier = panier.map(item => {
      if (item.code === articleCode) {
        const newQuantite = Math.max(0, item.quantite + change);
        return { ...item, quantite: newQuantite };
      }
      return item;
    }).filter(item => item.quantite > 0);

    setPanier(updatedPanier);
    
    const articlesFlat = updatedPanier.flatMap(item => 
      Array(item.quantite).fill({
        id: item.id,
        code: item.code,
        deposantCode: item.deposantCode,
        deposantNom: item.deposantNom,
        prix: item.prix,
        taille: item.taille,
        sexe: item.sexe,
      })
    );
    
    await AsyncStorage.setItem('panier_temporaire', JSON.stringify(articlesFlat));
  };

  const removeFromPanier = async (articleCode: string) => {
    const updatedPanier = panier.filter(item => item.code !== articleCode);
    setPanier(updatedPanier);
    
    const articlesFlat = updatedPanier.flatMap(item => 
      Array(item.quantite).fill({
        id: item.id,
        code: item.code,
        deposantCode: item.deposantCode,
        deposantNom: item.deposantNom,
        prix: item.prix,
        taille: item.taille,
        sexe: item.sexe,
      })
    );
    
    await AsyncStorage.setItem('panier_temporaire', JSON.stringify(articlesFlat));
  };

  const clearPanier = async () => {
    setPanier([]);
    await AsyncStorage.removeItem('panier_temporaire');
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission refusée', 'L\'accès à la caméra est nécessaire pour scanner les QR codes');
        return;
      }
    }
    setScannerVisible(true);
  };

  const handleQRCodeScanned = async (data: string) => {
    try {
      setScannerVisible(false);
      
      const stored = await AsyncStorage.getItem('articles');
      if (!stored) {
        Alert.alert('Erreur', 'Aucun article trouvé');
        return;
      }
      
      const articles = JSON.parse(stored);
      const article = articles.find((a: Article) => a.code === data.trim());
      
      if (!article) {
        Alert.alert('Article non trouvé', `Aucun article avec le code: ${data}`);
        return;
      }
      
      if (article.vendu) {
        Alert.alert('Article déjà vendu', 'Cet article a déjà été vendu');
        return;
      }
      
      const panierTemp = await AsyncStorage.getItem('panier_temporaire');
      const panierList = panierTemp ? JSON.parse(panierTemp) : [];
      panierList.push(article);
      await AsyncStorage.setItem('panier_temporaire', JSON.stringify(panierList));
      
      loadPanier();
      
      Alert.alert(
        'Article ajouté', 
        `${article.code} ajouté au panier\n${article.taille} - ${article.sexe} - ${article.prix}€`
      );
      
    } catch (error) {
      console.error('Erreur scan QR:', error);
      Alert.alert('Erreur', 'Impossible de traiter le QR code');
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
            Pointez vers le QR code de l'article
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

  const generateTicketNumber = () => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const timeStr = date.toTimeString().slice(0, 8).replace(/:/g, '');
    return `T${dateStr}${timeStr}`;
  };

  const processVente = async () => {
    if (panier.length === 0) {
      Alert.alert('Erreur', 'Le panier est vide');
      return;
    }

    try {
      const newTicketNumber = generateTicketNumber();
      const newVente: Vente = {
        id: Date.now().toString(),
        articles: [...panier],
        total: total,
        date: new Date().toISOString(),
        ticketNumber: newTicketNumber,
      };

      const ventes = await AsyncStorage.getItem('ventes');
      const ventesList = ventes ? JSON.parse(ventes) : [];
      ventesList.push(newVente);
      await AsyncStorage.setItem('ventes', JSON.stringify(ventesList));

      const articles = await AsyncStorage.getItem('articles');
      const articlesList = articles ? JSON.parse(articles) : [];
      const updatedArticles = articlesList.map((article: any) => {
        const panierItem = panier.find(item => item.code === article.code);
        if (panierItem) {
          return { ...article, vendu: true, dateVente: new Date().toISOString() };
        }
        return article;
      });
      await AsyncStorage.setItem('articles', JSON.stringify(updatedArticles));

      await clearPanier();
      loadVentes();
      setModalVisible(false);

      Alert.alert(
        'Vente validée',
        `Ticket: ${newTicketNumber}\nTotal: ${total.toFixed(2)}€`
      );

    } catch (error) {
      Alert.alert('Erreur', 'Impossible de traiter la vente');
    }
  };

  const openModal = () => {
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const PanierItem = ({ item }: { item: PanierItem }) => (
    <View style={styles.panierItem}>
      <View style={styles.panierItemInfo}>
        <Text style={styles.panierItemCode}>{item.code}</Text>
        <Text style={styles.panierItemDetails}>
          {item.taille} - {item.sexe} - {item.deposantCode}
        </Text>
        <Text style={styles.panierItemPrice}>{item.prix}€</Text>
      </View>
      
      <View style={styles.panierItemControls}>
        <TouchableOpacity
          style={styles.quantityButton}
          onPress={() => updateQuantity(item.code, -1)}
        >
          <Minus size={16} color="#6B7280" />
        </TouchableOpacity>
        
        <Text style={styles.quantityText}>{item.quantite}</Text>
        
        <TouchableOpacity
          style={styles.quantityButton}
          onPress={() => updateQuantity(item.code, 1)}
        >
          <Plus size={16} color="#6B7280" />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeFromPanier(item.code)}
        >
          <Trash2 size={16} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  const VenteCard = ({ vente }: { vente: Vente }) => (
    <View style={styles.venteCard}>
      <View style={styles.venteHeader}>
        <View>
          <Text style={styles.venteTicket}>{vente.ticketNumber}</Text>
          <Text style={styles.venteDate}>
            {new Date(vente.date).toLocaleDateString()} à {new Date(vente.date).toLocaleTimeString()}
          </Text>
        </View>
        <Text style={styles.venteTotal}>{vente.total.toFixed(2)}€</Text>
      </View>
      
      <Text style={styles.venteArticles}>
        {vente.articles.length} article{vente.articles.length > 1 ? 's' : ''}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ventes</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.addButton}
            onPress={openModal}
          >
            <Plus size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {ventes.length === 0 ? (
          <View style={styles.emptyState}>
            <Receipt size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Aucune vente</Text>
            <Text style={styles.emptySubtitle}>
              Commencez par créer votre première vente
            </Text>
          </View>
        ) : (
          ventes.map((vente) => (
            <VenteCard key={vente.id} vente={vente} />
          ))
        )}
      </ScrollView>

      {/* Modal Nouvelle Vente */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nouvelle vente</Text>
              <TouchableOpacity
                style={styles.scanButton}
                onPress={openScanner}
              >
                <QrCode size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.totalContainer}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalAmount}>{total.toFixed(2)}€</Text>
            </View>

            <ScrollView style={styles.panierScrollView}>
              {panier.length === 0 ? (
                <View style={styles.emptyPanier}>
                  <ShoppingCart size={48} color="#D1D5DB" />
                  <Text style={styles.emptyPanierText}>Panier vide</Text>
                  <Text style={styles.emptyPanierSubtext}>
                    Scannez des articles pour les ajouter
                  </Text>
                </View>
              ) : (
                panier.map((item) => (
                  <PanierItem key={item.code} item={item} />
                ))
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              
              {panier.length > 0 && (
                <TouchableOpacity
                  style={styles.validateButton}
                  onPress={processVente}
                >
                  <Text style={styles.validateButtonText}>Valider</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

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
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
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
  scrollView: {
    flex: 1,
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#D1D5DB',
    textAlign: 'center',
    marginTop: 8,
  },
  venteCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  venteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  venteTicket: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  venteDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  venteTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  venteArticles: {
    fontSize: 14,
    color: '#6B7280',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '95%',
    maxWidth: 500,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 24,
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
  },
  totalContainer: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
  },
  totalAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#10B981',
  },
  panierScrollView: {
    maxHeight: 300,
    marginBottom: 20,
  },
  emptyPanier: {
    alignItems: 'center',
    padding: 40,
  },
  emptyPanierText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 12,
  },
  emptyPanierSubtext: {
    fontSize: 14,
    color: '#D1D5DB',
    marginTop: 4,
    textAlign: 'center',
  },
  panierItem: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  panierItemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    minWidth: 24,
    textAlign: 'center',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  validateButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  validateButtonText: {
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