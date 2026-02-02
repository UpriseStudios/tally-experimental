
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import PagerView from 'react-native-pager-view';
import { BarChart2, Shield, Eye } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTheme } from '@/contexts/ThemeContext';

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
}) => {
  const { theme } = useTheme();
  return (
    <View style={styles.page}>
      <View style={[styles.iconContainer, { backgroundColor: theme.colors.charcoal }]}>{icon}</View>
      <Text style={[styles.pageTitle, { color: theme.colors.text }]}>{title}</Text>
      <Text style={[styles.pageDescription, { color: theme.colors.textSecondary }]}>{description}</Text>
      <View style={styles.pagination}>
        {[1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === pageNumber ? styles.activeDot : styles.inactiveDot,
              { 
                backgroundColor: i === pageNumber 
                  ? theme.colors.primary 
                  : theme.colors.darkerGray
              }
            ]}
          />
        ))}
      </View>
    </View>
  )
};

export default function WelcomeOnboardingScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [userName, setUserName] = useState('');

  useEffect(() => {
    const fetchUserName = async () => {
      const name = await AsyncStorage.getItem('userName');
      if (name) {
        setUserName(name);
      }
    };
    fetchUserName();
  }, []);

  const handleComplete = () => {
    router.push('/(onboarding)/name');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <PagerView style={styles.pager} initialPage={0}>
        <OnboardingSlide
          key="1"
          pageNumber={1}
          icon={<BarChart2 size={48} color={theme.colors.primary} />}
          title={userName ? `Welcome, ${userName}` : "Welcome to Tally"}
          description="The private, on-device AI that helps you understand the connection between your spending, your mood, and your mental well-being, empowering you to build financial clarity."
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
        <Pressable style={[styles.button, { backgroundColor: theme.colors.primary }]} onPress={handleComplete}>
          <Text style={[styles.buttonText, { color: theme.colors.background }]}>Get Started</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconContainer: {
    marginBottom: 32,
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 16,
  },
  pageDescription: {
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
  activeDot: {},
  inactiveDot: {},
  buttonContainer: {
    padding: 24,
    paddingBottom: 32,
  },
  button: {
    padding: 16,
    borderRadius: 20,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
  },
});
