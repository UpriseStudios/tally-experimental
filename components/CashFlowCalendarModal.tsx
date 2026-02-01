import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { X, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { CashFlowEvent } from '@/types';

interface CashFlowCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  events: CashFlowEvent[];
  currentBalance: number;
}

const DAYS_OF_WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function CashFlowCalendarModal({ 
  visible, 
  onClose, 
  events,
  currentBalance 
}: CashFlowCalendarModalProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<{ date: Date; events: CashFlowEvent[]; runningBalance: number } | null>(null);

  const calendarData = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPadding = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const days: { date: Date | null; events: CashFlowEvent[]; runningBalance: number }[] = [];
    
    for (let i = 0; i < startPadding; i++) {
      days.push({ date: null, events: [], runningBalance: 0 });
    }

    let runningBalance = currentBalance;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dayEvents = events.filter(e => {
        const eventDate = new Date(e.date);
        return eventDate.getFullYear() === year && 
               eventDate.getMonth() === month && 
               eventDate.getDate() === day;
      });

      if (date > today) {
        dayEvents.forEach(e => {
          runningBalance += e.type === 'income' ? e.amount : -e.amount;
        });
      }

      days.push({ date, events: dayEvents, runningBalance: date > today ? runningBalance : currentBalance });
    }

    return days;
  }, [currentMonth, events, currentBalance]);

  const monthSummary = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    const monthEvents = events.filter(e => {
      const eventDate = new Date(e.date);
      return eventDate.getFullYear() === year && eventDate.getMonth() === month;
    });

    const income = monthEvents.filter(e => e.type === 'income').reduce((sum, e) => sum + e.amount, 0);
    const expenses = monthEvents.filter(e => e.type === 'expense').reduce((sum, e) => sum + e.amount, 0);

    return { income, expenses, net: income - expenses };
  }, [currentMonth, events]);

  const handlePrevMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const upcomingEvents = events
    .filter(e => new Date(e.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Cash Flow</Text>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <X size={24} color={colors.textSecondary} />
          </Pressable>
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <View style={styles.summaryIconRow}>
                  <TrendingUp size={14} color={colors.income} />
                  <Text style={styles.summaryLabel}>Income</Text>
                </View>
                <Text style={styles.summaryValueIncome}>+£{monthSummary.income.toFixed(0)}</Text>
              </View>
              <ArrowRight size={16} color={colors.textMuted} />
              <View style={styles.summaryItem}>
                <View style={styles.summaryIconRow}>
                  <TrendingDown size={14} color={colors.expense} />
                  <Text style={styles.summaryLabel}>Expenses</Text>
                </View>
                <Text style={styles.summaryValueExpense}>-£{monthSummary.expenses.toFixed(0)}</Text>
              </View>
            </View>
            <View style={styles.netRow}>
              <Text style={styles.netLabel}>Net this month</Text>
              <Text style={[
                styles.netValue,
                monthSummary.net >= 0 ? styles.netPositive : styles.netNegative
              ]}>
                {monthSummary.net >= 0 ? '+' : ''}£{monthSummary.net.toFixed(0)}
              </Text>
            </View>
          </View>

          <View style={styles.monthNav}>
            <Pressable style={styles.navButton} onPress={handlePrevMonth}>
              <ChevronLeft size={24} color={colors.textSecondary} />
            </Pressable>
            <Text style={styles.monthTitle}>
              {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </Text>
            <Pressable style={styles.navButton} onPress={handleNextMonth}>
              <ChevronRight size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.calendar}>
            <View style={styles.weekHeader}>
              {DAYS_OF_WEEK.map((day, i) => (
                <Text key={i} style={styles.weekDay}>{day}</Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarData.map((item, index) => (
                <Pressable
                  key={index}
                  style={styles.dayCell}
                  onPress={() => {
                    if (item.date && item.events.length > 0) {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedDay(item);
                    }
                  }}
                  disabled={!item.date || item.events.length === 0}
                >
                  {item.date && (
                    <>
                      <View style={[
                        styles.dayNumber,
                        isToday(item.date) && styles.dayNumberToday,
                        selectedDay?.date?.toDateString() === item.date.toDateString() && styles.dayNumberSelected,
                      ]}>
                        <Text style={[
                          styles.dayText,
                          isToday(item.date) && styles.dayTextToday,
                          selectedDay?.date?.toDateString() === item.date.toDateString() && styles.dayTextSelected,
                        ]}>
                          {item.date.getDate()}
                        </Text>
                      </View>
                      {item.events.length > 0 && (
                        <View style={styles.eventIndicators}>
                          {item.events.some(e => e.type === 'income') && (
                            <View style={[styles.dot, styles.dotIncome]} />
                          )}
                          {item.events.some(e => e.type === 'expense') && (
                            <View style={[styles.dot, styles.dotExpense]} />
                          )}
                        </View>
                      )}
                    </>
                  )}
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.dotIncome]} />
              <Text style={styles.legendText}>Income</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, styles.dotExpense]} />
              <Text style={styles.legendText}>Bill/Expense</Text>
            </View>
          </View>

          {/* Selected Day Details */}
          {selectedDay && selectedDay.date && (
            <View style={styles.selectedDayCard}>
              <Pressable
                style={styles.selectedDayClose}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedDay(null);
                }}
              >
                <X size={16} color={colors.textMuted} />
              </Pressable>
              
              <Text style={styles.selectedDayDate}>
                {selectedDay.date.toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long'
                })}
              </Text>
              
              <View style={styles.selectedDayBalance}>
                <Text style={styles.balanceLabel}>Balance after this date</Text>
                <Text style={styles.balanceAmount}>
                  £{selectedDay.runningBalance.toFixed(2)}
                </Text>
              </View>

              <View style={styles.selectedDayEvents}>
                <Text style={styles.selectedDayEventsTitle}>Included items</Text>
                {selectedDay.events.map((event, idx) => (
                  <View key={idx} style={styles.selectedDayEvent}>
                    <Text style={styles.selectedDayEventLabel}>{event.label}</Text>
                    <Text style={[
                      styles.selectedDayEventAmount,
                      event.type === 'income' ? styles.amountIncome : styles.amountExpense
                    ]}>
                      {event.type === 'income' ? '+' : '-'}£{event.amount.toFixed(0)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {upcomingEvents.length > 0 && (
            <View style={styles.upcomingSection}>
              <Text style={styles.upcomingTitle}>Coming Up</Text>
              {upcomingEvents.map((event) => (
                <View key={event.id} style={styles.upcomingItem}>
                  <View style={[
                    styles.upcomingIcon,
                    event.type === 'income' ? styles.upcomingIconIncome : styles.upcomingIconExpense
                  ]}>
                    {event.type === 'income' ? (
                      <TrendingUp size={14} color={colors.income} />
                    ) : (
                      <TrendingDown size={14} color={colors.expense} />
                    )}
                  </View>
                  <View style={styles.upcomingInfo}>
                    <Text style={styles.upcomingLabel}>{event.label}</Text>
                    <Text style={styles.upcomingDate}>
                      {new Date(event.date).toLocaleDateString('en-GB', { 
                        day: 'numeric', 
                        month: 'short' 
                      })}
                      {event.isRecurring && ' · Recurring'}
                    </Text>
                  </View>
                  <Text style={[
                    styles.upcomingAmount,
                    event.type === 'income' ? styles.amountIncome : styles.amountExpense
                  ]}>
                    {event.type === 'income' ? '+' : '-'}£{event.amount.toFixed(0)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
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
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  title: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
  },
  closeButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  summaryItem: {
    flex: 1,
  },
  summaryIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  summaryValueIncome: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.income,
  },
  summaryValueExpense: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.expense,
    textAlign: 'right',
  },
  netRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  netLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  netValue: {
    fontSize: 18,
    fontWeight: '700' as const,
  },
  netPositive: {
    color: colors.income,
  },
  netNegative: {
    color: colors.expense,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  navButton: {
    padding: 8,
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
  calendar: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  dayNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberToday: {
    backgroundColor: colors.teal,
  },
  dayNumberSelected: {
    backgroundColor: colors.purple,
  },
  dayText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  dayTextToday: {
    color: colors.background,
    fontWeight: '600' as const,
  },
  dayTextSelected: {
    color: colors.background,
    fontWeight: '600' as const,
  },
  eventIndicators: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  dotIncome: {
    backgroundColor: colors.income,
  },
  dotExpense: {
    backgroundColor: colors.expense,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    marginBottom: 24,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  selectedDayCard: {
    backgroundColor: colors.purpleMuted,
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.purple + '30',
    position: 'relative',
  },
  selectedDayClose: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
  },
  selectedDayDate: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 16,
  },
  selectedDayBalance: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.text,
  },
  selectedDayEvents: {
    gap: 8,
  },
  selectedDayEventsTitle: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  selectedDayEvent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  selectedDayEventLabel: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  selectedDayEventAmount: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  upcomingSection: {
    marginTop: 4,
  },
  upcomingTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 14,
  },
  upcomingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  upcomingIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  upcomingIconIncome: {
    backgroundColor: colors.incomeMuted,
  },
  upcomingIconExpense: {
    backgroundColor: colors.expenseMuted,
  },
  upcomingInfo: {
    flex: 1,
  },
  upcomingLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.text,
    marginBottom: 2,
  },
  upcomingDate: {
    fontSize: 12,
    color: colors.textMuted,
  },
  upcomingAmount: {
    fontSize: 15,
    fontWeight: '600' as const,
  },
  amountIncome: {
    color: colors.income,
  },
  amountExpense: {
    color: colors.expense,
  },
});
