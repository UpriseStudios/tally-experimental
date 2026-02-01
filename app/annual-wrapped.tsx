import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { 
  X, 
  ChevronRight, 
  TrendingUp, 
  TrendingDown, 
  Coffee, 
  Repeat, 
  Calendar,
  Award,
  Sparkles,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { AnnualSummary, CATEGORY_CONFIG } from '@/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const mockSummary: AnnualSummary = {
  year: 2025,
  totalIncome: 34200,
  totalSpent: 28450,
  savedAmount: 5750,
  topCategories: [
    { category: 'bills', amount: 12800 },
    { category: 'groceries', amount: 4200 },
    { category: 'food_drink', amount: 3100 },
    { category: 'transport', amount: 2400 },
    { category: 'subscriptions', amount: 1440 },
  ],
  topMerchants: [
    { merchant: 'Tesco', amount: 2800, count: 52 },
    { merchant: 'Rent', amount: 9000, count: 12 },
    { merchant: 'British Gas', amount: 1872, count: 12 },
    { merchant: 'Pret A Manger', amount: 980, count: 196 },
    { merchant: 'Netflix', amount: 192, count: 12 },
  ],
  monthlyAverageSpend: 2371,
  biggestSpendMonth: { month: 'December', amount: 3200 },
  lowestSpendMonth: { month: 'February', amount: 1890 },
  subscriptionsCancelled: 2,
  insightsDismissed: 47,
};

const SLIDES = [
  'intro',
  'total',
  'categories',
  'merchants',
  'highlights',
  'summary',
] as const;

type SlideType = typeof SLIDES[number];

