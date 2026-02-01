/**
 * Connect to Lumen Screen
 * 
 * Privacy-first consent screen for Lumen Bridge.
 * User explicitly chooses what to share.
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Shield,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  AlertTriangle,
  Info,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { SignalScope, ConsentDuration } from '@/bridge/types';
import { getConsent, enableConsent, isConsentActive, getConsentStatus } from '@/bridge/consentStore';
import { revokeBridge } from '@/bridge/revoke';
import { isAuthenticated } from '@/bridge/publishSignals';

interface ScopeOption {
  scope: SignalScope;
  title: string;
  description: string;
  icon: React.ReactNode;
  required?: boolean;
}

const SCOPE_OPTIONS: ScopeOption[] = [
  {
    scope: 'signals:safe_to_spend',
    title: 'Safe to Spend & Runway',
    description: 'Your available balance after upcoming bills',
    icon: <Shield size={20} color={colors.teal} />,
  },
  {
    scope: 'signals:upcoming_bills',
    title: 'Upcoming Bills',
    description: 'Count and total of bills in next 7 days',
    icon: <Clock size={20} color={colors.purple} />,
  },
  {
    scope: 'signals:subscriptions',
    title: 'Subscription Alerts',
    description: 'High-confidence recurring charges only',
    icon: <Sparkles size={20} color={colors.warning} />,
  },
  {
    scope: 'signals:stress',
    title: 'Emotional Wellness (Optional)',
    description: 'Mood + financial stress indicator',
    icon: <AlertTriangle size={20} color={colors.expense} />,
    required: false,
  },
];

const DURATION_OPTIONS: Array<{ value: ConsentDuration; label: string; description: string }> = [
  { value: 'until_revoked', label: 'Until I revoke', description: 'Recommended' },
  { value: '24_hours', label: '24 hours', description: 'Auto-expires' },
  { value: '7_days', label: '7 days', description: 'Auto-expires' },
];

export default function ConnectLumenScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [selectedScopes, setSelectedScopes] = useState<SignalScope[]>([]);
  const [duration, setDuration] = useState<ConsentDuration>('until_revoked');
  const [status, setStatus] = useState<any>(null);

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const [active, auth, consentStatus] = await Promise.all([
        isConsentActive(),
        isAuthenticated(),
        getConsentStatus(),
      ]);

      setConnected(active);
      setAuthenticated(auth);
      setStatus(consentStatus);

      if (active) {
        const consent = await getConsent();
        setSelectedScopes(consent.scopes);
      }
    } catch (error) {
      console.error('Error loading status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleScope = (scope: SignalScope) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    setSelectedScopes(prev => {
      if (prev.includes(scope)) {
        return prev.filter(s => s !== scope);
      } else {
        return [...prev, scope];
      }
    });
  };

  const handleEnableSharing = async () => {
    if (selectedScopes.length === 0) {
      Alert.alert('No scopes selected', 'Please select at least one type of data to share.');
      return;
    }

    if (!authenticated) {
      Alert.alert(
        'Sign in required',
        'You need to sign in to connect Tally with Lumen. This creates a secure link between your apps.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Sign in', onPress: () => {
            // Navigate to auth screen
            Alert.alert('Coming soon', 'Sign in flow will be implemented here');
          }},
        ]
      );
      return;
    }

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setLoading(true);

      await enableConsent(selectedScopes, duration);

      Alert.alert(
        'Sharing enabled',
        'Tally will now share your selected financial signals with Lumen. You can revoke this anytime.',
        [{ text: 'OK', onPress: () => loadStatus() }]
      );
    } catch (error) {
      console.error('Error enabling sharing:', error);
      Alert.alert('Error', 'Failed to enable sharing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStopSharing = () => {
    Alert.alert(
      'Stop sharing?',
      'This will:\n• Disable sharing in Tally\n• Delete your data from Lumen Bridge\n• Keep your Tally data safe\n\nYou can reconnect anytime.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop sharing',
          style: 'destructive',
          onPress: async () => {
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setLoading(true);

              const result = await revokeBridge();

              if (result.success) {
                Alert.alert(
                  'Sharing stopped',
                  'Your data has been removed from Lumen Bridge.',
                  [{ text: 'OK', onPress: () => loadStatus() }]
                );
              } else {
                Alert.alert('Error', `Failed to stop sharing: ${result.errors.join(', ')}`);
              }
            } catch (error) {
              console.error('Error stopping sharing:', error);
              Alert.alert('Error', 'Failed to stop sharing. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loading && !status) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.teal} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>Cancel</Text>
          </Pressable>
          <Text style={styles.title}>Connect to Lumen</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Connection Status */}
        {connected && status && (
          <View style={styles.statusCard}>
            <View style={styles.statusIcon}>
              <CheckCircle2 size={24} color={colors.income} />
            </View>
            <View style={styles.statusContent}>
              <Text style={styles.statusTitle}>Connected</Text>
              <Text style={styles.statusSubtitle}>
                Sharing {status.scopeCount} signal{status.scopeCount > 1 ? 's' : ''}
                {status.expiresIn && ` • Expires in ${status.expiresIn}`}
              </Text>
              {status.lastShared && (
                <Text style={styles.statusTimestamp}>
                  Last shared: {new Date(status.lastShared).toLocaleString()}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Privacy Notice */}
        <View style={styles.privacyNotice}>
          <Info size={20} color={colors.teal} />
          <Text style={styles.privacyText}>
            <Text style={styles.privacyBold}>Privacy first:</Text> Only aggregated signals are shared.
            No transaction details, no merchants, no statements.
          </Text>
        </View>

        {/* What gets shared */}
        <Text style={styles.sectionTitle}>What to share</Text>
        <Text style={styles.sectionSubtitle}>Choose which signals Lumen can access</Text>

        {SCOPE_OPTIONS.map((option) => (
          <Pressable
            key={option.scope}
            style={[
              styles.scopeCard,
              selectedScopes.includes(option.scope) && styles.scopeCardActive,
            ]}
            onPress={() => handleToggleScope(option.scope)}
          >
            <View style={styles.scopeIcon}>{option.icon}</View>
            <View style={styles.scopeContent}>
              <Text style={styles.scopeTitle}>{option.title}</Text>
              <Text style={styles.scopeDescription}>{option.description}</Text>
            </View>
            <Switch
              value={selectedScopes.includes(option.scope)}
              onValueChange={() => handleToggleScope(option.scope)}
              trackColor={{ false: colors.cardBorder, true: colors.teal }}
              thumbColor={colors.background}
            />
          </Pressable>
        ))}

        {/* Duration */}
        <Text style={styles.sectionTitle}>Duration</Text>
        {DURATION_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            style={[
              styles.durationCard,
              duration === option.value && styles.durationCardActive,
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setDuration(option.value);
            }}
          >
            <View style={styles.durationContent}>
              <Text style={styles.durationLabel}>{option.label}</Text>
              <Text style={styles.durationDescription}>{option.description}</Text>
            </View>
            {duration === option.value && (
              <CheckCircle2 size={20} color={colors.teal} />
            )}
          </Pressable>
        ))}

        {/* What won't be shared */}
        <View style={styles.notSharedCard}>
          <XCircle size={20} color={colors.textMuted} />
          <View style={styles.notSharedContent}>
            <Text style={styles.notSharedTitle}>Never shared</Text>
            <Text style={styles.notSharedText}>
              • Individual transactions{'\n'}
              • Merchant names{'\n'}
              • Account numbers{'\n'}
              • Bank statements
            </Text>
          </View>
        </View>

        {/* Actions */}
        {connected ? (
          <Pressable
            style={[styles.button, styles.buttonDanger]}
            onPress={handleStopSharing}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={styles.buttonText}>Stop Sharing</Text>
            )}
          </Pressable>
        ) : (
          <Pressable
            style={[
              styles.button,
              styles.buttonPrimary,
              selectedScopes.length === 0 && styles.buttonDisabled,
            ]}
            onPress={handleEnableSharing}
            disabled={loading || selectedScopes.length === 0}
          >
            {loading ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={styles.buttonText}>Enable Sharing</Text>
            )}
          </Pressable>
        )}

        <Text style={styles.disclaimer}>
          You can revoke access instantly at any time. All your data will be deleted from Lumen Bridge.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 16,
    color: colors.teal,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
  placeholder: {
    width: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.textMuted,
  },
  statusCard: {
    flexDirection: 'row',
    backgroundColor: colors.incomeMuted,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.income + '30',
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  statusContent: {
    flex: 1,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  statusSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  statusTimestamp: {
    fontSize: 11,
    color: colors.textMuted,
  },
  privacyNotice: {
    flexDirection: 'row',
    backgroundColor: colors.tealMuted,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  privacyText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  privacyBold: {
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  scopeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  scopeCardActive: {
    borderColor: colors.teal,
    backgroundColor: colors.tealMuted,
  },
  scopeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  scopeContent: {
    flex: 1,
  },
  scopeTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  scopeDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  durationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  durationCardActive: {
    borderColor: colors.teal,
    backgroundColor: colors.tealMuted,
  },
  durationContent: {
    flex: 1,
  },
  durationLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  durationDescription: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  notSharedCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    marginBottom: 24,
    gap: 12,
  },
  notSharedContent: {
    flex: 1,
  },
  notSharedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 8,
  },
  notSharedText: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 20,
  },
  button: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  buttonPrimary: {
    backgroundColor: colors.teal,
  },
  buttonDanger: {
    backgroundColor: colors.expense,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  disclaimer: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
