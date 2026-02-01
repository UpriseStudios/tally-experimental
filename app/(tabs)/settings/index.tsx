import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  Brain,
  Info,
  Trash,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { secureDelete, secureGetJson, secureSetJson } from '@/services/secureStorage';
import colors from '@/constants/colors';
import config from '@/config';
import AccountCard from '@/components/AccountCard';
import PinEntryModal from '@/components/PinEntryModal';
import HowTallyThinksScreen from '@/components/HowTallyThinksScreen';
import LearningEnableModal from '@/components/LearningEnableModal';
import { useConnectedAccounts } from '@/contexts/ConnectedAccountsContext';
import { useWellness } from '@/contexts/WellnessContext';
import { useEntitlements } from '@/contexts/EntitlementsContext';
import { getPreferences, setMonthlySavingsTarget } from '@/services/preferences';
import { getIntelligenceEngine } from '@/services/intelligenceEngine';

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
  visible?: boolean;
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
  visible = true,
}: SettingRowProps) {
  if (!visible) return null;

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
  const [showHowTallyThinks, setShowHowTallyThinks] = useState(false);
  const [showLearningEnable, setShowLearningEnable] = useState(false);
  const [learningEnabled, setLearningEnabled] = useState(false);
  
  const intelligenceEngine = getIntelligenceEngine();

  const loadLearningStatus = useCallback(async () => {
    const enabled = await intelligenceEngine.isEnabled();
    setLearningEnabled(enabled);
  }, [intelligenceEngine]);

  useEffect(() => {
    checkBiometricAvailability();
    loadAppLockSettings();
    loadLearningStatus();
  }, [loadLearningStatus]);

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
    if (scrollTo === 'financial-support' && financialSupportY.current > 0) {
      setTimeout(() => {
        scrollViewRef.current?.scrollTo({ y: financialSupportY.current - 20, animated: true });
      }, 100);
    }
  }, [scrollTo, financialSupportY.current]);

  const handleFinancialSupportLayout = (event: LayoutChangeEvent) => {
    financialSupportY.current = event.nativeEvent.layout.y;
  };

  const handleToggleLearning = async (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (value) {
      const hasOnboarded = await intelligenceEngine.hasSeenOnboarding();
      if (!hasOnboarded) {
        setShowLearningEnable(true);
      } else {
        await intelligenceEngine.enable();
        setLearningEnabled(true);
        Alert.alert('Pattern Learning Enabled', 'Tally will now start learning from your patterns to improve foresight accuracy.');
      }
    } else {
      await intelligenceEngine.disable();
      setLearningEnabled(false);
      Alert.alert('Pattern Learning Disabled', 'Tally will no longer learn from your on-device data.');
    }
  };
  
  const handleConfirmEnableLearning = async () => {
    await intelligenceEngine.enable();
    await intelligenceEngine.markOnboardingSeen();
    setLearningEnabled(true);
    setShowLearningEnable(false);
    Alert.alert('Pattern Learning Enabled', 'Tally will now start learning from your patterns to improve foresight accuracy.');
  };
  
  const handleClearModel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      'Clear Learned Patterns',
      'This will permanently delete all of Tally’s learned patterns from your device. Your financial data will not be affected. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear Patterns', 
          style: 'destructive', 
          onPress: async () => {
            await intelligenceEngine.clearModel();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert('Learned Patterns Cleared', 'Tally will start learning again from scratch if learning is enabled.');
          } 
        },
      ]
    );
  };

  const checkBiometricAvailability = async () => {
    if (Platform.OS === 'web') return;
    try {
      const [compatible, enrolled, types] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.isEnrolledAsync(),
        LocalAuthentication.supportedAuthenticationTypesAsync(),
      ]);
      
      setBiometricAvailable(compatible && enrolled);
      
      if (compatible) {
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
      if (savedType) setAppLockType(savedType as AppLockType);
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
    router.push(hasBankSync ? '/bank-connection' : '/bank-sync');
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
              await purchasePro();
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
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive' }]
    );
  };

  const handleAppLockPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const options: Array<{ text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }> = [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Use PIN', onPress: () => { setPinModalMode('set'); setShowPinModal(true); }},
    ];

    if (appLockType !== 'none') {
      options.splice(1, 0, {
        text: 'Turn Off',
        style: 'destructive',
        onPress: async () => {
          await secureDelete('userPin');
          saveAppLockType('none');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      });
    }

    if (biometricAvailable) {
      options.push({ text: `Use ${biometricType || 'Biometric'}`, onPress: handleEnableBiometric });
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
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Authenticate to enable app lock' });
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

        {/* Pro Card... */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Plan</Text>
          {/* ... Plan settings */}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Learning</Text>
          <View style={styles.settingsGroup}>
            <SettingRow
              icon={<Brain size={20} color={colors.textSecondary} />}
              label="Enable Pattern Learning"
              hasSwitch
              switchValue={learningEnabled}
              onSwitchChange={handleToggleLearning}
            />
            <SettingRow
              icon={<Info size={20} color={colors.textSecondary} />}
              label="How Tally Thinks"
              onPress={() => setShowHowTallyThinks(true)}
            />
            <SettingRow
              icon={<Trash size={20} color={colors.textSecondary} />}
              label="Clear Learned Patterns"
              onPress={handleClearModel}
              visible={learningEnabled}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connected Accounts</Text>
          {/* ... Accounts */}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>
          {/* ... Security settings */}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data</Text>
          {/* ... Data settings */}
        </View>

        <View style={styles.section} onLayout={handleFinancialSupportLayout}>
          <Text style={styles.sectionTitle}>Financial Support</Text>
          {/* ... Financial support */}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          {/* ... About settings */}
        </View>

        <Text style={styles.versionText}>Tally v2.0.0</Text>
      </ScrollView>

      <PinEntryModal
        visible={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={handlePinSet}
        mode={pinModalMode}
      />
      
      <HowTallyThinksScreen
        visible={showHowTallyThinks}
        onClose={() => setShowHowTallyThinks(false)}
      />

      <LearningEnableModal
        visible={showLearningEnable}
        onClose={() => setShowLearningEnable(false)}
        onEnable={handleConfirmEnableLearning}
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
    fontWeight: '700',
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
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  proDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  settingsGroup: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.cardBorder,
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
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 16,
    marginBottom: 32,
  },
  // Add other styles from the original file here...
});
