import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  SafeAreaView 
} from 'react-native';
import { Package, Users, TrendingUp, FileText, CircleAlert as AlertCircle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Modal, TextInput, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

interface Stats {
  deposants: number;
  articles: number;
  vendu: number;
  stockValue: number;
  ventesTotal: number;
}

export default function AccueilScreen() {
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    prenom: '',
    nom: '',
    telephone: '',
  });
  const [stats, setStats] = useState<Stats>({
    deposants: 0,
    articles: 0,
    vendu: 0,
    stockValue: 0,
    ventesTotal: 0
  });

  useFocusEffect(
    React.useCallback(() => {
      loadStats();
    }, [])
  );

  const loadStats = async () => {
    try {
      const deposants = await AsyncStorage.getItem('deposants');
      const articles = await AsyncStorage.getItem('articles');
      const ventes = await AsyncStorage.getItem('ventes');
      
      const deposantsList = deposants ? JSON.parse(deposants) : [];
      const articlesList = articles ? JSON.parse(articles) : [];
      const ventesList = ventes ? JSON.parse(ventes) : [];
      
      const chiffre = ventesList.reduce((sum: number, vente: any) => sum + vente.total, 0);
      const stockValue = articlesList
        .filter((article: any) => !article.vendu)
        .reduce((sum: number, article: any) => sum + article.prix, 0);
      
      setStats({
        deposants: deposantsList.length,
        articles: articlesList.length,
        vendu: ventesList.length,
        stockValue: stockValue,
        ventesTotal: chiffre
      });
    } catch (error) {
      console.error('Erreur lors du chargement des stats:', error);
    }
  };

  const generateCode = (prenom: string, nom: string): string => {
    const base = (prenom.substring(0, 2) + nom.substring(0, 1)).toUpperCase();
    const random = Math.floor(Math.random() * 10);
    return `${base}${random}`;
  };

  const saveDeposant = async () => {
    if (!formData.prenom || !formData.nom || !formData.telephone) {
      Alert.alert('Erreur', 'Tous les champs sont obligatoires');
      return;
    }

    try {
      const stored = await AsyncStorage.getItem('deposants');
      const deposants = stored ? JSON.parse(stored) : [];
      
      const newDeposant = {
        id: Date.now().toString(),
        code: generateCode(formData.prenom, formData.nom),
        ...formData,
        dateCreation: new Date().toLocaleDateString(),
        nbArticles: 0,
      };
      
      deposants.push(newDeposant);
      await AsyncStorage.setItem('deposants', JSON.stringify(deposants));
      
      closeModal();
      loadStats();
      
      Alert.alert(
        'Succès', 
        `Déposant créé avec le code: ${newDeposant.code}`
      );
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder le déposant');
    }
  };

  const openModal = () => {
    setFormData({ prenom: '', nom: '', telephone: '' });
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setFormData({ prenom: '', nom: '', telephone: '' });
  };

  const StatCard = ({ 
    title, 
    value, 
    icon: Icon, 
    color, 
    suffix = '',
    subtitle = ''
  }: {
    title: string;
    value: number;
    icon: any;
    color: string;
    suffix?: string;
    subtitle?: string;
  }) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <View style={styles.statHeader}>
        <Icon size={24} color={color} />
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={[styles.statValue, { color }]}>
        {value.toLocaleString()}{suffix}
      </Text>
      {subtitle ? (
        <Text style={styles.statSubtitle}>{subtitle}</Text>
      ) : null}
    </View>
  );

  const ActionButton = ({ 
    title, 
    subtitle, 
    icon: Icon, 
    onPress, 
    color 
  }: {
    title: string;
    subtitle: string;
    icon: any;
    onPress: () => void;
    color: string;
  }) => (
    <TouchableOpacity 
      style={[styles.actionButton, { backgroundColor: color + '10' }]} 
      onPress={onPress}
    >
      <Icon size={32} color={color} />
      <View style={styles.actionText}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSubtitle}>{subtitle}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>TagIt</Text>
          <Text style={styles.subtitle}>Gestion de bourse aux vêtements</Text>
        </View>

        <View style={styles.statsContainer}>
          <StatCard
            title="Déposants"
            value={stats.deposants}
            icon={Users}
            color="#3B82F6"
          />
          <StatCard
            title="Articles"
            value={stats.articles}
            icon={Package}
            color="#10B981"
            subtitle={`Vendus: ${stats.vendu}`}
          />
          <StatCard
            title="Stock"
            value={stats.stockValue}
            icon={FileText}
            color="#8B5CF6"
            suffix="€"
            subtitle={`Ventes : ${stats.ventesTotal.toLocaleString()}€`}
          />
        </View>

        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Actions rapides</Text>
          
          <ActionButton
            title="Nouveau déposant"
            subtitle="Créer un compte client"
            icon={Users}
            color="#3B82F6"
            onPress={openModal}
          />
          
          <ActionButton
            title="Ajouter article"
            subtitle="Photographier et étiqueter"
            icon={Package}
            color="#10B981"
            onPress={() => router.push('/deposants')}
          />
        </View>
      </ScrollView>

      {/* Modal d'ajout de déposant */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nouveau déposant</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Prénom</Text>
              <TextInput
                style={styles.input}
                value={formData.prenom}
                onChangeText={(text) => setFormData({ ...formData, prenom: text })}
                placeholder="Prénom"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nom</Text>
              <TextInput
                style={styles.input}
                value={formData.nom}
                onChangeText={(text) => setFormData({ ...formData, nom: text })}
                placeholder="Nom"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Téléphone</Text>
              <TextInput
                style={styles.input}
                value={formData.telephone}
                onChangeText={(text) => setFormData({ ...formData, telephone: text })}
                placeholder="Téléphone"
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveDeposant}>
                <Text style={styles.saveButtonText}>Créer</Text>
              </TouchableOpacity>
            </View>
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
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 24,
    alignItems: 'center',
    marginTop: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  statsContainer: {
    padding: 16,
    gap: 12,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statTitle: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 8,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  statSubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    fontWeight: '500',
  },
  actionsContainer: {
    padding: 16,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  actionText: {
    marginLeft: 16,
    flex: 1,
  },
  actionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  actionSubtitle: {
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
    width: '100%',
    maxWidth: 400,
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
  input: {
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#F9FAFB',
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
    backgroundColor: '#3B82F6',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});