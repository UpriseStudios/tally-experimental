
import React from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles, Leaf, Cloud, File } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from '@/constants/theme';
import { restoreTallyMemory } from '@/services/memory';

export default function RestoreScreen() {
  const router = useRouter();

  const handleRestore = async (type: 'file' | 'cloud') => {
    const result = await restoreTallyMemory(type);
    if (result.success) {
        Alert.alert(
            "Memory Restored",
            "Your learned patterns and insights have been successfully restored.",
            [{ text: "Continue", onPress: () => router.replace('/(tabs)/(today)') }]
        );
    } else {
        Alert.alert("Restore Failed", result.error);
    }
  };

  const handleStartFresh = () => {
    router.replace('/(tabs)/(today)');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Sparkles size={48} color={theme.colors.primary} style={styles.icon} />
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>
          Restore your learned habits and insights from a secure backup, or start fresh.
        </Text>

        <View style={styles.buttonContainer}>
          <Pressable style={styles.primaryButton} onPress={() => handleRestore('cloud')}>
            <Cloud size={20} color={theme.colors.background} />
            <Text style={styles.primaryButtonText}>Restore from Cloud</Text>
          </Pressable>

          <Pressable style={styles.secondaryButton} onPress={() => handleRestore('file')}>
            <File size={20} color={theme.colors.text} />
            <Text style={styles.secondaryButtonText}>Restore from File</Text>
          </Pressable>

          <Pressable style={styles.tertiaryButton} onPress={handleStartFresh}>
            <Leaf size={20} color={theme.colors.textMuted} />
            <Text style={styles.tertiaryButtonText}>Start Fresh</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Your raw transaction data is never stored in a backup.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', alignItems: 'center' },
  content: { width: '90%', maxWidth: 400, alignItems: 'center', padding: theme.spacing.lg },
  icon: { marginBottom: theme.spacing.lg },
  title: { ...theme.typography.h1, marginBottom: theme.spacing.md, textAlign: 'center' },
  subtitle: { ...theme.typography.body, color: theme.colors.textSecondary, textAlign: 'center', marginBottom: theme.spacing.xxl },
  buttonContainer: { width: '100%' },
  primaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primary, paddingVertical: theme.spacing.md, borderRadius: theme.radii.lg, marginBottom: theme.spacing.md, gap: theme.spacing.sm },
  primaryButtonText: { ...theme.typography.h3, fontSize: 18, color: theme.colors.background },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'transparent', borderColor: theme.colors.cardBorder, borderWidth: 1, paddingVertical: theme.spacing.md, borderRadius: theme.radii.lg, gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  secondaryButtonText: { ...theme.typography.h3, fontSize: 18, color: theme.colors.text },
  tertiaryButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, opacity: 0.8 },
  tertiaryButtonText: { ...theme.typography.body, color: theme.colors.textMuted },
  footer: { marginTop: theme.spacing.xxl, alignItems: 'center' },
  footerText: { ...theme.typography.caption, color: theme.colors.textMuted, textAlign: 'center' },
});
