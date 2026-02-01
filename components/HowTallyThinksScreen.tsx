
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
  Brain,
  Cpu,
  Sliders,
  FileText,
  AlertTriangle,
  GitBranch,
  Zap,
} from 'lucide-react-native';
import colors from '@/constants/colors';

interface HowTallyThinksScreenProps {
  onClose?: () => void;
}

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <View style={styles.sectionHeader}>
    {icon}
    <Text style={styles.sectionTitle}>{title}</Text>
  </View>
);

const BulletPoint: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <View style={styles.bulletItem}>
    <Text style={styles.bulletDot}>•</Text>
    <Text style={styles.bulletText}>{children}</Text>
  </View>
);

export default function HowTallyThinksScreen({
  onClose,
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
        <View style={styles.section}>
          <Text style={styles.intro}>
            Tally v2 introduces a privacy-first, on-device intelligence engine to enhance your financial foresight. This page explains how it works, what data it uses, and why it's built to be trustworthy.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<Shield size={20} color={colors.teal} />}
            title="Core Principles"
          />
          <BulletPoint>
            <Text style={styles.bold}>Local-first:</Text> All learning and analysis happens on your device. Nothing is sent to the cloud.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>Rule-led:</Text> The engine adjusts confidence, but deterministic rules still define financial outcomes.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>Explainable:</Text> Every insight aims to provide a clear 'why'.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>Conservative:</Text> When uncertain, Tally shows fewer, safer insights.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>Non-creepy:</Text> We follow the Uprise Standard: no profiling, no judgemental language.
          </BulletPoint>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<FileText size={20} color={colors.text} />}
            title="What the Engine Is (and Is Not)"
          />
          <Text style={styles.bodyText}>
            This engine is <Text style={styles.bold}>not a chatbot, not an LLM, and not a decision-maker</Text>. It is a signal amplifier layered on top of our existing foresight rules to provide more timely and relevant insights.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<GitBranch size={20} color={colors.purple} />}
            title="High-Level Architecture"
          />
          <Text style={styles.bodyText}>The engine has three layers:</Text>
          <View style={styles.layerCard}>
            <Text style={styles.layerNumber}>1</Text>
            <View style={styles.layerContent}>
              <Text style={styles.layerTitle}>Signal Extraction</Text>
              <Text style={styles.layerDescription}>Identifies patterns using rules and statistics from your financial data.</Text>
            </View>
          </View>
          <View style={styles.layerCard}>
            <Text style={styles.layerNumber}>2</Text>
            <View style={styles.layerContent}>
              <Text style={styles.layerTitle}>Local ML Confidence Layer</Text>
              <Text style={styles.layerDescription}>Uses on-device machine learning to adjust the confidence of signals.</Text>
            </View>
          </View>
          <View style={styles.layerCard}>
            <Text style={styles.layerNumber}>3</Text>
            <View style={styles.layerContent}>
              <Text style={styles.layerTitle}>Presentation & Guardrails</Text>
              <Text style={styles.layerDescription}>Ensures insights are presented clearly, with safety and transparency.</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<Brain size={20} color={colors.purple} />}
            title="On-Device Training & Learning"
          />
           <BulletPoint>
            <Text style={styles.bold}>Training Data:</Text> The engine learns from your normalised transactions, spending habits, income schedule, and balance history.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>Models:</Text> It uses standard models like Isolation Forest for anomaly detection and lightweight gradient boosting for risk classification.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>Privacy:</Text> Models are trained incrementally on your device. Training only runs when your device is idle or charging. Your model state is encrypted and never leaves your device.
          </BulletPoint>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<AlertTriangle size={20} color={colors.warning} />}
            title="Confidence & Guardrails"
          />
          <Text style={styles.bodyText}>
            The ML models only output confidence scores. They do not create new foresights. If confidence is below a certain threshold, Tally falls back to the deterministic rules. Uncertainty is always displayed where applicable.
          </Text>
        </View>
        
        <View style={styles.section}>
          <SectionHeader
            icon={<Lock size={20} color={colors.expense} />}
            title="Ethics & Non-Creepiness (Uprise Standard)"
          />
          <BulletPoint>No emotional manipulation.</BulletPoint>
          <BulletPoint>No judgemental language.</BulletPoint>
          <BulletPoint>No behavioural scoring labels.</BulletPoint>
          <BulletPoint>No cloud profiling.</BulletPoint>
          <BulletPoint>You can disable learning at any time.</BulletPoint>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<Sliders size={20} color={colors.text} />}
            title="User Controls"
          />
          <Text style={styles.bodyText}>You have full control:</Text>
          <BulletPoint>Enable or disable the learning engine.</BulletPoint>
          <BulletPoint>Clear the learned model at any time.</BulletPoint>
          <BulletPoint>View the data sources used for learning.</BulletPoint>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<Cpu size={20} color={colors.text} />}
            title="Performance & Safety"
          />
          <Text style={styles.bodyText}>
            The engine is designed to be lightweight and efficient, with strict limits on CPU and memory usage. It is also battery-aware and will not run when your device is low on power.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeader
            icon={<GitBranch size={20} color={colors.text} />}
            title="Rollout Plan"
          />
          <BulletPoint>
            <Text style={styles.bold}>v2.0:</Text> Core engine with rules and confidence ML.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>v2.1:</Text> Improved anomaly ranking.
          </BulletPoint>
          <BulletPoint>
            <Text style={styles.bold}>v2.2:</Text> Optional explanation tone refinement.
          </BulletPoint>
        </View>

        <View style={[styles.section, styles.lastSection]}>
          <SectionHeader
            icon={<Zap size={20} color={colors.purple} />}
            title="The Future: The Lumen Bridge"
          />
          <Text style={styles.bodyText}>
            Tally is the precursor to Lumen, a future app designed to help neurodiverse, overloaded, and stressed individuals organise and calm their life.
          </Text>
          <Text style={styles.bodyText}>
            The "Lumen Bridge" will be a privacy-first connection that allows Tally to share aggregated financial signals—never raw transaction details—with Lumen. This will help you understand the relationship between your spending habits and your well-being, empowering true self-awareness.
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
    marginBottom: 24,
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
    gap: 10,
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
  },
  bold: {
    fontWeight: '700',
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    paddingLeft: 8,
  },
  bulletDot: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    marginRight: 8,
  },
  bulletText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  layerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  layerNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.purple,
    marginRight: 16,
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
    borderLeftColor: colors.purple,
  },
  exampleText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
});

