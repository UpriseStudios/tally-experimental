
import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import colors from '@/constants/colors';
import { Shield, Heart, Zap } from 'lucide-react-native';

// This is a simplified, conceptual implementation.
// In a real app, this would likely use a Swiper or Pager component.

const OnboardingScreen = () => {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // In a real implementation, you'd navigate to the main app screen.
  const handleComplete = () => {
    // For this example, we'll just log it.
    // In a real app: router.replace('/(tabs)/');
    console.log('Onboarding complete!');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.content}>
        <Text style={styles.title}>Welcome to Tally</Text>
        
        <View style={styles.feature}>
          <Shield size={32} color={colors.teal} />
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>Your Privacy Comes First</Text>
            <Text style={styles.featureDescription}>
              Tally analyzes your finances directly on your device. Your data is never uploaded, shared, or sold.
            </Text>
          </View>
        </View>

        <View style={styles.feature}>
          <Heart size={32} color={colors.purple} />
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>A Calmer Approach to Money</Text>
            <Text style={styles.featureDescription}>
              No judgements, no stress. Tally helps you feel in control with gentle insights and mindful foresights.
            </Text>
          </View>
        </View>

        <View style={styles.feature}>
          <Zap size={32} color={colors.income} />
          <View style={styles.featureText}>
            <Text style={styles.featureTitle}>Paving the Way for Lumen</Text>
            <Text style={styles.featureDescription}>
              Tally is the first step towards Lumen, our future wellness app that connects financial habits with your overall well-being.
            </Text>
          </View>
        </View>
      </View>

      <Pressable style={styles.button} onPress={handleComplete}>
        <Text style={styles.buttonText}>Get Started</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 48,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 32,
    gap: 16,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  featureDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },

  button: {
    backgroundColor: colors.purple,
    paddingVertical: 16,
    borderRadius: 16,
    marginHorizontal: 24,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default OnboardingScreen;
