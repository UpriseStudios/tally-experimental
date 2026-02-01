import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView,
  Pressable,
  Switch,
  TextInput,
  Alert,
  Linking,
  Platform,
  LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { 
  Building2, 
  Plus, 
  Lock, 
  Bell, 
  Download, 
  Trash2, 
  ChevronRight,
  Sparkles,
  Shield,
  HelpCircle,
  Fingerprint,
  KeyRound,
  Heart,
  Phone,
  ExternalLink,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureDelete, secureGetJson, secureSetJson } from '@/services/secureStorage';
import colors from '@/constants/colors';
import config from '@/config';
import AccountCard from '@/components/AccountCard';
import PinEntryModal from '@/components/PinEntryModal';
import { useConnectedAccounts } from '@/contexts/ConnectedAccountsContext';
import { useWellness } from '@/contexts/WellnessContext';
import { useEntitlements } from '@/contexts/EntitlementsContext';
import { getPreferences, setMonthlySavingsTarget } from '@/services/preferences';

const FINANCIAL_HELP_LINKS = [
  {
    id: 'stepchange',
    name: 'StepChange',
    description: 'Free debt advice & solutions',
    phone: '0800 138 1111',
    url: 'https://www.stepchange.org',
  },
  {
    id: 'moneyhelper',
    name: 'MoneyHelper',
    description: 'Government-backed guidance',
    phone: '0800 011 3797',
    url: 'https://www.moneyhelper.org.uk',
  },
  {
    id: 'cab',
    name: 'Citizens Advice',
    description: 'Free confidential advice',
    url: 'https://www.citizensadvice.org.uk',
  },
  {
    id: 'nationaldebtline',
    name: 'National Debtline',
    description: 'Free debt advice helpline',
    phone: '0808 808 4000',
    url: 'https://www.nationaldebtline.org',
  },
];

interface SettingRowProps {
  icon: React.ReactNode;
  label: string;
  value?: string;
  hasSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  onPress?: () => void;
  danger?: boolean;
}

