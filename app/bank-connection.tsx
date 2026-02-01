import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useConnectedAccounts } from '@/contexts/ConnectedAccountsContext';
import { useEntitlements } from '@/contexts/EntitlementsContext';
import { ConnectedAccount } from '@/types';
import trueLayerService from '@/services/trueLayer';
import {
  Search,
  X,
  Building2,
  ChevronRight,
  Shield,
  CheckCircle2,
  Lock,
  RefreshCw,
  Landmark,
  CreditCard,
  Wallet,
  PiggyBank,
  Banknote,
  CircleDollarSign,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Bank {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  popular?: boolean;
}

const BANKS: Bank[] = [
  { id: 'monzo', name: 'Monzo', icon: <Wallet size={24} color="#FF5A5F" />, color: '#FF5A5F', popular: true },
  { id: 'starling', name: 'Starling Bank', icon: <CircleDollarSign size={24} color="#7B68EE" />, color: '#7B68EE', popular: true },
  { id: 'revolut', name: 'Revolut', icon: <RefreshCw size={24} color="#0075EB" />, color: '#0075EB', popular: true },
  { id: 'barclays', name: 'Barclays', icon: <Landmark size={24} color="#00AEEF" />, color: '#00AEEF', popular: true },
  { id: 'hsbc', name: 'HSBC', icon: <Building2 size={24} color="#DB0011" />, color: '#DB0011', popular: true },
  { id: 'lloyds', name: 'Lloyds Bank', icon: <PiggyBank size={24} color="#006A4D" />, color: '#006A4D', popular: true },
  { id: 'natwest', name: 'NatWest', icon: <CreditCard size={24} color="#42145F" />, color: '#42145F' },
  { id: 'santander', name: 'Santander', icon: <Banknote size={24} color="#EC0000" />, color: '#EC0000' },
  { id: 'halifax', name: 'Halifax', icon: <Landmark size={24} color="#004B8C" />, color: '#004B8C' },
  { id: 'nationwide', name: 'Nationwide', icon: <Building2 size={24} color="#003D6D" />, color: '#003D6D' },
  { id: 'tsb', name: 'TSB', icon: <PiggyBank size={24} color="#0047AB" />, color: '#0047AB' },
  { id: 'rbs', name: 'Royal Bank of Scotland', icon: <Landmark size={24} color="#003399" />, color: '#003399' },
  { id: 'firstdirect', name: 'First Direct', icon: <CircleDollarSign size={24} color="#000000" />, color: '#FFFFFF' },
  { id: 'metro', name: 'Metro Bank', icon: <Building2 size={24} color="#E60012" />, color: '#E60012' },
  { id: 'chase', name: 'Chase', icon: <CreditCard size={24} color="#117ACA" />, color: '#117ACA' },
];

type ConnectionStep = 'select' | 'connecting' | 'authorize' | 'accounts' | 'success';

interface AccountOption {
  id: string;
  type: 'current' | 'savings' | 'credit';
  name: string;
  lastFour: string;
  selected: boolean;
  balance?: number;
  provider?: string;
}

export default function BankConnectionScreen() {
  const insets = useSafeAreaInsets();
  const { accounts: connectedAccounts, addAccount } = useConnectedAccounts();
  const { hasBankSync, maxConnectedBanks } = useEntitlements();
  const [searchQuery, setSearchQuery] = useState('');
  const [step, setStep] = useState<ConnectionStep>('select');
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  
  useEffect(() => {
    if (!hasBankSync) {
      router.replace('/bank-sync');
    }
  }, [hasBankSync]);

  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  const filteredBanks = BANKS.filter(bank =>
    bank.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const popularBanks = filteredBanks.filter(bank => bank.popular);
  const otherBanks = filteredBanks.filter(bank => !bank.popular);

  const animateTransition = (toStep: ConnectionStep) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -50,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setStep(toStep);
      slideAnim.setValue(50);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleBankSelect = (bank: Bank) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    // Check if user has reached their bank connection limit FIRST
    if (connectedAccounts.length >= maxConnectedBanks) {
      const isAtOneBank = maxConnectedBanks === 1;
      
      Alert.alert(
        'Connection Limit Reached',
        isAtOneBank 
          ? `Your current plan allows 1 bank connection. You've already connected ${connectedAccounts[0]?.bankName || 'a bank'}.\n\nUpgrade to Pro to connect up to 3 banks.`
          : `You can connect up to ${maxConnectedBanks} banks with your current plan.\n\nPlease disconnect an existing bank before adding a new one.`,
        [
          { text: 'Cancel', style: 'cancel' },
          ...(isAtOneBank ? [{
            text: 'Upgrade to Pro',
            style: 'default' as const,
            onPress: () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.back();
              // Navigate to settings to trigger Pro upgrade
              setTimeout(() => {
                router.push('/(tabs)/settings');
              }, 300);
            }
          }] : [{
            text: 'Manage Banks',
            style: 'default' as const,
            onPress: () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }
          }])
        ]
      );
      return;
    }
    
    // Proceed with connection flow
    setSelectedBank(bank);
    animateTransition('connecting');
    
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    setTimeout(() => {
      animateTransition('authorize');
    }, 2000);
  };

  const handleAuthorize = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      // Initialize TrueLayer service
      await trueLayerService.initialize();
      
      // Start the bank connection flow
      const result = await trueLayerService.connectBank();
      
      if (!result.success) {
        throw new Error(result.error || 'Connection failed');
      }
      
      animateTransition('connecting');
      progressAnim.setValue(0);
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: false,
      }).start();
      
      // Fetch accounts from TrueLayer
      const trueLayerAccounts = await trueLayerService.getAccounts();
      
      if (trueLayerAccounts.length === 0) {
        throw new Error('No accounts found');
      }

      // Convert to our account format
      const accountOptions: AccountOption[] = await Promise.all(
        trueLayerAccounts.map(async (tlAccount) => {
          const balance = await trueLayerService.getBalance(tlAccount.account_id);
          
          // Determine account type
          let type: 'current' | 'savings' | 'credit' = 'current';
          if (tlAccount.account_type.toLowerCase().includes('savings')) {
            type = 'savings';
          } else if (tlAccount.account_type.toLowerCase().includes('credit')) {
            type = 'credit';
          }

          return {
            id: tlAccount.account_id,
            type,
            name: tlAccount.display_name,
            lastFour: tlAccount.account_number?.number?.slice(-4) || '****',
            selected: true, // Select all by default
            balance: balance.current,
            provider: tlAccount.provider.display_name,
          };
        })
      );

      setAccounts(accountOptions);
      animateTransition('accounts');
    } catch (error: any) {
      console.error('TrueLayer authorization error:', error);
      
      // Reset progress
      progressAnim.setValue(0);
      
      // Show error to user
      Alert.alert(
        'Connection Failed',
        error.message === 'User cancelled authentication'
          ? 'Bank connection was cancelled. Please try again.'
          : 'Unable to connect to your bank. Please try again or contact support if the problem persists.',
        [
          {
            text: 'Try Again',
            onPress: () => animateTransition('select'),
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => router.back(),
          },
        ]
      );
    }
  };

  const handleToggleAccount = (accountId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAccounts(prev =>
      prev.map(acc =>
        acc.id === accountId ? { ...acc, selected: !acc.selected } : acc
      )
    );
  };

  const handleConfirmAccounts = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const selectedAccounts = accounts.filter(a => a.selected);
    
    // Enforce plan limits
    if (connectedAccounts.length + selectedAccounts.length > maxConnectedBanks) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const remaining = Math.max(0, maxConnectedBanks - connectedAccounts.length);
      return Alert.alert(
        'Bank limit reached',
        remaining === 0
          ? `Your current plan supports up to ${maxConnectedBanks} connected bank(s).`
          : `You can add ${remaining} more bank(s) on your current plan.`
      );
    }

    try {
      const now = new Date();
      const consentExpiry = new Date();
      consentExpiry.setDate(consentExpiry.getDate() + 90); // UK Open Banking standard

      // Add each selected account
      for (const account of selectedAccounts) {
        const newAccount: ConnectedAccount = {
          id: account.id,
          bankName: account.provider || selectedBank?.name || 'Unknown Bank',
          accountType: account.type,
          lastFour: account.lastFour,
          balance: account.balance || 0,
          lastSynced: now.toISOString(),
          consentExpiry: consentExpiry.toISOString(),
        };
        await addAccount(newAccount);
      }
      
      animateTransition('success');
    } catch (error) {
      console.error('Error saving accounts:', error);
      Alert.alert(
        'Error',
        'Failed to save account information. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleDone = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const renderBankItem = (bank: Bank) => (
    <Pressable
      key={bank.id}
      style={({ pressed }) => [styles.bankItem, pressed && styles.bankItemPressed]}
      onPress={() => handleBankSelect(bank)}
    >
      <View style={[styles.bankIcon, { backgroundColor: bank.color + '20' }]}>
        {bank.icon}
      </View>
      <Text style={styles.bankName}>{bank.name}</Text>
      <ChevronRight size={18} color={colors.textMuted} />
    </Pressable>
  );

  const renderSelectBank = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
      ]}
    >
      {/* Connection Limit Indicator */}
      <View style={styles.connectionLimitCard}>
        <Text style={styles.connectionLimitText}>
          Connected: {connectedAccounts.length} of {maxConnectedBanks} bank{maxConnectedBanks > 1 ? 's' : ''}
        </Text>
        {connectedAccounts.length >= maxConnectedBanks && (
          <Text style={styles.connectionLimitWarning}>
            Limit reached. {maxConnectedBanks === 1 ? 'Upgrade to Pro to connect more banks.' : 'Disconnect a bank to add another.'}
          </Text>
        )}
      </View>

      <View style={styles.searchContainer}>
        <Search size={18} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search banks..."
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <X size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <ScrollView
        style={styles.bankList}
        contentContainerStyle={styles.bankListContent}
        showsVerticalScrollIndicator={false}
      >
        {!searchQuery && popularBanks.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Popular Banks</Text>
            <View style={styles.bankSection}>
              {popularBanks.map(renderBankItem)}
            </View>
          </>
        )}

        {(searchQuery ? filteredBanks : otherBanks).length > 0 && (
          <>
            <Text style={styles.sectionLabel}>
              {searchQuery ? 'Search Results' : 'All Banks'}
            </Text>
            <View style={styles.bankSection}>
              {(searchQuery ? filteredBanks : otherBanks).map(renderBankItem)}
            </View>
          </>
        )}

        {filteredBanks.length === 0 && (
          <View style={styles.emptyState}>
            <Building2 size={48} color={colors.textMuted} />
            <Text style={styles.emptyStateText}>No banks found</Text>
            <Text style={styles.emptyStateSubtext}>
              Try a different search term
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.securityNote}>
        <Shield size={16} color={colors.teal} />
        <Text style={styles.securityNoteText}>
          Bank-level security via Open Banking. We never see your login details.
        </Text>
      </View>
    </Animated.View>
  );

  const renderConnecting = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        styles.centeredStep,
        { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
      ]}
    >
      <View style={[styles.connectingIcon, { backgroundColor: selectedBank?.color + '20' }]}>
        {selectedBank?.icon}
      </View>
      <Text style={styles.connectingTitle}>Connecting to {selectedBank?.name}</Text>
      <Text style={styles.connectingSubtitle}>Please wait while we establish a secure connection</Text>
      
      <View style={styles.progressContainer}>
        <Animated.View
          style={[
            styles.progressBar,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
              backgroundColor: selectedBank?.color || colors.teal,
            },
          ]}
        />
      </View>
      
      <ActivityIndicator size="small" color={colors.textMuted} style={{ marginTop: 24 }} />
    </Animated.View>
  );

  const renderAuthorize = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        styles.centeredStep,
        { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
      ]}
    >
      <View style={[styles.authIcon, { backgroundColor: selectedBank?.color + '20' }]}>
        <Lock size={32} color={selectedBank?.color || colors.teal} />
      </View>
      
      <Text style={styles.authTitle}>Authorize Access</Text>
      <Text style={styles.authSubtitle}>
        {selectedBank?.name} will share the following with Tally:
      </Text>

      <View style={styles.permissionsList}>
        {['Account details', 'Transaction history', 'Balance information'].map((permission, index) => (
          <View key={index} style={styles.permissionItem}>
            <CheckCircle2 size={18} color={colors.income} />
            <Text style={styles.permissionText}>{permission}</Text>
          </View>
        ))}
      </View>

      <View style={styles.consentNote}>
        <Text style={styles.consentNoteText}>
          This consent is valid for 90 days. You can revoke access at any time in Settings.
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.authorizeButton,
          { backgroundColor: selectedBank?.color || colors.teal },
          pressed && styles.authorizeButtonPressed,
        ]}
        onPress={handleAuthorize}
      >
        <Text style={styles.authorizeButtonText}>Authorize Connection</Text>
      </Pressable>

      <Pressable style={styles.cancelLink} onPress={handleClose}>
        <Text style={styles.cancelLinkText}>Cancel</Text>
      </Pressable>
    </Animated.View>
  );

  const renderAccounts = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
      ]}
    >
      <View style={styles.accountsHeader}>
        <View style={[styles.connectingIcon, { backgroundColor: selectedBank?.color + '20' }]}>
          {selectedBank?.icon}
        </View>
        <Text style={styles.accountsTitle}>Select Accounts</Text>
        <Text style={styles.accountsSubtitle}>
          Choose which accounts to sync with Tally
        </Text>
      </View>

      <View style={styles.accountsList}>
        {accounts.map(account => (
          <Pressable
            key={account.id}
            style={({ pressed }) => [
              styles.accountItem,
              account.selected && styles.accountItemSelected,
              pressed && styles.accountItemPressed,
            ]}
            onPress={() => handleToggleAccount(account.id)}
          >
            <View style={styles.accountItemLeft}>
              <View style={[styles.accountTypeIcon, { backgroundColor: selectedBank?.color + '20' }]}>
                {account.type === 'current' ? (
                  <CreditCard size={20} color={selectedBank?.color || colors.teal} />
                ) : (
                  <PiggyBank size={20} color={selectedBank?.color || colors.teal} />
                )}
              </View>
              <View>
                <Text style={styles.accountItemName}>{account.name}</Text>
                <Text style={styles.accountItemNumber}>•••• {account.lastFour}</Text>
              </View>
            </View>
            <View style={[styles.checkbox, account.selected && styles.checkboxSelected]}>
              {account.selected && <CheckCircle2 size={20} color={colors.background} />}
            </View>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.confirmButton,
          { backgroundColor: selectedBank?.color || colors.teal },
          pressed && styles.confirmButtonPressed,
          accounts.filter(a => a.selected).length === 0 && styles.confirmButtonDisabled,
        ]}
        onPress={handleConfirmAccounts}
        disabled={accounts.filter(a => a.selected).length === 0}
      >
        <Text style={styles.confirmButtonText}>
          Connect {accounts.filter(a => a.selected).length} Account{accounts.filter(a => a.selected).length !== 1 ? 's' : ''}
        </Text>
      </Pressable>
    </Animated.View>
  );

  const renderSuccess = () => (
    <Animated.View
      style={[
        styles.stepContainer,
        styles.centeredStep,
        { opacity: fadeAnim, transform: [{ translateX: slideAnim }] },
      ]}
    >
      <View style={styles.successIcon}>
        <CheckCircle2 size={64} color={colors.income} />
      </View>
      
      <Text style={styles.successTitle}>Connected!</Text>
      <Text style={styles.successSubtitle}>
        Your {selectedBank?.name} account{accounts.filter(a => a.selected).length > 1 ? 's are' : ' is'} now linked to Tally
      </Text>

      <View style={styles.successDetails}>
        <Text style={styles.successDetailText}>
          {accounts.filter(a => a.selected).length} account{accounts.filter(a => a.selected).length !== 1 ? 's' : ''} connected
        </Text>
        <Text style={styles.successDetailSubtext}>
          Transactions will sync automatically
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.doneButton,
          pressed && styles.doneButtonPressed,
        ]}
        onPress={handleDone}
      >
        <Text style={styles.doneButtonText}>Done</Text>
      </Pressable>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {step === 'select' && 'Connect Bank'}
          {step === 'connecting' && 'Connecting'}
          {step === 'authorize' && 'Authorization'}
          {step === 'accounts' && 'Select Accounts'}
          {step === 'success' && 'Success'}
        </Text>
        {step === 'select' && (
          <Pressable style={styles.closeButton} onPress={handleClose}>
            <X size={24} color={colors.text} />
          </Pressable>
        )}
      </View>

      {step === 'select' && renderSelectBank()}
      {step === 'connecting' && renderConnecting()}
      {step === 'authorize' && renderAuthorize()}
      {step === 'accounts' && renderAccounts()}
      {step === 'success' && renderSuccess()}
    </View>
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    padding: 4,
  },
  stepContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  centeredStep: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 60,
  },
  connectionLimitCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  connectionLimitText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  connectionLimitWarning: {
    fontSize: 13,
    color: colors.textMuted,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  bankList: {
    flex: 1,
  },
  bankListContent: {
    paddingBottom: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginTop: 20,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  bankSection: {
    backgroundColor: colors.card,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  bankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  bankItemPressed: {
    backgroundColor: colors.backgroundTertiary,
  },
  bankIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.text,
    marginLeft: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 4,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tealMuted,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    marginBottom: 20,
    gap: 10,
  },
  securityNoteText: {
    flex: 1,
    fontSize: 13,
    color: colors.teal,
    lineHeight: 18,
  },
  connectingIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  connectingTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  connectingSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  progressContainer: {
    width: SCREEN_WIDTH - 80,
    height: 4,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  authIcon: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  authTitle: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 8,
  },
  authSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionsList: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    width: '100%',
    gap: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  permissionText: {
    fontSize: 15,
    color: colors.text,
  },
  consentNote: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 32,
  },
  consentNoteText: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  authorizeButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  authorizeButtonPressed: {
    opacity: 0.8,
  },
  authorizeButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.background,
  },
  cancelLink: {
    padding: 16,
    marginTop: 8,
  },
  cancelLinkText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  accountsHeader: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 24,
  },
  accountsTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  accountsSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  accountsList: {
    gap: 12,
    marginBottom: 32,
  },
  accountItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.cardBorder,
  },
  accountItemSelected: {
    borderColor: colors.teal,
  },
  accountItemPressed: {
    opacity: 0.8,
  },
  accountItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  accountTypeIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountItemName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 2,
  },
  accountItemNumber: {
    fontSize: 13,
    color: colors.textMuted,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  confirmButton: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: 20,
  },
  confirmButtonPressed: {
    opacity: 0.8,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.background,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.incomeMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  successDetails: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  successDetailText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  successDetailSubtext: {
    fontSize: 13,
    color: colors.textMuted,
  },
  doneButton: {
    backgroundColor: colors.teal,
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
  },
  doneButtonPressed: {
    opacity: 0.8,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.background,
  },
});
