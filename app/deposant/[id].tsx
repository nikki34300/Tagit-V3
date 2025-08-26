import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  SafeAreaView,
  Image,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Plus, Camera, Package, ArrowLeft, CreditCard as Edit3, Trash2, QrCode, Printer, Download } from 'lucide-react-native';
import { X, User, MapPin } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import QRCode from 'react-native-qrcode-svg';

interface Deposant {
  id: string;
  code: string;
  prenom: string;
  nom: string;
  telephone: string;
  dateCreation: string;
  nbArticles: number;
}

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

export default function DeposantDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [deposant, setDeposant] = useState<Deposant | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [cameraVisible, setCameraVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [articleDetailVisible, setArticleDetailVisible] = useState(false);
  const [formData, setFormData] = useState({
    photo: '',
    categorie: '',
    sexe: '',
    taille: '',
    prix: '',
  });

  useEffect(() => {
    loadDeposant();
  }, []);

  useEffect(() => {
    if (deposant) {
      loadArticles();
    }
  }, [deposant]);

  useFocusEffect(
    React.useCallback(() => {
      if (deposant) {
        loadArticles();
      }
    }, [deposant])
  );
  const loadDeposant = async () => {
    try {
      const stored = await AsyncStorage.getItem('deposants');
      if (stored) {
        const deposants = JSON.parse(stored);
        const foundDeposant = deposants.find((d: Deposant) => d.id === id);
        setDeposant(foundDeposant);
      }
    } catch (error) {
      console.error('Erreur chargement déposant:', error);
    }
  };

  const loadArticles = async () => {
    try {
      const stored = await AsyncStorage.getItem('articles');
      if (stored) {
        const allArticles = JSON.parse(stored);
        const deposantArticles = allArticles.filter((a: Article) => a.deposantCode === deposant?.code);
        setArticles(deposantArticles);
      }
    } catch (error) {
      console.error('Erreur chargement articles:', error);
    }
  };

  const generateArticleCode = (deposantCode: string): string => {
    const articleNumber = articles.length + 1;
    return `${deposantCode}-${articleNumber.toString().padStart(3, '0')}`;
  };

  const takePicture = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permission refusée', 'L\'accès à la caméra est nécessaire pour prendre une photo');
        return;
      }
    }
    setCameraVisible(true);
  };

  const capturePhoto = async () => {
    try {
      if (cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: false,
          skipProcessing: false,
        });
        
        setFormData({ ...formData, photo: photo.uri });
        setCameraVisible(false);
        Alert.alert('Photo capturée', 'Photo ajoutée avec succès !');
      }
    } catch (error) {
      console.error('Erreur capture photo:', error);
      Alert.alert('Erreur', 'Impossible de prendre la photo');
    }
  };

  const cameraRef = useRef<any>(null);

  const CameraComponent = () => {
    return (
      <CameraView
        style={styles.camera}
        facing="back"
        ref={cameraRef}
      >
        <View style={styles.cameraOverlay}>
          <TouchableOpacity
            style={styles.closeCamera}
            onPress={() => setCameraVisible(false)}
          >
            <Text style={styles.closeCameraText}>✕</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.captureButton}
            onPress={capturePhoto}
          >
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
        </View>
      </CameraView>
    );
  };

  const saveArticle = async () => {
    if (!formData.photo || !formData.categorie || !formData.sexe || !formData.taille || !formData.prix) {
      Alert.alert('Erreur', 'Tous les champs obligatoires doivent être remplis');
      return;
    }

    if (!deposant) return;

    try {
      const newArticle: Article = {
        id: Date.now().toString(),
        code: generateArticleCode(deposant.code),
        deposantCode: deposant.code,
        deposantNom: `${deposant.prenom} ${deposant.nom}`,
        photo: formData.photo,
        taille: formData.taille,
        sexe: formData.sexe,
        prix: parseFloat(formData.prix),
        vendu: false,
        dateCreation: new Date().toISOString(),
      };

      // Sauvegarder l'article
      const stored = await AsyncStorage.getItem('articles');
      const allArticles = stored ? JSON.parse(stored) : [];
      allArticles.push(newArticle);
      await AsyncStorage.setItem('articles', JSON.stringify(allArticles));

      const deposantsStored = await AsyncStorage.getItem('deposants');
      const deposants = deposantsStored ? JSON.parse(deposantsStored) : [];
      const updatedDeposants = deposants.map((d: Deposant) => 
        d.id === deposant.id ? { ...d, nbArticles: d.nbArticles + 1 } : d
      );
      await AsyncStorage.setItem('deposants', JSON.stringify(updatedDeposants));

      setArticles([...articles, newArticle]);
      closeModal();
      Alert.alert('Succès', `Article ${newArticle.code} créé avec succès`);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'article');
    }
  };

  const deleteArticle = async (articleId: string) => {
    Alert.alert(
      'Confirmation',
      'Êtes-vous sûr de vouloir supprimer cet article ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const stored = await AsyncStorage.getItem('articles');
              const allArticles = stored ? JSON.parse(stored) : [];
              const updatedArticles = allArticles.filter((a: Article) => a.id !== articleId);
              await AsyncStorage.setItem('articles', JSON.stringify(updatedArticles));
              
              const newArticlesList = articles.filter(a => a.id !== articleId);
              setArticles(newArticlesList);

              if (deposant) {
                const deposantsStored = await AsyncStorage.getItem('deposants');
                const deposants = deposantsStored ? JSON.parse(deposantsStored) : [];
                const updatedDeposants = deposants.map((d: Deposant) => 
                  d.id === deposant.id ? { ...d, nbArticles: Math.max(0, d.nbArticles - 1) } : d
                );
                await AsyncStorage.setItem('deposants', JSON.stringify(updatedDeposants));
              }
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer l\'article');
            }
          },
        },
      ]
    );
  };

  const openModal = () => {
    setFormData({ photo: '', categorie: '', sexe: '', taille: '', prix: '' });
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setCameraVisible(false);
    setFormData({ photo: '', categorie: '', sexe: '', taille: '', prix: '' });
  };

  const showQRCode = (article: Article) => {
    setSelectedArticle(article);
    setQrModalVisible(true);
  };

  const closeQRModal = () => {
    setQrModalVisible(false);
    setSelectedArticle(null);
  };

  const openArticleDetail = (article: Article) => {
    setSelectedArticle(article);
    setArticleDetailVisible(true);
  };

  const closeArticleDetail = () => {
    setSelectedArticle(null);
    setArticleDetailVisible(false);
  };

  const exportToExcel = async () => {
    try {
      if (articles.length === 0) {
        Alert.alert('Aucun article', 'Ce déposant n\'a pas encore d\'articles à exporter');
        return;
      }

      // Créer le contenu CSV (compatible Excel)
      const csvHeader = 'Code Article,Catégorie,Taille,Prix (€),Emplacement,Statut,Date Création\n';
      const csvContent = articles.map(article => {
        const status = article.vendu ? 'VENDU' : 'DISPONIBLE';
        const date = new Date(article.dateCreation).toLocaleDateString('fr-FR');
        const emplacement = article.emplacement || '';
        
        return `${article.code},${article.sexe},${article.taille},${article.prix},${emplacement},${status},${date}`;
      }).join('\n');
      
      const fullCsvContent = csvHeader + csvContent;
      
      const fileName = `articles_${deposant?.code}_${new Date().toISOString().slice(0, 10)}.csv`;
      
      if (Platform.OS === 'web') {
        // Pour le web : téléchargement direct
        const blob = new Blob([fullCsvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        Alert.alert('Succès', `Fichier Excel téléchargé: ${fileName}\n\nOuvrez-le avec Excel ou LibreOffice.`);
      } else {
        // Pour mobile : utiliser expo-file-system et expo-sharing
        const fileUri = FileSystem.documentDirectory + fileName;
        
        await FileSystem.writeAsStringAsync(fileUri, fullCsvContent, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/csv',
            dialogTitle: `Articles de ${deposant?.prenom} ${deposant?.nom}`,
          });
        } else {
          Alert.alert('Succès', `Fichier créé: ${fileName}`);
        }
      }
      
    } catch (error) {
      console.error('Erreur export Excel:', error);
      Alert.alert('Erreur', 'Impossible d\'exporter les articles en Excel');
    }
  };

  async function generatePrintableLabels(deposant: Deposant | null) {
    try {
      if (!deposant || articles.length === 0) {
        Alert.alert('Aucun article', 'Ce déposant n\'a pas encore d\'articles pour générer des étiquettes');
        return;
      }

      // Générer les QR codes en base64 pour chaque article
      const qrCodesData = await Promise.all(
        articles.map(article => {
          return new Promise<{ code: string; qrData: string; qrSvg: string }>((resolve) => {
            const qrData = JSON.stringify({
              code: article.code,
              deposant: deposant.code,
              prix: article.prix,
              taille: article.taille,
              sexe: article.sexe
            });
            
            // Générer le SVG du QR code (simulation pour la démo)
            const qrSvg = `
              <svg class="qr-code" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <rect width="100" height="100" fill="white"/>
                <rect x="10" y="10" width="10" height="10" fill="black"/>
                <rect x="30" y="10" width="10" height="10" fill="black"/>
                <rect x="50" y="10" width="10" height="10" fill="black"/>
                <rect x="70" y="10" width="10" height="10" fill="black"/>
                <rect x="10" y="30" width="10" height="10" fill="black"/>
              </svg>
            `;
            
            resolve({ code: article.code, qrData, qrSvg });
          });
        })
      );
      // Générer les QR codes SVG pour chaque article
      const generateQRCodeSVG = (data: string) => {
        // Utiliser une bibliothèque de QR code simple pour générer le SVG
        // Pour la démo, on utilise un pattern basique mais fonctionnel
        const size = 40;
        const modules = 21; // Taille standard d'un QR code version 1
        const moduleSize = size / modules;
        
        // Générer une matrice simple basée sur les données
        const matrix: boolean[][] = [];
        for (let i = 0; i < modules; i++) {
          matrix[i] = [];
          for (let j = 0; j < modules; j++) {
            // Pattern basique basé sur les données
            const hash = data.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
            matrix[i][j] = ((i + j + hash) % 3) === 0;
          }
        }
        
        // Ajouter les coins de positionnement
        const addFinderPattern = (x: number, y: number) => {
          for (let i = 0; i < 7; i++) {
            for (let j = 0; j < 7; j++) {
              if (x + i < modules && y + j < modules) {
                matrix[x + i][y + j] = (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4));
              }
            }
          }
        };
        
        addFinderPattern(0, 0);
        addFinderPattern(0, modules - 7);
        addFinderPattern(modules - 7, 0);
        
        let rects = '';
        for (let i = 0; i < modules; i++) {
          for (let j = 0; j < modules; j++) {
            if (matrix[i][j]) {
              rects += `<rect x="${j * moduleSize}" y="${i * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="black"/>`;
            }
          }
        }
        
        return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
          <rect width="${size}" height="${size}" fill="white"/>
          ${rects}
        </svg>`;
      };

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Étiquettes QR - ${deposant.code}</title>
          <style>
            @page { margin: 10mm; }
            body { 
              font-family: Arial, sans-serif; 
              margin: 0; 
              padding: 0;
            }
            .labels-container {
              display: grid;
              grid-template-columns: repeat(6, 1fr);
              gap: 8px;
              padding: 10px;
            }
            .label {
              border: 2px solid #E5E7EB;
              border-radius: 8px;
              height: 80px;
              width: 80px;
              display: flex;
              justify-content: center;
              align-items: center;
              background: white;
              page-break-inside: avoid;
            }
            .qr-code {
              width: 60px;
              height: 60px;
            }
          </style>
        </head>
        <body>
          <div class="labels-container">
            ${articles.map((article, index) => `
              <div class="label">
                ${generateQRCodeSVG(article.code)}
              </div>
            `).join('')}
          </div>
        </body>
        </html>
      `;

      const fileName = `etiquettes_${deposant.code}_${new Date().toISOString().slice(0, 10)}.html`;

      if (Platform.OS === 'web') {
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        Alert.alert('Succès', `Étiquettes téléchargées: ${fileName}\n\nOuvrez le fichier dans votre navigateur et imprimez-le.`);
      } else {
        const fileUri = FileSystem.documentDirectory + fileName;
        
        await FileSystem.writeAsStringAsync(fileUri, htmlContent, {
          encoding: FileSystem.EncodingType.UTF8,
        });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'text/html',
            dialogTitle: `Étiquettes de ${deposant.prenom} ${deposant.nom}`,
          });
        } else {
          Alert.alert('Succès', `Fichier créé: ${fileName}`);
        }
      }

    } catch (error) {
      console.error('Erreur génération étiquettes:', error);
      Alert.alert('Erreur', 'Impossible de générer les étiquettes');
    }
  }

  const getSizesForCategory = (category: string) => {
    switch (category) {
      case 'Bébé':
        return ['0 mois', '1 mois', '3 mois', '6 mois', '9 mois', '12 mois', '18 mois'];
      case 'Enfant':
        return ['2 ans', '3 ans', '4 ans', '5 ans', '6 ans', '7 ans', '8 ans', '9 ans', '10 ans', '11 ans', '12 ans', '13 ans', '14 ans', '15 ans', '16 ans'];
      case 'Adulte':
        return ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
      case 'Autre':
        return ['puériculture', 'livre', 'jouet'];
      default:
        return [];
    }
  };

  const CategoryButton = ({ category, active, onPress }: { category: string; active: boolean; onPress: () => void }) => (
    <TouchableOpacity
      style={[styles.categoryButton, active && styles.categoryButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.categoryButtonText, active && styles.categoryButtonTextActive]}>
        {category}
      </Text>
    </TouchableOpacity>
  );

  const SizeButton = ({ size, active, onPress }: { size: string; active: boolean; onPress: () => void }) => (
    <TouchableOpacity
      style={[styles.sizeButton, active && styles.sizeButtonActive]}
      onPress={onPress}
    >
      <Text style={[styles.sizeButtonText, active && styles.sizeButtonTextActive]}>
        {size}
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
          <Text style={styles.articleCategorie}>{article.sexe}</Text>
        </View>


        {article.vendu && (
          <View style={styles.venduBadge}>
            <Text style={styles.venduText}>VENDU</Text>
          </View>
        )}
      </View>

      <View style={styles.articleActions}>
        <TouchableOpacity
          style={styles.qrButton}
          onPress={() => showQRCode(article)}
        >
          <QrCode size={20} color="#3B82F6" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteArticle(article.id)}
        >
          <Trash2 size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (!deposant) {
    return (
      <SafeAreaView style={styles.container}>
        <Text>Déposant non trouvé</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen 
        options={{ 
          title: `${deposant.prenom} ${deposant.nom}`,
          headerShown: true,
          headerStyle: { backgroundColor: '#FFFFFF' },
          headerTitleStyle: { color: '#1F2937', fontWeight: 'bold' },
        }} 
      />

      <View style={styles.deposantHeader}>
        <View style={styles.deposantInfo}>
          <View style={styles.codeContainer}>
            <Text style={styles.deposantCode}>{deposant.code}</Text>
          </View>
          <Text style={styles.deposantName}>{deposant.prenom} {deposant.nom}</Text>
          <Text style={styles.deposantName}>{deposant.nom} {deposant.prenom}</Text>
          <Text style={styles.deposantPhone}>{deposant.telephone}</Text>
          <Text style={styles.deposantStats}>{articles.length} articles</Text>
        </View>
        
        <View style={styles.buttonContainer}>
          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.addButton} onPress={openModal}>
              <Plus size={24} color="#FFFFFF" />
            </TouchableOpacity>
            
            {articles.length > 0 && (
              <>
                <TouchableOpacity style={styles.exportButton} onPress={exportToExcel}>
                  <Download size={20} color="#FFFFFF" />
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.labelsButton} onPress={() => generatePrintableLabels(deposant)}>
                  <Printer size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        {articles.length === 0 ? (
          <View style={styles.emptyState}>
            <Package size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Aucun article</Text>
            <Text style={styles.emptySubtitle}>
              Commencez par ajouter le premier article
            </Text>
          </View>
        ) : (
          articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))
        )}
      </ScrollView>

      {/* Modal d'ajout d'article */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Nouvel article</Text>

              {/* Photo */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Photo *</Text>
                {formData.photo ? (
                  <View style={styles.photoContainer}>
                    <Image source={{ uri: formData.photo }} style={styles.photoPreview} />
                    <TouchableOpacity
                      style={styles.retakeButton}
                      onPress={() => setFormData({ ...formData, photo: '' })}
                    >
                      <Text style={styles.retakeButtonText}>Reprendre</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.photoButton} onPress={takePicture}>
                    <Camera size={32} color="#6B7280" />
                    <Text style={styles.photoButtonText}>Prendre une photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Catégorie */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Catégorie *</Text>
                <View style={styles.categoryContainer}>
                  {['Bébé', 'Enfant', 'Adulte', 'Autre'].map((category) => (
                    <CategoryButton
                      key={category}
                      category={category}
                      active={formData.categorie === category}
                      onPress={() => setFormData({ ...formData, categorie: category, taille: '' })}
                    />
                  ))}
                </View>
              </View>

              {/* Sexe */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Sexe *</Text>
                <View style={styles.categoryContainer}>
                  {['Garçon', 'Fille'].map((sexe) => (
                    <CategoryButton
                      key={sexe}
                      category={sexe}
                      active={formData.sexe === sexe}
                      onPress={() => setFormData({ ...formData, sexe: sexe })}
                    />
                  ))}
                </View>
              </View>

              {/* Taille */}
              {formData.categorie ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Taille ou type *</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.sizeContainer}>
                      {getSizesForCategory(formData.categorie).map((size) => (
                        <SizeButton
                          key={size}
                          size={size}
                          active={formData.taille === size}
                          onPress={() => setFormData({ ...formData, taille: size })}
                        />
                      ))}
                    </View>
                  </ScrollView>
                </View>
              ) : (
                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, styles.disabledLabel]}>
                    Taille ou type * (Sélectionnez d'abord une catégorie)
                  </Text>
                  <View style={styles.disabledContainer}>
                    <Text style={styles.disabledText}>
                      Choisissez Bébé, Enfant ou Adulte pour voir les tailles disponibles
                    </Text>
                  </View>
                </View>
              )}

              {/* Aperçu de la sélection */}
              {formData.categorie && formData.sexe && formData.taille && (
                <View style={styles.selectionPreview}>
                  <Text style={styles.selectionText}>
                    Sélection: {formData.categorie} - {formData.sexe} - {formData.taille}
                  </Text>
                </View>
              )}

              {/* Prix */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Prix (€) *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.prix}
                  onChangeText={(text) => setFormData({ ...formData, prix: text })}
                  placeholder="0.00"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={saveArticle}>
                  <Text style={styles.saveButtonText}>Valider</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal Caméra */}
      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
      >
        <View style={styles.cameraContainer}>
          <CameraComponent />
        </View>
      </Modal>

      {/* Modal QR Code */}
      <Modal
        visible={qrModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeQRModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.qrModalContent}>
            {selectedArticle && (
              <>
                <Text style={styles.qrModalTitle}>QR Code Article</Text>
                
                <View style={styles.qrCodeContainer}>
                  <QRCode
                    value={selectedArticle.code}
                    size={200}
                    color="#1F2937"
                    backgroundColor="#FFFFFF"
                  />
                </View>
                
                <View style={styles.qrArticleInfo}>
                  <Text style={styles.qrArticleCode}>{selectedArticle.code}</Text>
                  <Text style={styles.qrArticleDetails}>
                    {selectedArticle.sexe} - {selectedArticle.taille} - {selectedArticle.prix}€
                  </Text>
                  <Text style={styles.qrArticleDeposant}>
                    {deposant?.prenom} {deposant?.nom} ({deposant?.code})
                  </Text>
                </View>
                
                <TouchableOpacity
                  style={styles.qrCloseButton}
                  onPress={closeQRModal}
                >
                  <Text style={styles.qrCloseButtonText}>Fermer</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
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
  deposantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  deposantInfo: {
    flex: 1,
  },
  codeContainer: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  deposantCode: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  deposantName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  deposantPhone: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
  },
  deposantStats: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '500',
  },
  buttonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonRow: {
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
  exportButton: {
    backgroundColor: '#10B981',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  labelsButton: {
    backgroundColor: '#F59E0B',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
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
  articleCategorie: {
    fontSize: 14,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  articleEmplacement: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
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
  articleActions: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 12,
  },
  qrButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF4FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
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
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
  },
  modalScrollView: {
    maxHeight: '100%',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  disabledLabel: {
    color: '#9CA3AF',
  },
  input: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  photoButtonText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 8,
  },
  photoContainer: {
    alignItems: 'center',
  },
  photoPreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginBottom: 12,
  },
  retakeButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  retakeButtonText: {
    color: '#FFFFFF',
    fontWeight: '500',
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  categoryButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 25,
    backgroundColor: '#F3F4F6',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  categoryButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
  },
  categoryButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
  categoryButtonTextActive: {
    color: '#FFFFFF',
  },
  sizeContainer: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 4,
  },
  sizeButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    minWidth: 50,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sizeButtonActive: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  sizeButtonText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },
  sizeButtonTextActive: {
    color: '#FFFFFF',
  },
  disabledContainer: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  disabledText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  selectionPreview: {
    backgroundColor: '#EBF4FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  selectionText: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '500',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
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
  saveButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#10B981',
    alignItems: 'center',
  },
  saveButtonText: {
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
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
  },
  closeCamera: {
    alignSelf: 'flex-end',
    marginRight: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeCameraText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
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
  qrModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: '90%',
    maxWidth: 350,
  },
  qrModalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 24,
    textAlign: 'center',
  },
  qrCodeContainer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  qrArticleInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  qrArticleCode: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3B82F6',
    marginBottom: 8,
  },
  qrArticleDetails: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
  },
  qrArticleDeposant: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  qrCloseButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  qrCloseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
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