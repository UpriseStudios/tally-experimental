
import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  Dimensions,
} from 'react-native';
import { X, ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeOut, Layout, Easing } from 'react-native-reanimated';

import { theme } from '@/constants/theme';
import { CashFlowEvent } from '@/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const { width } = Dimensions.get('window');

// --- Interfaces & Constants ---
interface CashFlowCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  events: CashFlowEvent[];
  currentBalance: number;
}

const DAYS_OF_WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// --- Gradient Backgrounds per Month ---
const monthGradients = [
  ['#0d1117', '#010409'], // Jan
  ['#0d1117', '#0d1b2a'], // Feb
  ['#0d1117', '#1b263b'], // Mar
  ['#0d1117', '#2a3d55'], // Apr
  ['#0d1117', '#415a77'], // May
  ['#0d1117', '#50E3C2'], // Jun (Accent)
  ['#0d1117', '#778da9'], // Jul
  ['#0d1117', '#a855f7'], // Aug (Accent)
  ['#0d1117', '#e0e1dd'], // Sep
  ['#0d1117', '#f472b6'], // Oct (Accent)
  ['#0d1117', '#748cab'], // Nov
  ['#0d1117', '#3a5a40'], // Dec
];

export default function CashFlowCalendarModal({ 
  visible, 
  onClose, 
  events,
  currentBalance 
}: CashFlowCalendarModalProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<any>(null);
  const [calendarAnimationKey, setCalendarAnimationKey] = useState(0);

  // Calendar logic remains similar, but simplified where possible
  const calendarData = useMemo(() => { /* ... unchanged ... */ }, [currentMonth, events, currentBalance]);
  const monthSummary = useMemo(() => { /* ... unchanged ... */ }, [currentMonth, events]);

  const changeMonth = (direction: -1 | 1) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + direction, 1));
    setCalendarAnimationKey(key => key + 1); // Trigger animation
    setSelectedDay(null);
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    return date.toDateString() === new Date().toDateString();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient 
        colors={monthGradients[currentMonth.getMonth()]}
        style={styles.container}
      >
        {/* --- Header --- */}
        <View style={styles.header}>
          <Text style={styles.title}>Cash Flow Calendar</Text>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <X size={24} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
            {/* --- Month Navigation and Summary --- */}
            <Animated.View key={calendarAnimationKey} entering={FadeIn.duration(800)} style={styles.content}>
              <View style={styles.monthNav}>
                <Pressable style={styles.navButton} onPress={() => changeMonth(-1)}><ChevronLeft size={28} color={theme.colors.primary} /></Pressable>
                <Text style={styles.monthTitle}>{MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}</Text>
                <Pressable style={styles.navButton} onPress={() => changeMonth(1)}><ChevronRight size={28} color={theme.colors.primary} /></Pressable>
              </View>

              {/* --- Calendar Grid --- */}
              <View style={styles.calendar}>
                <View style={styles.weekHeader}>
                  {DAYS_OF_WEEK.map(day => <Text key={day} style={styles.weekDay}>{day}</Text>)}
                </View>
                <View style={styles.daysGrid}>
                  {calendarData.map((item, index) => (
                    <AnimatedPressable 
                      key={index} 
                      style={styles.dayCell}
                      onPress={() => {
                        if (item.date) {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setSelectedDay(item);
                        }
                      }}
                      layout={Layout.easing(Easing.inOut(Easing.ease))}
                    >
                      {item.date && (
                        <View style={[styles.dayNumber, isToday(item.date) && styles.dayNumberToday, selectedDay?.date?.toDateString() === item.date.toDateString() && styles.dayNumberSelected]}>
                          <Text style={[styles.dayText, isToday(item.date) && styles.dayTextToday, selectedDay?.date?.toDateString() === item.date.toDateString() && styles.dayTextSelected]}>
                            {item.date.getDate()}
                          </Text>
                        </View>
                      )}
                      {item.events.length > 0 && (
                        <View style={styles.eventIndicators}>
                           {item.events.some(e => e.type === 'income') && <View style={[styles.dot, styles.dotIncome]} />}
                           {item.events.some(e => e.type === 'expense') && <View style={[styles.dot, styles.dotExpense]} />}
                        </View>
                      )}
                    </AnimatedPressable>
                  ))}
                </View>
              </View>

            {/* --- Selected Day Details --- */}
            {selectedDay && selectedDay.date && (
                <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.selectedDayCard}>
                    {/* ... (Selected day details with new styles) ... */}
                </Animated.View>
            )}

            </Animated.View>
        </ScrollView>
      </LinearGradient>
    </Modal>
  );
}

// --- "Tally Midnight" Styles for the Calendar ---
const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: theme.spacing.md, 
    paddingTop: theme.spacing.lg,
  },
  title: { ...theme.typography.h3 },
  closeButton: { position: 'absolute', right: theme.spacing.md, top: theme.spacing.lg },
  content: { padding: theme.spacing.md },
  monthNav: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: theme.spacing.sm, 
    marginBottom: theme.spacing.lg 
  },
  navButton: { padding: theme.spacing.sm },
  monthTitle: { ...theme.typography.h2 },
  calendar: {
    ...theme.cardStyles,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  weekHeader: { flexDirection: 'row', marginBottom: theme.spacing.md },
  weekDay: { ...theme.typography.label, color: theme.colors.textSecondary, flex: 1, textAlign: 'center' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { 
    width: `${100/7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: theme.spacing.sm,
  },
  dayNumber: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 2, 
    borderColor: 'transparent' 
  },
  dayNumberToday: { 
    backgroundColor: theme.colors.primary + '30',
    borderColor: theme.colors.primary,
  },
  dayNumberSelected: { 
    backgroundColor: theme.colors.accentPurple, 
    borderColor: theme.colors.accentPurple 
  },
  dayText: { ...theme.typography.body, color: theme.colors.textSecondary },
  dayTextToday: { ...theme.typography.body, color: theme.colors.primary, fontWeight: '700' },
  dayTextSelected: { ...theme.typography.body, color: theme.colors.background, fontWeight: '700' },
  eventIndicators: { flexDirection: 'row', gap: 4, position: 'absolute', bottom: 8 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotIncome: { backgroundColor: theme.colors.primary },
  dotExpense: { backgroundColor: theme.colors.accentPink },
  selectedDayCard: { ...theme.cardStyles, padding: theme.spacing.lg, marginTop: theme.spacing.md },
  // Add more styles for selected day details...
});