function SettingRow({ 
  icon, 
  label, 
  value, 
  hasSwitch, 
  switchValue, 
  onSwitchChange, 
  onPress,
  danger,
}: SettingRowProps) {
  return (
    <Pressable 
      style={({ pressed }) => [styles.settingRow, pressed && !hasSwitch && styles.settingRowPressed]}
      onPress={onPress}
      disabled={hasSwitch}
    >
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>
        {icon}
      </View>
      <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>{label}</Text>
      {hasSwitch && (
        <Switch
          value={switchValue}
          onValueChange={(val) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSwitchChange?.(val);
          }}
          trackColor={{ false: colors.backgroundTertiary, true: colors.teal }}
          thumbColor={colors.text}
        />
      )}
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {!hasSwitch && !value && <ChevronRight size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

type AppLockType = 'none' | 'pin' | 'biometric';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { scrollTo } = useLocalSearchParams<{ scrollTo?: string }>();
  const { accounts: connectedAccounts, isLoading: accountsLoading } = useConnectedAccounts();
  const { hasPro, hasBankSync, maxConnectedBanks, purchasePro } = useEntitlements();
  const scrollViewRef = useRef<ScrollView>(null);
  const financialSupportY = useRef<number>(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const { billRemindersEnabled, toggleBillReminders } = useWellness();
  const [appLockType, setAppLockType] = useState<AppLockType>('none');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('');
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'set' | 'verify'>('set');
  const [monthlySavingsTargetText, setMonthlySavingsTargetText] = useState<string>('0');

  useEffect(() => {
    checkBiometricAvailability();
    loadAppLockSettings();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const prefs = await getPreferences();
        const value = String(prefs.monthlySavingsTarget ?? 0);
        if (!cancelled) setMonthlySavingsTargetText(value);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasPro]);

  useEffect(() => {
    // Pro: load target into Settings (safe default to 0)
    (async () => {
      try {
        const prefs = await getPreferences();
        const target = prefs.monthlySavingsTarget ?? 0;
        setMonthlySavingsTargetText(String(target));
      } catch {
        // ignore
      }
    })();
  }, [hasPro]);

  useEffect(() => {
    if (scrollTo === 'financial-support' && financialSupportY.current > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: financialSupportY.current - 20, animated: true });
      }, 100);
    }
  }, [scrollTo, financialSupportY.current]);

  const handleFinancialSupportLayout = (event: LayoutChangeEvent) => {
    financialSupportY.current = event.nativeEvent.layout.y;
    if (scrollTo === 'financial-support') {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: event.nativeEvent.layout.y - 20, animated: true });
      }, 100);
    }
  };

  const checkBiometricAvailability = async () => {
    if (Platform.OS === 'web') {
      setBiometricAvailable(false);
      return;
    }
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
      
      if (compatible) {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
          setBiometricType('Face ID');
        } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
          setBiometricType('Fingerprint');
        }
      }
    } catch (error) {
      console.log('Biometric check error:', error);
      setBiometricAvailable(false);
    }
  };

  const loadAppLockSettings = async () => {
    try {
      const savedType = await AsyncStorage.getItem('appLockType');
      if (savedType) {
        setAppLockType(savedType as AppLockType);
      }
    } catch (error) {
      console.log('Load settings error:', error);
    }
  };

  const saveAppLockType = async (type: AppLockType) => {
    try {
      await AsyncStorage.setItem('appLockType', type);
      setAppLockType(type);
    } catch (error) {
      console.log('Save settings error:', error);
    }
  };

  const handleConnectBank = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!hasBankSync) {
      router.push('/bank-sync');
      return;
    }
    router.push('/bank-connection');
  };

  const handleUpgradePro = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (hasPro) return;
    Alert.alert(
      'Unlock Pro',
      'Unlock deeper insights, advanced forecasting, export, and annual wrapped for £9.99 one-time. Bank Sync is optional and billed separately.',
      [
        { text: 'Maybe Later' },
        { text: 'Unlock Pro', style: 'default', onPress: async () => {
            try {
              await purchasePro(); // TODO: replace with real IAP purchase
            } catch (e) {
              console.log(e);
            }
          } 
        },
      ]
    );
  };

  const handleManageBankSync = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/bank-sync');
  };

  const handleExportData = () => {
    Alert.alert('Export Data', 'Your transaction data will be exported as CSV.');
  };

  const handleDeleteData = () => {
    Alert.alert(
      'Delete All Data',
      'This will permanently delete all your transaction data and disconnect all banks. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive' },
      ]
    );
  };

  const handleAppLockPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const options: Array<{ text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }> = [
      { text: 'Cancel', style: 'cancel' },
    ];

    if (appLockType !== 'none') {
      options.push({
        text: 'Turn Off',
        style: 'destructive',
        onPress: async () => {
          await secureDelete('userPin');
          saveAppLockType('none');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      });
    }

    options.push({
      text: 'Use PIN',
      onPress: () => {
        setPinModalMode('set');
        setShowPinModal(true);
      },
    });

    if (biometricAvailable) {
      options.push({
        text: `Use ${biometricType || 'Biometric'}`,
        onPress: handleEnableBiometric,
      });
    }

    Alert.alert(
      'App Lock',
      appLockType === 'none' 
        ? 'Protect your financial data with PIN or biometric authentication.'
        : `Currently using: ${appLockType === 'pin' ? 'PIN' : biometricType || 'Biometric'}`,
      options
    );
  };

  const handleEnableBiometric = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to enable app lock',
        fallbackLabel: 'Use PIN',
        disableDeviceFallback: false,
      });

      if (result.success) {
        saveAppLockType('biometric');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Success', `${biometricType || 'Biometric'} lock enabled`);
      }
    } catch (error) {
      console.log('Biometric auth error:', error);
      Alert.alert('Error', 'Failed to enable biometric authentication');
    }
  };

  const handlePinSet = async (pin: string) => {
    try {
      await secureSetJson('userPin', { pin });
      saveAppLockType('pin');
      setShowPinModal(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'PIN lock enabled');
    } catch (error) {
      console.log('PIN save error:', error);
      Alert.alert('Error', 'Failed to save PIN');
    }
  };

  const handleOpenLink = (url: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Linking.openURL(url);
  };

  const handlePrivacyPolicy = () => {
    // Temporary: GitHub pages redirect. Future: uprisestudios.co.uk/privacy
    Linking.openURL(config.legal.privacyPolicyUrl);
  };

  const handleHelpSupport = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Help & Support',
      'How can we help you?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Email Support', 
          onPress: () => Linking.openURL(`mailto:${config.support.email}?subject=${encodeURIComponent(config.support.subject)}`)
        },
        { 
          text: 'FAQs', 
          onPress: () => Linking.openURL('https://help.tally.app')
        },
      ]
    );
  };

  const handleCallPhone = (phone: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
  };

  const getAppLockValue = () => {
    switch (appLockType) {
      case 'pin': return 'PIN';
      case 'biometric': return biometricType || 'Biometric';
      default: return 'Off';
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
        </View>

        <Pressable 
          style={({ pressed }) => [styles.proCard, pressed && styles.proCardPressed]}
          onPress={handleUpgradePro}
          disabled={hasPro}
        >
          <View style={styles.proIconContainer}>
            <Sparkles size={24} color={colors.warning} />
          </View>
          <View style={styles.proContent}>
            <Text style={styles.proTitle}>{hasPro ? 'Pro unlocked' : 'Unlock Pro'}</Text>
            <Text style={styles.proDescription}>
              {hasPro ? 'Thanks for supporting Tally — Pro features are enabled.' : 'Deeper insights, forecasting, export & wrapped (one-time)'}
            </Text>
          </View>
          {!hasPro && <ChevronRight size={20} color={colors.warning} />}
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Plan</Text>
          <SettingRow
            icon={<Shield size={18} color={colors.teal} />}
            label="Secure Bank Sync"
            value={hasBankSync ? `On • up to ${maxConnectedBanks} banks` : 'Off'}
            onPress={handleManageBankSync}
          />

          {hasPro && (
            <View style={styles.proPlanCard}>
              <Text style={styles.proPlanTitle}>Pro planning</Text>
              <Text style={styles.proPlanHint}>Optional: set a monthly savings target so Tally can recommend safe category budgets.</Text>
              <View style={styles.proPlanRow}>
                <Text style={styles.proPlanLabel}>Monthly savings target</Text>
                <TextInput
                  style={styles.proPlanInput}
                  keyboardType="numeric"
                  value={monthlySavingsTargetText}
                  onChangeText={setMonthlySavingsTargetText}
                  onBlur={async () => {
                    const n = Number(monthlySavingsTargetText || 0);
                    await setMonthlySavingsTarget(Number.isFinite(n) ? n : 0);
                  }}
                  placeholder="0"
                  placeholderTextColor={colors.textMuted}
                />
              </View>

              <Pressable
                style={({ pressed }) => [styles.spendingPlanButton, pressed && styles.spendingPlanButtonPressed]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/spending-plan');
                }}
              >
                <Text style={styles.spendingPlanButtonText}>View monthly spending plan</Text>
                <ChevronRight size={18} color={colors.textSecondary} />
              </Pressable>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connected Accounts</Text>
          {accountsLoading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading accounts...</Text>
            </View>
          ) : connectedAccounts.length === 0 ? (
            <View style={styles.emptyAccountsContainer}>
              <Building2 size={32} color={colors.textMuted} />
              <Text style={styles.emptyAccountsText}>No banks connected yet</Text>
            </View>
          ) : (
            connectedAccounts.map((account) => (
              <AccountCard key={account.id} account={account} />
            ))
          )}
          <Pressable 
            style={({ pressed }) => [styles.addBankButton, pressed && styles.addBankButtonPressed]}
            onPress={handleConnectBank}
          >
            <Plus size={20} color={colors.teal} />
            <Text style={styles.addBankText}>Connect Another Bank</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Lock size={20} color={colors.textSecondary} />}
              label="App Lock"
              value={getAppLockValue()}
              onPress={handleAppLockPress}
            />
            <SettingRow
              icon={<Bell size={20} color={colors.textSecondary} />}
              label="Notifications"
              hasSwitch
              switchValue={notificationsEnabled}
              onSwitchChange={setNotificationsEnabled}
            />
            <SettingRow
              icon={<Bell size={20} color={colors.textSecondary} />}
              label="Bill Reminders"
              hasSwitch
              switchValue={billRemindersEnabled}
              onSwitchChange={toggleBillReminders}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Download size={20} color={colors.textSecondary} />}
              label="Export Data"
              onPress={handleExportData}
            />
            <SettingRow
              icon={<Trash2 size={20} color={colors.expense} />}
              label="Delete All Data"
              onPress={handleDeleteData}
              danger
            />
          </View>
        </View>

        <View style={styles.section} onLayout={handleFinancialSupportLayout}>
          <Text style={styles.sectionTitle}>Financial Support</Text>
          <Text style={styles.sectionSubtitle}>Free, confidential help is available</Text>
          <View style={styles.helpCardsContainer}>
            {FINANCIAL_HELP_LINKS.map((org) => (
              <View key={org.id} style={styles.helpCard}>
                <View style={styles.helpCardHeader}>
                  <View style={styles.helpCardIcon}>
                    <Heart size={18} color={colors.teal} />
                  </View>
                  <View style={styles.helpCardInfo}>
                    <Text style={styles.helpCardName}>{org.name}</Text>
                    <Text style={styles.helpCardDescription}>{org.description}</Text>
                  </View>
                </View>
                {org.phone && (
                  <Text style={styles.helpCardPhone}>{org.phone}</Text>
                )}
                <View style={styles.helpCardActions}>
                  {org.phone && (
                    <Pressable
                      style={({ pressed }) => [
                        styles.helpCardButton,
                        styles.helpCardButtonPhone,
                        pressed && styles.helpCardButtonPressed,
                      ]}
                      onPress={() => handleCallPhone(org.phone!)}
                    >
                      <Phone size={14} color={colors.income} />
                      <Text style={styles.helpCardButtonTextPhone}>Call</Text>
                    </Pressable>
                  )}
                  <Pressable
                    style={({ pressed }) => [
                      styles.helpCardButton,
                      pressed && styles.helpCardButtonPressed,
                    ]}
                    onPress={() => handleOpenLink(org.url)}
                  >
                    <ExternalLink size={14} color={colors.teal} />
                    <Text style={styles.helpCardButtonText}>Visit</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Shield size={20} color={colors.textSecondary} />}
              label="Privacy Policy"
              onPress={handlePrivacyPolicy}
            />
            <SettingRow
              icon={<HelpCircle size={20} color={colors.textSecondary} />}
              label="Help & Support"
              onPress={handleHelpSupport}
            />
          </View>
        </View>

        <Text style={styles.versionText}>Tally v1.0.0</Text>
      </ScrollView>

      <PinEntryModal
        visible={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={handlePinSet}
        mode={pinModalMode}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  header: {
    marginTop: 8,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.text,
  },
  proCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warningMuted,
    borderRadius: 16,
    padding: 16,
    marginBottom: 32,
    borderWidth: 1,
    borderColor: colors.warning + '40',
  },
  proCardPressed: {
    opacity: 0.8,
  },
  proIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  proContent: {
    flex: 1,
    marginLeft: 12,
  },
  proTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 2,
  },
  proDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  proPlanCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginTop: 12,
  },
  proPlanLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  proPlanInput: {
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    backgroundColor: colors.backgroundTertiary,
    color: colors.text,
    fontSize: 16,
  },
  proPlanHint: {
    marginTop: 10,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 16,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  settingsGroup: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  settingRowPressed: {
    backgroundColor: colors.backgroundTertiary,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.backgroundTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconDanger: {
    backgroundColor: colors.expenseMuted,
  },
  settingLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    marginLeft: 12,
  },
  settingLabelDanger: {
    color: colors.expense,
  },
  settingValue: {
    fontSize: 14,
    color: colors.textMuted,
  },
  addBankButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.tealMuted,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    gap: 8,
  },
  addBankButtonPressed: {
    opacity: 0.7,
  },
  addBankText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.teal,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 16,
    marginBottom: 32,
  },
  loadingContainer: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  emptyAccountsContainer: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyAccountsText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 16,
    paddingHorizontal: 4,
    marginTop: -8,
  },
  helpCardsContainer: {
    gap: 12,
  },
  helpCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  helpCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  helpCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.tealMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpCardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  helpCardName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 2,
  },
  helpCardDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  helpCardPhone: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  helpCardActions: {
    flexDirection: 'row',
    gap: 10,
  },
  helpCardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.tealMuted,
    gap: 6,
  },
  helpCardButtonPhone: {
    backgroundColor: colors.incomeMuted,
  },
  helpCardButtonPressed: {
    opacity: 0.7,
  },
  helpCardButtonText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.teal,
  },
  helpCardButtonTextPhone: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.income,
  },
});
