import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Image,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { X, Camera, Check, RotateCcw, Receipt } from 'lucide-react-native';
import { z } from 'zod';
import { generateObject } from '@rork-ai/toolkit-sdk';
import colors from '@/constants/colors';
import { Transaction, TransactionCategory, CATEGORY_CONFIG } from '@/types';

const ReceiptDataSchema = z.object({
  merchant: z.string().describe('The merchant or store name from the receipt'),
  amount: z.number().describe('The total amount paid, as a positive number'),
  date: z.string().optional().describe('The date on the receipt in ISO format if visible'),
  category: z.enum([
    'groceries', 'food_drink', 'transport', 'subscriptions', 
    'shopping', 'bills', 'entertainment', 'health', 'travel', 'other'
  ]).describe('The most appropriate category for this purchase'),
  lineItems: z.array(z.object({
    name: z.string(),
    price: z.number().optional(),
  })).optional().describe('Individual line items if visible'),
});

type ReceiptData = z.infer<typeof ReceiptDataSchema>;

interface ReceiptScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (transaction: Omit<Transaction, 'id'>) => void;
}

export default function ReceiptScannerModal({ visible, onClose, onSave }: ReceiptScannerModalProps) {
  const insets = useSafeAreaInsets();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedData, setExtractedData] = useState<ReceiptData | null>(null);
  const [editedMerchant, setEditedMerchant] = useState('');
  const [editedAmount, setEditedAmount] = useState('');
  const [editedCategory, setEditedCategory] = useState<TransactionCategory>('other');
  const [step, setStep] = useState<'capture' | 'review'>('capture');

  const resetState = () => {
    setImageUri(null);
    setImageBase64(null);
    setIsProcessing(false);
    setExtractedData(null);
    setEditedMerchant('');
    setEditedAmount('');
    setEditedCategory('other');
    setStep('capture');
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'Please allow camera access to scan receipts.',
          [{ text: 'OK' }]
        );
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        base64: true,
        allowsEditing: false,
      });

      console.log('Camera result:', result.canceled ? 'canceled' : 'captured');

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        setImageBase64(asset.base64 || null);
        
        if (asset.base64) {
          await processReceipt(asset.base64);
        } else {
          Alert.alert('Error', 'Could not process the image. Please try again.');
        }
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const processReceipt = async (base64: string) => {
    setIsProcessing(true);
    console.log('Processing receipt image...');

    try {
      const result = await generateObject({
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Extract the receipt information from this image. Get the merchant name, total amount paid, date if visible, and suggest an appropriate category. If line items are visible, include them too. Focus on accuracy - if something is unclear, make your best guess based on context.',
              },
              {
                type: 'image',
                image: `data:image/jpeg;base64,${base64}`,
              },
            ],
          },
        ],
        schema: ReceiptDataSchema,
      });

      console.log('OCR result:', result);

      setExtractedData(result);
      setEditedMerchant(result.merchant);
      setEditedAmount(result.amount.toFixed(2));
      setEditedCategory(result.category as TransactionCategory);
      setStep('review');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('OCR processing error:', error);
      Alert.alert(
        'Processing Failed',
        'Could not read the receipt. Please try taking a clearer photo or enter the details manually.',
        [
          { text: 'Try Again', onPress: resetState },
          { text: 'Cancel', onPress: handleClose },
        ]
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = () => {
    const amount = parseFloat(editedAmount);
    
    if (!editedMerchant.trim()) {
      Alert.alert('Missing Merchant', 'Please enter a merchant name.');
      return;
    }

    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const transaction: Omit<Transaction, 'id'> = {
      amount: -amount,
      merchant: editedMerchant.trim(),
      merchantCanonical: editedMerchant.toLowerCase().replace(/[^a-z0-9]/g, '_'),
      category: editedCategory,
      date: new Date().toISOString(),
      source: 'receipt',
      receiptImagePath: imageUri || undefined,
    };

    console.log('Saving transaction:', transaction);
    onSave(transaction);
    handleClose();
  };

  const categories = Object.entries(CATEGORY_CONFIG)
    .filter(([key]) => !['income', 'transfer'].includes(key))
    .map(([key, config]) => ({
      value: key as TransactionCategory,
      label: config.label,
      color: config.color,
    }));

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Scan Receipt</Text>
          <Pressable 
            style={styles.closeButton} 
            onPress={handleClose}
            hitSlop={12}
          >
            <X size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        {step === 'capture' && (
          <View style={styles.captureContainer}>
            {isProcessing ? (
              <View style={styles.processingContainer}>
                {imageUri && (
                  <Image source={{ uri: imageUri }} style={styles.previewImage} />
                )}
                <View style={styles.processingOverlay}>
                  <ActivityIndicator size="large" color={colors.teal} />
                  <Text style={styles.processingText}>Reading receipt...</Text>
                  <Text style={styles.processingSubtext}>This may take a moment</Text>
                </View>
              </View>
            ) : (
              <View style={styles.captureContent}>
                <View style={styles.iconContainer}>
                  <Receipt size={64} color={colors.teal} />
                </View>
                <Text style={styles.captureTitle}>Capture your receipt</Text>
                <Text style={styles.captureSubtitle}>
                  Take a clear photo of the receipt and we'll extract the details automatically
                </Text>
                <Pressable
                  style={({ pressed }) => [
                    styles.captureButton,
                    pressed && styles.captureButtonPressed,
                  ]}
                  onPress={takePhoto}
                >
                  <Camera size={24} color={colors.background} />
                  <Text style={styles.captureButtonText}>Open Camera</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}

        {step === 'review' && (
          <ScrollView 
            style={styles.reviewContainer}
            contentContainerStyle={styles.reviewContent}
            showsVerticalScrollIndicator={false}
          >
            {imageUri && (
              <View style={styles.thumbnailContainer}>
                <Image source={{ uri: imageUri }} style={styles.thumbnail} />
                <Pressable
                  style={styles.retakeButton}
                  onPress={resetState}
                  hitSlop={8}
                >
                  <RotateCcw size={16} color={colors.textSecondary} />
                  <Text style={styles.retakeText}>Retake</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.formSection}>
              <Text style={styles.label}>Merchant</Text>
              <TextInput
                style={styles.input}
                value={editedMerchant}
                onChangeText={setEditedMerchant}
                placeholder="Store name"
                placeholderTextColor={colors.textMuted}
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.label}>Amount</Text>
              <View style={styles.amountInputContainer}>
                <Text style={styles.currencySymbol}>£</Text>
                <TextInput
                  style={styles.amountInput}
                  value={editedAmount}
                  onChangeText={setEditedAmount}
                  placeholder="0.00"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={styles.label}>Category</Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesContainer}
              >
                {categories.map((cat) => (
                  <Pressable
                    key={cat.value}
                    style={[
                      styles.categoryChip,
                      editedCategory === cat.value && {
                        backgroundColor: cat.color + '30',
                        borderColor: cat.color,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setEditedCategory(cat.value);
                    }}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        editedCategory === cat.value && { color: cat.color },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {extractedData?.lineItems && extractedData.lineItems.length > 0 && (
              <View style={styles.formSection}>
                <Text style={styles.label}>Items detected</Text>
                <View style={styles.lineItemsContainer}>
                  {extractedData.lineItems.slice(0, 5).map((item, index) => (
                    <View key={index} style={styles.lineItem}>
                      <Text style={styles.lineItemName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {item.price !== undefined && (
                        <Text style={styles.lineItemPrice}>
                          £{item.price.toFixed(2)}
                        </Text>
                      )}
                    </View>
                  ))}
                  {extractedData.lineItems.length > 5 && (
                    <Text style={styles.moreItems}>
                      +{extractedData.lineItems.length - 5} more items
                    </Text>
                  )}
                </View>
              </View>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.saveButton,
                pressed && styles.saveButtonPressed,
              ]}
              onPress={handleSave}
            >
              <Check size={20} color={colors.background} />
              <Text style={styles.saveButtonText}>Save Transaction</Text>
            </Pressable>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  title: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    padding: 4,
  },
  captureContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  captureContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.tealMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  captureTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  captureSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  captureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.teal,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 14,
  },
  captureButtonPressed: {
    opacity: 0.8,
  },
  captureButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.background,
  },
  processingContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: '60%',
    borderRadius: 16,
    marginBottom: 32,
  },
  processingOverlay: {
    alignItems: 'center',
  },
  processingText: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
    marginTop: 20,
  },
  processingSubtext: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 8,
  },
  reviewContainer: {
    flex: 1,
  },
  reviewContent: {
    padding: 20,
    paddingBottom: 40,
  },
  thumbnailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  thumbnail: {
    width: 80,
    height: 100,
    borderRadius: 8,
    backgroundColor: colors.card,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.card,
  },
  retakeText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  formSection: {
    marginBottom: 24,
  },
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: '600' as const,
    color: colors.text,
  },
  categoriesContainer: {
    gap: 10,
    paddingRight: 20,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.textSecondary,
  },
  lineItemsContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  lineItemName: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    marginRight: 12,
  },
  lineItemPrice: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500' as const,
  },
  moreItems: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
    textAlign: 'center',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.teal,
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 16,
  },
  saveButtonPressed: {
    opacity: 0.8,
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.background,
  },
});
