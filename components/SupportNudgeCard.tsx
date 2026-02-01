
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Zap } from 'lucide-react-native'; // Or another suitable icon
import colors from '@/constants/colors';

interface SupportNudgeCardProps {
  title: string;
  message: string;
  onPress?: () => void;
}

/**
 * A card used to display gentle, supportive nudges based on spending behaviors.
 * Part of the "Mindful Moments" feature.
 */
const SupportNudgeCard: React.FC<SupportNudgeCardProps> = ({ title, message, onPress }) => {
  return (
    <Pressable style={styles.container} onPress={onPress}>
        <View style={styles.iconContainer}>
            <Zap size={22} color={colors.purple} />
        </View>
        <View style={styles.textContainer}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
        </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  iconContainer: {
    marginRight: 16,
    backgroundColor: 'rgba(124, 92, 255, 0.1)', // purple muted
    padding: 10,
    borderRadius: 999,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  message: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});

export default SupportNudgeCard;
