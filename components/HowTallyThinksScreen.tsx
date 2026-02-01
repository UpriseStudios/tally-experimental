/**
 * How Tally Thinks Screen
 * 
 * Transparency page explaining how Tally analyzes finances.
 * Shows when:
 * - User taps "How Tally Thinks" in settings
 * - User enables learning for the first time
 * 
 * Tone: Calm, transparent, trust-building
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  X,
  Shield,
  Lock,
  TrendingUp,
  Brain,
  AlertCircle,
  CheckCircle,
  Eye,
} from 'lucide-react-native';
import colors from '@/constants/colors';

interface HowTallyThinksScreenProps {
  onClose?: () => void;
  showAsModal?: boolean;
}

export default function HowTallyThinksScreen({
  onClose,
  showAsModal = false,
}: HowTallyThinksScreenProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      router.back();
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>How Tally Thinks</Text>
        <Pressable
          style={styles.closeButton}
          onPress={handleClose}
          hitSlop={8}
        >
          <X size={24} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Introduction */}
        <View style={styles.section}>
          <Text style={styles.intro}>
            Tally is designed to help you feel calmer and more in control of your money — without judging, profiling, or selling your data.
          </Text>
          <Text style={styles.intro}>
            This page explains, in plain language, how Tally analyses your finances and why you can trust it.
          </Text>
        </View>

        {/* What Tally Is (and Is Not) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Eye size={20} color={colors.text} />
            <Text style={styles.sectionTitle}>What Tally Is (and Is Not)</Text>
          </View>
          
          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Tally is <Text style={styles.bold}>not a chatbot</Text></Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Tally does <Text style={styles.bold}>not give financial advice</Text></Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Tally does <Text style={styles.bold}>not compare you to other people</Text></Text>
            </View>
          </View>

          <Text style={styles.bodyText}>
            Tally is a personal finance companion that looks for patterns in your own data and highlights what matters.
          </Text>
        </View>

        {/* Your Data Stays on Your Device */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Lock size={20} color={colors.income} />
            <Text style={styles.sectionTitle}>Your Data Stays on Your Device</Text>
          </View>
          
          <Text style={styles.bodyText}>
            All analysis happens on your phone:
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <CheckCircle size={16} color={colors.income} />
              <Text style={styles.bulletText}>Your transactions are never uploaded for profiling</Text>
            </View>
            <View style={styles.bulletItem}>
              <CheckCircle size={16} color={colors.income} />
              <Text style={styles.bulletText}>No one else's data is used to judge you</Text>
            </View>
            <View style={styles.bulletItem}>
              <CheckCircle size={16} color={colors.income} />
              <Text style={styles.bulletText}>There is no advertising or behavioural scoring</Text>
            </View>
          </View>

          <Text style={styles.highlight}>
            You can turn learning off at any time.
          </Text>
        </View>

        {/* How Insights Are Created */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <TrendingUp size={20} color={colors.purple} />
            <Text style={styles.sectionTitle}>How Insights Are Created</Text>
          </View>
          
          <Text style={styles.bodyText}>
            Tally uses two layers working together:
          </Text>

          <View style={styles.layerCard}>
            <Text style={styles.layerNumber}>1.</Text>
            <View style={styles.layerContent}>
              <Text style={styles.layerTitle}>Financial rules (always on)</Text>
              <Text style={styles.layerDescription}>
                Deterministic logic that looks for specific patterns
              </Text>
            </View>
          </View>

          <View style={styles.layerCard}>
            <Text style={styles.layerNumber}>2.</Text>
            <View style={styles.layerContent}>
              <Text style={styles.layerTitle}>Optional learning (confidence only)</Text>
              <Text style={styles.layerDescription}>
                Adjusts how early or confidently Tally alerts you
              </Text>
            </View>
          </View>

          <Text style={styles.highlight}>
            Rules decide what matters. Learning only adjusts confidence.
          </Text>
        </View>

        {/* Financial Rules */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Shield size={20} color={colors.teal} />
            <Text style={styles.sectionTitle}>Financial Rules (The Foundation)</Text>
          </View>
          
          <Text style={styles.bodyText}>
            Rules look for things like:
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Bills coming up soon</Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Spending rising faster than usual</Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Subscriptions that are rarely used</Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>How long your money would last if income stopped</Text>
            </View>
          </View>

          <Text style={styles.bodyText}>
            These rules are deterministic and predictable.
          </Text>
        </View>

        {/* Learning & Pattern Detection */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Brain size={20} color={colors.purple} />
            <Text style={styles.sectionTitle}>Learning & Pattern Detection</Text>
          </View>
          
          <Text style={styles.bodyText}>
            If learning is enabled, Tally gradually learns:
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>Your usual spending rhythm</Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>How variable your weeks are</Text>
            </View>
            <View style={styles.bulletItem}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>What is normal <Text style={styles.italic}>for you</Text></Text>
            </View>
          </View>

          <Text style={styles.bodyText}>
            This helps Tally spot unusual patterns earlier — not to judge, but to warn.
          </Text>
        </View>

        {/* Confidence & Uncertainty */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AlertCircle size={20} color={colors.warning} />
            <Text style={styles.sectionTitle}>Confidence & Uncertainty</Text>
          </View>
          
          <Text style={styles.bodyText}>
            Tally never pretends to be certain when it is not.
          </Text>

          <Text style={styles.bodyText}>
            If there is not enough data, you will see messages like:
          </Text>

          <View style={styles.exampleCard}>
            <Text style={styles.exampleText}>
              "Not enough history yet — this improves after 30 days."
            </Text>
          </View>

          <Text style={styles.highlight}>
            When confidence is low, Tally shows fewer insights, not more.
          </Text>
        </View>

        {/* What Tally Will Never Do */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Shield size={20} color={colors.expense} />
            <Text style={styles.sectionTitle}>What Tally Will Never Do</Text>
          </View>
          
          <View style={styles.neverList}>
            <View style={styles.neverItem}>
              <X size={16} color={colors.expense} />
              <Text style={styles.neverText}>
                It will never label you as 'good' or 'bad' with money
              </Text>
            </View>
            <View style={styles.neverItem}>
              <X size={16} color={colors.expense} />
              <Text style={styles.neverText}>
                It will never manipulate emotions or urgency
              </Text>
            </View>
            <View style={styles.neverItem}>
              <X size={16} color={colors.expense} />
              <Text style={styles.neverText}>
                It will never sell or share your financial behaviour
              </Text>
            </View>
            <View style={styles.neverItem}>
              <X size={16} color={colors.expense} />
              <Text style={styles.neverText}>
                It will never pressure you to spend or invest
              </Text>
            </View>
          </View>
        </View>

        {/* You Are Always in Control */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <CheckCircle size={20} color={colors.income} />
            <Text style={styles.sectionTitle}>You Are Always in Control</Text>
          </View>
          
          <Text style={styles.bodyText}>
            You can:
          </Text>

          <View style={styles.bulletList}>
            <View style={styles.bulletItem}>
              <CheckCircle size={16} color={colors.income} />
              <Text style={styles.bulletText}>Turn learning on or off</Text>
            </View>
            <View style={styles.bulletItem}>
              <CheckCircle size={16} color={colors.income} />
              <Text style={styles.bulletText}>Clear learned patterns</Text>
            </View>
            <View style={styles.bulletItem}>
              <CheckCircle size={16} color={colors.income} />
              <Text style={styles.bulletText}>Use Tally without bank connections</Text>
            </View>
          </View>

          <Text style={styles.highlight}>
            Tally works for you — not the other way around.
          </Text>
        </View>

        {/* Why This Matters */}
        <View style={[styles.section, styles.lastSection]}>
          <View style={styles.sectionHeader}>
            <Shield size={20} color={colors.purple} />
            <Text style={styles.sectionTitle}>Why This Matters</Text>
          </View>
          
          <Text style={styles.bodyText}>
            Money apps often overwhelm, shame, or push behaviour.
          </Text>

          <Text style={styles.finalMessage}>
            Tally is designed to reduce noise, surface what matters, and help you make calmer decisions over time.
          </Text>
        </View>
      </ScrollView>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  closeButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 32,
  },
  lastSection: {
    marginBottom: 0,
  },
  intro: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
    marginBottom: 12,
  },
  bold: {
    fontWeight: '700',
  },
  italic: {
    fontStyle: 'italic',
  },
  highlight: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
    fontWeight: '600',
    marginTop: 8,
    paddingLeft: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.purple,
  },
  bulletList: {
    marginVertical: 8,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 10,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.textSecondary,
    marginTop: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  layerCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  layerNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.purple,
    marginRight: 12,
  },
  layerContent: {
    flex: 1,
  },
  layerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  layerDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  exampleCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
  },
  exampleText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  neverList: {
    marginTop: 8,
  },
  neverItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 10,
  },
  neverText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  finalMessage: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
});
