
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
import { Feather } from '@expo/vector-icons';
import { BarChart2, Zap, Shield, Eye } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { theme } from '@/constants/theme';

const OnboardingSlide = ({
  icon,
  title,
  description,
  pageNumber,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  pageNumber: number;
}) => (
  <View style={styles.page}>
    <View style={styles.iconContainer}>{icon}</View>
    <Text style={styles.pageTitle}>{title}</Text>
    <Text style={styles.pageDescription}>{description}</Text>
    <View style={styles.pagination}>
      {[1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === pageNumber ? styles.activeDot : styles.inactiveDot,
          ]}
        />
      ))}
    </View>
  </View>
);

export default function WelcomeOnboardingScreen() {
  const router = useRouter();

  const handleComplete = async () => {
    try {
      await AsyncStorage.setItem('hasOnboarded', 'true');
      router.replace('/(tabs)/(today)');
    } catch (error) {
      console.error('Failed to set onboarding status', error);
      // Still navigate, but show an error if needed
      router.replace('/(tabs)/(today)');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <PagerView style={styles.pager} initialPage={0}>
        <OnboardingSlide
          key="1"
          pageNumber={1}
          icon={<BarChart2 size={48} color={theme.colors.primary} />}
          title="Welcome to Tally"
          description="The private, on-device AI that helps you understand your spending and build financial clarity."
        />
        <OnboardingSlide
          key="2"
          pageNumber={2}
          icon={<Shield size={48} color={theme.colors.primary} />}
          title="Private by Design"
          description="Tally learns from your patterns directly on your device. Your financial data is never shared or stored in the cloud."
        />
        <OnboardingSlide
          key="3"
          pageNumber={3}
          icon={<Eye size={48} color={theme.colors.primary} />}
          title="The Lumen Bridge"
          description="In the future, you'll be able to connect Tally to Lumen—our upcoming wellness app—to see how your spending impacts your well-being."
        />
      </PagerView>
      <View style={styles.buttonContainer}>
        <Pressable style={styles.button} onPress={handleComplete}>
          <Text style={styles.buttonText}>Get Started</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  iconContainer: {
    marginBottom: theme.spacing.xl,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: theme.colors.charcoal,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    ...theme.typography.h1,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  pageDescription: {
    ...theme.typography.body,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontSize: 18,
    lineHeight: 25,
    maxWidth: '90%',
  },
  pagination: {
    flexDirection: 'row',
    position: 'absolute',
    bottom: '20%',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: theme.colors.primary,
  },
  inactiveDot: {
    backgroundColor: theme.colors.darkGray,
  },
  buttonContainer: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.radii.lg,
    alignItems: 'center',
  },
  buttonText: {
    ...theme.typography.h3,
    color: theme.colors.background,
    fontSize: 18,
  },
});
