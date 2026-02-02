
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTheme } from '@/contexts/ThemeContext';

export default function NameOnboardingScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [name, setName] = useState('');

  const handleContinue = async () => {
    if (name.trim()) {
      try {
        await AsyncStorage.setItem('userName', name.trim());
        await AsyncStorage.setItem('hasOnboarded', 'true');
        router.replace('/(tabs)/(today)');
      } catch (error) {
        console.error('Failed to save user name', error);
        // Still navigate, but handle error appropriately
        router.replace('/(tabs)/(today)');
      }
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>What should we call you?</Text>
        <TextInput
          style={[
            styles.input,
            { 
              backgroundColor: theme.colors.charcoal, 
              color: theme.colors.text, 
              borderColor: theme.colors.cardBorder 
            }
          ]}
          placeholder="Your Name"
          placeholderTextColor={theme.colors.textSecondary}
          value={name}
          onChangeText={setName}
          autoFocus
        />
      </View>
      <View style={styles.buttonContainer}>
        <Pressable 
          style={({ pressed }) => [
            styles.button,
            { 
              backgroundColor: theme.colors.primary, 
              opacity: (name.trim() === '' || pressed) ? 0.6 : 1 
            }
          ]}
          onPress={handleContinue}
          disabled={name.trim() === ''}
        >
          <Text style={[styles.buttonText, { color: theme.colors.background }]}>Continue</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    fontSize: 24,
    fontWeight: '600',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    textAlign: 'center',
  },
  buttonContainer: {
    padding: 24,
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
