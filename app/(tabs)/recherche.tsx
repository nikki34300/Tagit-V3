import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  SafeAreaView,
  Modal,
  Alert,
} from 'react-native';
import { Search, Filter, Package, User, MapPin, Camera, X, QrCode } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { DatabaseService } from '@/services/database';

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
}

export default function RechercheScreen() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [filteredArticles, setFilteredArticles] = useState<Article[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    taille: '',
    sexe: '',
    prixMin: '',
    prixMax: '',
    vendu: 'tous',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [searchByPhoto, setSearchByPhoto] = useState(false);
  const [qrScannerVisible, setQrScannerVisible] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [articleDetailVisible, setArticleDetailVisible] = useState(false);

  useEffect(() => {
    loadArticles();
  }, []);

  useEffect(() => {
    console.log('Applying filters - Articles:', articles.length, 'Query:', searchQuery, 'Filters:', filters);
    applyFilters();
  }, [searchQuery, filters, articles]);

  const loadArticles = async () => {
    try {
      const articlesList = await DatabaseService.getArticles();
      console.log('Articles chargés:', articlesList.length);
      setArticles(articlesList);
    } catch (error) {
      console.error('Erreur chargement articles:', error);
    }
  };

  const applyFilters = () => {
    let filtered = articles;

    // Recherche textuelle multi-termes
    if (searchQuery) {
      // Diviser la recherche par virgules et nettoyer les espaces
      const searchTerms = searchQuery
        .split(',')
        .map(term => term.trim().toLowerCase())
        .filter(term => term.length > 0);
      
      console.log('Termes de recherche:', searchTerms);
      
      filtered = filtered.filter(article =>
        // L'article doit correspondre à TOUS les termes de recherche
        searchTerms.every(term => {
          const articleText = [
            article.code,
            article.deposantCode,
            article.deposantNom,
            article.taille,
            article.sexe,
            article.emplacement || ''
          ].join(' ').toLowerCase();
          
          return articleText.includes(term);
        })
      );
    }

    // Filtres
    if (filters.taille) {
      filtered = filtered.filter(article => article.taille.toLowerCase() === filters.taille.toLowerCase());
    }

    if (filters.sexe) {
      filtered = filtered.filter(article => article.sexe.toLowerCase() === filters.sexe.toLowerCase());
    }

    if (filters.prixMin) {
      filtered = filtered.filter(article => article.prix >= parseFloat(filters.prixMin));
    }

    if (filters.prixMax) {
      filtered = filtered.filter(article => article.prix <= parseFloat(filters.prixMax));
    }

    if (filters.vendu !== 'tous') {
      filtered = filtered.filter(article => 
        filters.vendu === 'vendu' ? article.vendu : !article.vendu
      );
    }

    setFilteredArticles(filtered);
  };

  const resetFilters = () => {
    setFilters({
      taille: '',
      sexe: '',
      prixMin: '',
      prixMax: '',
      vendu: 'tous',
    });
    setSearchQuery('');
    setSearchByPhoto(false);
  };

  const getUniqueValues = (key: keyof Article) => {
    const values = articles.map(article => article[key] as string).filter(Boolean);
    return [...new Set(values)].sort();
  };

  const openCamera = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission refusée', 'L\'accès à la caméra est nécessaire pour la recherche par photo');
        return;
      }
    }
    setCameraVisible(true);
  };

  const capturePhotoForSearch = async () => {
    const availableArticles = articles.filter(a => !a.vendu);
    if (availableArticles.length === 0) {
      Alert.alert('Aucun article', 'Aucun article disponible pour la recherche');
      setCameraVisible(false);
      return;
    }

    // Simulation de recherche par photo
    const randomMatch = availableArticles[Math.floor(Math.random() * availableArticles.length)];
    
    setCameraVisible(false);
    setSearchByPhoto(true);
    setSearchQuery(randomMatch.code);
    
    Alert.alert(
      'Recherche par photo', 
      `Article trouvé: ${randomMatch.code}\n${randomMatch.taille} - ${randomMatch.sexe} - ${randomMatch.prix}€`,
      [
        { text: 'OK' }
      ]
    );
  };

  const openQRScanner = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission refusée', 'L\'accès à la caméra est nécessaire pour scanner les QR codes');
        return;
      }
    }
    setQrScannerVisible(true);
  };

  const handleQRCodeScanned = async (data: string) => {
    try {
      setQrScannerVisible(false);
      
      // Rechercher l'article avec ce code
      const article = articles.find(a => a.code === data.trim());
      
      if (!article) {
        Alert.alert('Article non trouvé', `Aucun article avec le code: ${data}`);
        return;
      }
      
      // Mettre à jour la recherche avec le code scanné
      setSearchQuery(data.trim());
      setSearchByPhoto(false);
      
      Alert.alert(
        'Article trouvé', 
        `${article.code}\n${article.taille} - ${article.sexe} - ${article.prix}€\nStatut: ${article.vendu ? 'VENDU' : 'DISPONIBLE'}`,
        [{ text: 'OK' }]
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
    >
      <View style={styles.cameraOverlay}>
        <TouchableOpacity
          style={styles.closeCamera}
          onPress={() => setCameraVisible(false)}
        >
          <X size={24} color="#FFFFFF" />
        </TouchableOpacity>
        
        <View style={styles.searchInstruction}>
          <Text style={styles.searchInstructionText}>
            Pointez vers un article similaire à celui que vous recherchez
          </Text>
        </View>
        
        <TouchableOpacity
          style={styles.captureButton}
          onPress={capturePhotoForSearch}
        >
          <View style={styles.captureButtonInner} />
        </TouchableOpacity>
      </View>
    </CameraView>
  );

  const QRScannerComponent = () => (
    <CameraView
      style={styles.camera}
      facing="back"
      onBarcodeScanned={({ data }) => handleQRCodeScanned(data)}
    >
      <View style={styles.cameraOverlay}>
        <TouchableOpacity
          style={styles.closeCamera}
          onPress={() => setQrScannerVisible(false)}
        >
          <X size={24} color="#FFFFFF" />
        </TouchableOpacity>
        
        <View style={styles.scanInstruction}>
          <Text style={styles.scanInstructionText}>
            Pointez vers le QR code de l'article à rechercher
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

  const openArticleDetail = (article: Article) => {
    setSelectedArticle(article);
    setArticleDetailVisible(true);
  };

  const closeArticleDetail = () => {
    setSelectedArticle(null);
    setArticleDetailVisible(false);
  };

  const FilterButton = ({ 
    label, 
    value, 
    onPress, 
    active 
  }: {
    label: string;
    value: string;
    onPress: () => void;
    active: boolean;
  }) => (
    <TouchableOpacity
      style={[styles.filterButton, active && styles.filterButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.filterButtonText, active && styles.filterButtonTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const ArticleCard = ({ article }: { article: Article }) => (
    <TouchableOpacity 
      style={[styles.articleCard, article.vendu && styles.articleVendu]}
      onPress={() => openArticleDetail(article)}
    >
      <Image source={{ uri: article.photo }} style={styles.articleImage} />
      <View style={styles.articleInfo}>
        <View style={styles.articleHeader}>
          <Text style={styles.articleCode}>{article.code}</Text>
          <Text style={[styles.articlePrice, article.vendu && styles.articlePriceVendu]}>
            {article.prix}€
          </Text>
        </View>
        
        <View style={styles.articleDetails}>
          <Text style={styles.articleTaille}>{article.taille}</Text>
          <Text style={styles.articleSexe}>{article.sexe}</Text>
        </View>

        <View style={styles.articleDeposant}>
          <User size={16} color="#6B7280" />
          <Text style={styles.articleDeposantText}>
            {article.deposantCode} - {article.deposantNom}
          </Text>
        </View>

        {article.emplacement && (
          <View style={styles.articleEmplacement}>
            <MapPin size={16} color="#6B7280" />
            <Text style={styles.articleEmplacementText}>{article.emplacement}</Text>
          </View>
        )}

        {article.vendu && (
          <View style={styles.venduBadge}>
            <Text style={styles.venduText}>VENDU</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Rechercher</Text>
        <TouchableOpacity 
          style={styles.filterToggle}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Filter size={24} color={showFilters ? '#3B82F6' : '#6B7280'} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="fille,3 mois,NIA2 (séparez par des virgules)"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchByPhoto && (
            <View style={styles.photoSearchBadge}>
              <Camera size={16} color="#3B82F6" />
              <Text style={styles.photoSearchText}>Photo</Text>
            </View>
          )}
        </View>
        <TouchableOpacity 
          style={styles.cameraButton}
          onPress={openCamera}
        >
          <Camera size={24} color="#3B82F6" />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.qrButton}
          onPress={openQRScanner}
        >
          <QrCode size={24} color="#10B981" />
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={styles.filtersContainer}>
          <Text style={styles.filtersTitle}>Filtres</Text>
          
          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Taille</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.filterRow}>
                {getUniqueValues('taille').map(taille => (
                  <FilterButton
                    key={taille}
                    label={taille}
                    value={taille}
                    active={filters.taille === taille}
                    onPress={() => setFilters({ ...filters, taille: filters.taille === taille ? '' : taille })}
                  />
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Sexe</Text>
            <View style={styles.filterRow}>
              {getUniqueValues('sexe').map(sexe => (
                <FilterButton
                  key={sexe}
                  label={sexe}
                  value={sexe}
                  active={filters.sexe === sexe}
                  onPress={() => setFilters({ ...filters, sexe: filters.sexe === sexe ? '' : sexe })}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Prix</Text>
            <View style={styles.priceFilters}>
              <TextInput
                style={styles.priceInput}
                placeholder="Min"
                value={filters.prixMin}
                onChangeText={(text) => setFilters({ ...filters, prixMin: text })}
                keyboardType="numeric"
              />
              <Text style={styles.priceSeparator}>à</Text>
              <TextInput
                style={styles.priceInput}
                placeholder="Max"
                value={filters.prixMax}
                onChangeText={(text) => setFilters({ ...filters, prixMax: text })}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.filterSection}>
            <Text style={styles.filterLabel}>Statut</Text>
            <View style={styles.filterRow}>
              {[
                { label: 'Tous', value: 'tous' },
                { label: 'Disponible', value: 'disponible' },
                { label: 'Vendu', value: 'vendu' },
              ].map(status => (
                <FilterButton
                  key={status.value}
                  label={status.label}
                  value={status.value}
                  active={filters.vendu === status.value}
                  onPress={() => setFilters({ ...filters, vendu: status.value })}
                />
              ))}
            </View>
          </View>

          <TouchableOpacity style={styles.resetButton} onPress={resetFilters}>
            <Text style={styles.resetButtonText}>Réinitialiser les filtres</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {filteredArticles.length} résultat{filteredArticles.length > 1 ? 's' : ''} sur {articles.length} article{articles.length > 1 ? 's' : ''}
          {searchQuery && (
            <Text style={styles.searchTermsInfo}>
              {'\n'}Recherche: "{searchQuery}"
            </Text>
          )}
        </Text>
      </View>

      <ScrollView style={styles.scrollView}>
        {filteredArticles.length === 0 ? (
          <View style={styles.emptyState}>
            <Package size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Aucun article trouvé</Text>
            <Text style={styles.emptySubtitle}>
              Modifiez vos critères de recherche
            </Text>
          </View>
        ) : (
          filteredArticles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))
        )}
      </ScrollView>

      {/* Modal Caméra pour recherche */}
      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
      >
        <View style={styles.cameraContainer}>
          <CameraComponent />
        </View>
      </Modal>

      {/* Modal Scanner QR */}
      <Modal
        visible={qrScannerVisible}
        animationType="slide"
        onRequestClose={() => setQrScannerVisible(false)}
      >
        <View style={styles.cameraContainer}>
          <QRScannerComponent />
        </View>
      </Modal>

      {/* Modal Détail Article */}
      <Modal
        visible={articleDetailVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeArticleDetail}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.articleDetailModal}>
            {selectedArticle && (
              <>
                <View style={styles.articleDetailHeader}>
                  <Text style={styles.articleDetailTitle}>Détail de l'article</Text>
                  <TouchableOpacity
                    style={styles.closeDetailButton}
                    onPress={closeArticleDetail}
                  >
                    <X size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.articleDetailContent} showsVerticalScrollIndicator={false}>
                  {/* Photo de l'article */}
                  <View style={styles.articlePhotoContainer}>
                    <Image 
                      source={{ uri: selectedArticle.photo }} 
                      style={styles.articleDetailPhoto}
                      resizeMode="cover"
                    />
                    {selectedArticle.vendu && (
                      <View style={styles.venduOverlay}>
                        <Text style={styles.venduOverlayText}>VENDU</Text>
                      </View>
                    )}
                  </View>

                  {/* Informations principales */}
                  <View style={styles.articleInfoSection}>
                    <View style={styles.articleCodePriceRow}>
                      <Text style={styles.articleDetailCode}>{selectedArticle.code}</Text>
                      <Text style={[
                        styles.articleDetailPrice,
                        selectedArticle.vendu && styles.articleDetailPriceVendu
                      ]}>
                        {selectedArticle.prix}€
                      </Text>
                    </View>

                    <View style={styles.articleTagsRow}>
                      <View style={styles.articleTag}>
                        <Text style={styles.articleTagText}>{selectedArticle.taille}</Text>
                      </View>
                      <View style={styles.articleTag}>
                        <Text style={styles.articleTagText}>{selectedArticle.sexe}</Text>
                      </View>
                      <View style={[
                        styles.articleTag,
                        selectedArticle.vendu ? styles.articleTagVendu : styles.articleTagDisponible
                      ]}>
                        <Text style={[
                          styles.articleTagText,
                          selectedArticle.vendu ? styles.articleTagTextVendu : styles.articleTagTextDisponible
                        ]}>
                          {selectedArticle.vendu ? 'VENDU' : 'DISPONIBLE'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Informations du déposant */}
                  <View style={styles.deposantSection}>
                    <Text style={styles.sectionTitle}>Déposant</Text>
                    <View style={styles.deposantInfo}>
                      <View style={styles.deposantRow}>
                        <User size={20} color="#6B7280" />
                        <Text style={styles.deposantText}>{selectedArticle.deposantNom}</Text>
                      </View>
                      <View style={styles.deposantRow}>
                        <Package size={20} color="#6B7280" />
                        <Text style={styles.deposantText}>Code: {selectedArticle.deposantCode}</Text>
                      </View>
                      {selectedArticle.emplacement && (
                        <View style={styles.deposantRow}>
                          <MapPin size={20} color="#6B7280" />
                          <Text style={styles.deposantText}>Emplacement: {selectedArticle.emplacement}</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Informations supplémentaires */}
                  <View style={styles.additionalInfoSection}>
                    <Text style={styles.sectionTitle}>Informations</Text>
                    <View style={styles.infoGrid}>
                      <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Date de création</Text>
                        <Text style={styles.infoValue}>
                          {new Date(selectedArticle.dateCreation).toLocaleDateString('fr-FR')}
                        </Text>
                      </View>
                      {selectedArticle.vendu && selectedArticle.dateVente && (
                        <View style={styles.infoItem}>
                          <Text style={styles.infoLabel}>Date de vente</Text>
                          <Text style={styles.infoValue}>
                            {new Date(selectedArticle.dateVente).toLocaleDateString('fr-FR')}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.articleDetailActions}>
                  <TouchableOpacity
                    style={styles.closeButton}
                    onPress={closeArticleDetail}
                  >
                    <Text style={styles.closeButtonText}>Fermer</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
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
  filterToggle: {
    padding: 8,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
    color: '#1F2937',
  },
  photoSearchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF4FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
    gap: 4,
  },
  photoSearchText: {
    fontSize: 12,
    color: '#3B82F6',
    fontWeight: '500',
  },
  cameraButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF4FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  qrButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#10B981',
    marginLeft: 8,
  },
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filtersTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  priceFilters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priceInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
    fontSize: 16,
  },
  priceSeparator: {
    fontSize: 16,
    color: '#6B7280',
  },
  resetButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#EF4444',
    borderRadius: 8,
  },
  resetButtonText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  resultsHeader: {
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  resultsCount: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  searchTermsInfo: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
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
  articleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  articleVendu: {
    opacity: 0.6,
  },
  articleImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  articleInfo: {
    flex: 1,
    marginLeft: 16,
    position: 'relative',
  },
  articleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  articleCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  articlePrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
  },
  articlePriceVendu: {
    textDecorationLine: 'line-through',
    color: '#9CA3AF',
  },
  articleDetails: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  articleTaille: {
    fontSize: 14,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  articleSexe: {
    fontSize: 14,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  articleDeposant: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  articleDeposantText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
  },
  articleEmplacement: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  articleEmplacementText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
  },
  venduBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  venduText: {
    fontSize: 10,
    fontWeight: 'bold',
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
  searchInstruction: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginHorizontal: 20,
  },
  searchInstructionText: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(59,130,246,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  articleDetailModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '95%',
    maxWidth: 500,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  articleDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  articleDetailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  closeDetailButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  articleDetailContent: {
    flex: 1,
  },
  articlePhotoContainer: {
    position: 'relative',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F9FAFB',
  },
  articleDetailPhoto: {
    width: 250,
    height: 250,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
  },
  venduOverlay: {
    position: 'absolute',
    top: 30,
    right: 30,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  venduOverlayText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  articleInfoSection: {
    padding: 20,
  },
  articleCodePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  articleDetailCode: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  articleDetailPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#10B981',
  },
  articleDetailPriceVendu: {
    textDecorationLine: 'line-through',
    color: '#9CA3AF',
  },
  articleTagsRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  articleTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  articleTagDisponible: {
    backgroundColor: '#ECFDF5',
  },
  articleTagVendu: {
    backgroundColor: '#FEF2F2',
  },
  articleTagText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  articleTagTextDisponible: {
    color: '#10B981',
  },
  articleTagTextVendu: {
    color: '#EF4444',
  },
  deposantSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  deposantInfo: {
    gap: 12,
  },
  deposantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deposantText: {
    fontSize: 16,
    color: '#374151',
  },
  additionalInfoSection: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  infoGrid: {
    gap: 12,
  },
  infoItem: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  articleDetailActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  closeButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});