import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { TrendingUp, TrendingDown, AlertCircle, Calendar, Coffee, X, Eye, ChevronDown, ChevronUp, Sparkles } from 'lucide-react-native';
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
        {/* ... (icon, content, actions) */}
      </Pressable>

      {foresight?.mlEnhanced && foresight.mlReasoning && (
        <View style={styles.mlBadge}>
          <Sparkles size={12} color={colors.purple} />
          <Text style={styles.mlText}>{foresight.mlReasoning}</Text>
        </View>
      )}

      {showActions && foresight?.recommendedActions && foresight.recommendedActions.length > 0 && (
        <View style={styles.actionsContainer}>
          {/* ... (recommended actions) */}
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
  mlBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.purpleMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
    marginTop: -4, // Overlap with the main card
  },
  mlText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.purple,
    fontStyle: 'italic',
  },
  // ... (other styles)
});
