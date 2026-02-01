/**
 * Learning Enable Modal
 * 
 * Shows when user enables learning for the first time.
 * Provides clear explanation and informed consent.
 * 
 * Principles:
 * - Transparent about what learning does
 * - Clear opt-in (not tricky)
 * - Link to full explanation
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from 'react';
import { Brain, Lock, Shield, TrendingUp, ExternalLink } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';

interface LearningEnableModalProps {
  visible: boolean;
  onEnable: () => void;
  onCancel: () => void;
  onLearnMore: () => void;
}

export default function LearningEnableModal({
  visible,
  onEnable,
  onCancel,
  onLearnMore,
}: LearningEnableModalProps) {
  const handleEnable = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onEnable();
  };

  const handleCancel = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onCancel();
  };

  const handleLearnMore = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onLearnMore();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Icon */}
            <View style={styles.iconContainer}>
              <Brain size={40} color={colors.purple} />
            </View>

            {/* Title */}
            <Text style={styles.title}>Enable Learning?</Text>

            {/* Description */}
            <Text style={styles.description}>
              Learning helps Tally spot unusual patterns earlier by understanding what's normal for you.
            </Text>

            {/* What It Does */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <TrendingUp size={18} color={colors.purple} />
                <Text style={styles.sectionTitle}>What learning does:</Text>
              </View>
              
              <View style={styles.bulletList}>
                <View style={styles.bulletItem}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.bulletText}>
                    Learns your typical spending patterns
                  </Text>
                </View>
                <View style={styles.bulletItem}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.bulletText}>
                    Adjusts confidence in predictions
                  </Text>
                </View>
                <View style={styles.bulletItem}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.bulletText}>
                    Helps catch unusual activity sooner
                  </Text>
                </View>
              </View>
            </View>

            {/* Privacy Guarantees */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Lock size={18} color={colors.income} />
                <Text style={styles.sectionTitle}>Privacy guarantees:</Text>
              </View>
              
              <View style={styles.bulletList}>
                <View style={styles.bulletItem}>
                  <Shield size={14} color={colors.income} />
                  <Text style={styles.bulletText}>
                    All analysis happens on your phone
                  </Text>
                </View>
                <View style={styles.bulletItem}>
                  <Shield size={14} color={colors.income} />
                  <Text style={styles.bulletText}>
                    No data uploaded or shared
                  </Text>
                </View>
                <View style={styles.bulletItem}>
                  <Shield size={14} color={colors.income} />
                  <Text style={styles.bulletText}>
                    You can turn it off anytime
                  </Text>
                </View>
              </View>
            </View>

            {/* Important Note */}
            <View style={styles.noteCard}>
              <Text style={styles.noteText}>
                Learning doesn't create new insights — it only adjusts how confidently Tally alerts you.
              </Text>
            </View>

            {/* Learn More Link */}
            <Pressable
              style={styles.learnMoreButton}
              onPress={handleLearnMore}
            >
              <Text style={styles.learnMoreText}>How Tally Thinks</Text>
              <ExternalLink size={16} color={colors.purple} />
            </Pressable>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              style={[styles.button, styles.cancelButton]}
              onPress={handleCancel}
            >
              <Text style={styles.cancelButtonText}>Not Now</Text>
            </Pressable>

            <Pressable
              style={[styles.button, styles.enableButton]}
              onPress={handleEnable}
            >
              <Text style={styles.enableButtonText}>Enable Learning</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: colors.background,
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.purpleMuted,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  bulletList: {
    gap: 10,
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.purple,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  noteCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    borderLeftWidth: 3,
    borderLeftColor: colors.purple,
  },
  noteText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  learnMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  learnMoreText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.purple,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  enableButton: {
    backgroundColor: colors.purple,
  },
  enableButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
