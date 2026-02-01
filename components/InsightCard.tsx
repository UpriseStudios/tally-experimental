import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { TrendingUp, TrendingDown, AlertCircle, Calendar, Coffee, X, Eye, ChevronDown, ChevronUp } from 'lucide-react-native';
import { Insight } from '@/types';
import { Foresight } from '@/services/foresights';
import colors from '@/constants/colors';

interface InsightCardProps {
  insight: Insight | Foresight;
  onDismiss?: () => void;
  onPress?: () => void;
  isForesight?: boolean;
}

export default function InsightCard({ insight, onDismiss, onPress, isForesight }: InsightCardProps) {
  const [showActions, setShowActions] = useState(false);
  const foresight = isForesight ? (insight as Foresight) : null;

  const getIconAndColor = () => {
    // Special handling for foresights
    if (isForesight && foresight) {
      const baseColors = {
        alert: { color: colors.expense, bgColor: colors.expenseMuted },
        warning: { color: colors.warning, bgColor: colors.warningMuted },
        info: { color: colors.teal, bgColor: colors.tealMuted },
      };
      return { Icon: Eye, ...baseColors[foresight.severity || 'info'] };
    }

    switch (insight.type) {
      case 'baseline_shift':
        return { 
          Icon: insight.percentChange && insight.percentChange > 0 ? TrendingUp : TrendingDown, 
          color: colors.warning,
          bgColor: colors.warningMuted,
        };
      case 'new_recurring':
        return { Icon: AlertCircle, color: colors.blue, bgColor: colors.blueMuted };
      case 'quiet_leak':
        return { Icon: Coffee, color: colors.purple, bgColor: colors.purpleMuted };
      case 'forecast':
        return { Icon: Calendar, color: colors.teal, bgColor: colors.tealMuted };
      default:
        return { Icon: AlertCircle, color: colors.textSecondary, bgColor: colors.backgroundTertiary };
    }
  };

  const { Icon, color, bgColor } = getIconAndColor();

  return (
    <View style={styles.wrapper}>
      <Pressable 
        style={({ pressed }) => [styles.container, pressed && styles.pressed]}
        onPress={onPress || (foresight?.recommendedActions ? () => setShowActions(!showActions) : undefined)}
      >
        <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
          <Icon size={20} color={color} />
        </View>
        
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{insight.title}</Text>
            {foresight?.timeframe && (
              <Text style={styles.timeframe}>{foresight.timeframe}</Text>
            )}
          </View>
          <Text style={styles.description} numberOfLines={showActions ? undefined : 2}>
            {insight.description}
          </Text>
          {foresight?.impact && !showActions && (
            <View style={styles.metadataRow}>
              <View style={[
                styles.impactBadge,
                foresight.impact === 'high' && styles.impactHigh,
                foresight.impact === 'medium' && styles.impactMedium,
              ]}>
                <Text style={[
                  styles.impactText,
                  foresight.impact === 'high' && styles.impactTextHigh,
                ]}>
                  {foresight.impact === 'high' ? 'High impact' : foresight.impact === 'medium' ? 'Medium impact' : 'Low impact'}
                </Text>
              </View>
            </View>
          )}
        </View>
        
        <View style={styles.actions}>
          {foresight?.recommendedActions && foresight.recommendedActions.length > 0 && (
            <Pressable
              style={styles.expandButton}
              onPress={() => setShowActions(!showActions)}
              hitSlop={8}
            >
              {showActions ? (
                <ChevronUp size={16} color={colors.textMuted} />
              ) : (
                <ChevronDown size={16} color={colors.textMuted} />
              )}
            </Pressable>
          )}
          {onDismiss && (
            <Pressable 
              style={styles.dismissButton}
              onPress={onDismiss}
              hitSlop={8}
            >
              <X size={16} color={colors.textMuted} />
            </Pressable>
          )}
        </View>
      </Pressable>

      {/* Recommended Actions */}
      {showActions && foresight?.recommendedActions && foresight.recommendedActions.length > 0 && (
        <View style={styles.actionsContainer}>
          <Text style={styles.actionsTitle}>Recommended actions:</Text>
          {foresight.recommendedActions.map((action, index) => (
            <View key={index} style={styles.actionItem}>
              <View style={styles.actionBullet} />
              <Text style={styles.actionText}>{action}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 12,
  },
  container: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
    flex: 1,
    marginRight: 8,
  },
  timeframe: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: colors.teal,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: colors.tealMuted,
    borderRadius: 6,
  },
  description: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  metadataRow: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 8,
  },
  impactBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.backgroundTertiary,
  },
  impactHigh: {
    backgroundColor: colors.expenseMuted,
  },
  impactMedium: {
    backgroundColor: colors.warningMuted,
  },
  impactText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  impactTextHigh: {
    color: colors.expense,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  expandButton: {
    padding: 4,
    marginLeft: 8,
  },
  dismissButton: {
    padding: 4,
    marginLeft: 8,
  },
  actionsContainer: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  actionsTitle: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  actionBullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.teal,
    marginTop: 7,
    marginRight: 10,
  },
  actionText: {
    flex: 1,
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
});