export default function AnnualWrappedScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  const animateTransition = (direction: 'next' | 'prev') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: direction === 'next' ? -50 : 50,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentSlide(prev => direction === 'next' ? prev + 1 : prev - 1);
      slideAnim.setValue(direction === 'next' ? 50 : -50);
      
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      animateTransition('next');
    }
  };

  const handlePrev = () => {
    if (currentSlide > 0) {
      animateTransition('prev');
    }
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.back();
  };

  const renderSlide = () => {
    const slideType = SLIDES[currentSlide];
    
    switch (slideType) {
      case 'intro':
        return (
          <View style={styles.slideContent}>
            <Sparkles size={48} color={colors.warning} style={styles.slideIcon} />
            <Text style={styles.yearTitle}>{mockSummary.year}</Text>
            <Text style={styles.introTitle}>Your Year{'\n'}in Money</Text>
            <Text style={styles.introSubtitle}>
              Let's look back at your financial journey
            </Text>
          </View>
        );

      case 'total':
        return (
          <View style={styles.slideContent}>
            <Text style={styles.slideLabel}>You earned</Text>
            <Text style={styles.bigAmount}>£{mockSummary.totalIncome.toLocaleString()}</Text>
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonItem}>
                <TrendingDown size={20} color={colors.expense} />
                <Text style={styles.comparisonLabel}>Spent</Text>
                <Text style={styles.comparisonValue}>£{mockSummary.totalSpent.toLocaleString()}</Text>
              </View>
              <View style={styles.comparisonDivider} />
              <View style={styles.comparisonItem}>
                <TrendingUp size={20} color={colors.income} />
                <Text style={styles.comparisonLabel}>Saved</Text>
                <Text style={[styles.comparisonValue, styles.savedValue]}>
                  £{mockSummary.savedAmount.toLocaleString()}
                </Text>
              </View>
            </View>
          </View>
        );

      case 'categories':
        return (
          <View style={styles.slideContent}>
            <Text style={styles.slideLabel}>Where your money went</Text>
            <View style={styles.categoriesList}>
              {mockSummary.topCategories.slice(0, 5).map((cat, index) => (
                <View key={cat.category} style={styles.categoryRow}>
                  <View style={[styles.categoryRank, { backgroundColor: index === 0 ? colors.warning + '30' : colors.backgroundTertiary }]}>
                    <Text style={[styles.categoryRankText, index === 0 && { color: colors.warning }]}>
                      {index + 1}
                    </Text>
                  </View>
                  <Text style={styles.categoryName}>
                    {CATEGORY_CONFIG[cat.category]?.label || cat.category}
                  </Text>
                  <Text style={styles.categoryAmount}>£{cat.amount.toLocaleString()}</Text>
                </View>
              ))}
            </View>
          </View>
        );

      case 'merchants':
        return (
          <View style={styles.slideContent}>
            <Text style={styles.slideLabel}>Your top spots</Text>
            <View style={styles.merchantsList}>
              {mockSummary.topMerchants.slice(0, 4).map((merchant, index) => (
                <View key={merchant.merchant} style={styles.merchantCard}>
                  <View style={styles.merchantRank}>
                    <Text style={styles.merchantRankText}>#{index + 1}</Text>
                  </View>
                  <View style={styles.merchantInfo}>
                    <Text style={styles.merchantName}>{merchant.merchant}</Text>
                    <Text style={styles.merchantVisits}>{merchant.count} visits</Text>
                  </View>
                  <Text style={styles.merchantAmount}>£{merchant.amount.toLocaleString()}</Text>
                </View>
              ))}
            </View>
            {mockSummary.topMerchants[3] && (
              <View style={styles.funFact}>
                <Coffee size={16} color={colors.teal} />
                <Text style={styles.funFactText}>
                  {mockSummary.topMerchants[3].merchant} was visited {mockSummary.topMerchants[3].count} times!
                </Text>
              </View>
            )}
          </View>
        );

      case 'highlights':
        return (
          <View style={styles.slideContent}>
            <Text style={styles.slideLabel}>Highlights</Text>
            <View style={styles.highlightCards}>
              <View style={styles.highlightCard}>
                <Calendar size={24} color={colors.expense} />
                <Text style={styles.highlightLabel}>Biggest month</Text>
                <Text style={styles.highlightValue}>{mockSummary.biggestSpendMonth.month}</Text>
                <Text style={styles.highlightAmount}>
                  £{mockSummary.biggestSpendMonth.amount.toLocaleString()}
                </Text>
              </View>
              <View style={styles.highlightCard}>
                <Award size={24} color={colors.income} />
                <Text style={styles.highlightLabel}>Best month</Text>
                <Text style={styles.highlightValue}>{mockSummary.lowestSpendMonth.month}</Text>
                <Text style={styles.highlightAmount}>
                  £{mockSummary.lowestSpendMonth.amount.toLocaleString()}
                </Text>
              </View>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{mockSummary.subscriptionsCancelled}</Text>
                <Text style={styles.statLabel}>Subscriptions cancelled</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{mockSummary.insightsDismissed}</Text>
                <Text style={styles.statLabel}>Insights reviewed</Text>
              </View>
            </View>
          </View>
        );

      case 'summary':
        return (
          <View style={styles.slideContent}>
            <Award size={48} color={colors.teal} style={styles.slideIcon} />
            <Text style={styles.summaryTitle}>Well done!</Text>
            <Text style={styles.summaryText}>
              You saved £{mockSummary.savedAmount.toLocaleString()} this year.{'\n'}
              That's {Math.round((mockSummary.savedAmount / mockSummary.totalIncome) * 100)}% of your income.
            </Text>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardLabel}>Monthly average spend</Text>
              <Text style={styles.summaryCardValue}>£{mockSummary.monthlyAverageSpend.toLocaleString()}</Text>
            </View>
            <Pressable style={styles.doneButton} onPress={handleClose}>
              <Text style={styles.doneButtonText}>Done</Text>
            </Pressable>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable style={styles.closeButton} onPress={handleClose}>
          <X size={24} color={colors.textSecondary} />
        </Pressable>
        <View style={styles.progressDots}>
          {SLIDES.map((_, index) => (
            <View 
              key={index} 
              style={[
                styles.dot, 
                index === currentSlide && styles.dotActive,
                index < currentSlide && styles.dotCompleted,
              ]} 
            />
          ))}
        </View>
        <View style={styles.spacer} />
      </View>

      <Animated.View 
        style={[
          styles.slideContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        {renderSlide()}
      </Animated.View>

      <View style={[styles.navigation, { paddingBottom: insets.bottom + 20 }]}>
        {currentSlide > 0 && currentSlide < SLIDES.length - 1 && (
          <Pressable style={styles.navButtonSecondary} onPress={handlePrev}>
            <Text style={styles.navButtonSecondaryText}>Back</Text>
          </Pressable>
        )}
        {currentSlide < SLIDES.length - 1 && (
          <Pressable style={styles.navButton} onPress={handleNext}>
            <Text style={styles.navButtonText}>
              {currentSlide === 0 ? "Let's go" : 'Next'}
            </Text>
            <ChevronRight size={20} color={colors.background} />
          </Pressable>
        )}
      </View>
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
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.backgroundTertiary,
  },
  dotActive: {
    backgroundColor: colors.teal,
    width: 24,
  },
  dotCompleted: {
    backgroundColor: colors.teal + '60',
  },
  spacer: {
    width: 40,
  },
  slideContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  slideContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  slideIcon: {
    marginBottom: 24,
  },
  yearTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.teal,
    marginBottom: 12,
  },
  introTitle: {
    fontSize: 42,
    fontWeight: '700' as const,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 50,
    marginBottom: 16,
  },
  introSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  slideLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.textSecondary,
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bigAmount: {
    fontSize: 52,
    fontWeight: '700' as const,
    color: colors.text,
    letterSpacing: -2,
    marginBottom: 32,
  },
  comparisonRow: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    width: '100%',
  },
  comparisonItem: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  comparisonDivider: {
    width: 1,
    backgroundColor: colors.cardBorder,
    marginHorizontal: 16,
  },
  comparisonLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  comparisonValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.text,
  },
  savedValue: {
    color: colors.income,
  },
  categoriesList: {
    width: '100%',
    gap: 12,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
  },
  categoryRank: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  categoryRankText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  categoryName: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  categoryAmount: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  merchantsList: {
    width: '100%',
    gap: 10,
    marginBottom: 20,
  },
  merchantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
  },
  merchantRank: {
    width: 32,
    marginRight: 12,
  },
  merchantRankText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.teal,
  },
  merchantInfo: {
    flex: 1,
  },
  merchantName: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.text,
    marginBottom: 2,
  },
  merchantVisits: {
    fontSize: 12,
    color: colors.textMuted,
  },
  merchantAmount: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  funFact: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.tealMuted,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    width: '100%',
  },
  funFactText: {
    flex: 1,
    fontSize: 13,
    color: colors.teal,
  },
  highlightCards: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 24,
  },
  highlightCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  highlightLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  highlightValue: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
  },
  highlightAmount: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  statItem: {
    flex: 1,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.teal,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
  summaryTitle: {
    fontSize: 36,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 16,
  },
  summaryText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    marginBottom: 32,
  },
  summaryCardLabel: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 8,
  },
  summaryCardValue: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: colors.text,
  },
  doneButton: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 48,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.background,
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.teal,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 8,
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.background,
  },
  navButtonSecondary: {
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  navButtonSecondaryText: {
    fontSize: 16,
    color: colors.textSecondary,
  },
});
