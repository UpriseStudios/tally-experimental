import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  Animated,
} from 'react-native';
import { X, Delete } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';

interface PinEntryModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: (pin: string) => void;
  mode: 'set' | 'confirm' | 'verify';
  title?: string;
  subtitle?: string;
}

const PIN_LENGTH = 4;

export default function PinEntryModal({
  visible,
  onClose,
  onSuccess,
  mode,
  title,
  subtitle,
}: PinEntryModalProps) {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [error, setError] = useState('');
  const [shakeAnim] = useState(new Animated.Value(0));

  const getTitle = () => {
    if (title) return title;
    if (mode === 'set') {
      return step === 'enter' ? 'Create PIN' : 'Confirm PIN';
    }
    if (mode === 'verify') return 'Enter PIN';
    return 'Enter PIN';
  };

  const getSubtitle = () => {
    if (subtitle) return subtitle;
    if (mode === 'set') {
      return step === 'enter' 
        ? 'Choose a 4-digit PIN to secure your app'
        : 'Enter your PIN again to confirm';
    }
    return 'Enter your 4-digit PIN';
  };

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleNumberPress = useCallback((num: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setError('');
    
    const currentPin = step === 'enter' ? pin : confirmPin;
    if (currentPin.length >= PIN_LENGTH) return;

    const newPin = currentPin + num;
    
    if (step === 'enter') {
      setPin(newPin);
      if (newPin.length === PIN_LENGTH) {
        if (mode === 'set') {
          setTimeout(() => {
            setStep('confirm');
          }, 200);
        } else {
          onSuccess(newPin);
          resetState();
        }
      }
    } else {
      setConfirmPin(newPin);
      if (newPin.length === PIN_LENGTH) {
        if (newPin === pin) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          onSuccess(newPin);
          resetState();
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          shake();
          setError('PINs do not match. Try again.');
          setConfirmPin('');
        }
      }
    }
  }, [pin, confirmPin, step, mode, onSuccess]);

  const handleDelete = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 'enter') {
      setPin(pin.slice(0, -1));
    } else {
      setConfirmPin(confirmPin.slice(0, -1));
    }
  }, [pin, confirmPin, step]);

  const resetState = () => {
    setPin('');
    setConfirmPin('');
    setStep('enter');
    setError('');
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const currentPin = step === 'enter' ? pin : confirmPin;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{getTitle()}</Text>
          <Text style={styles.subtitle}>{getSubtitle()}</Text>

          <Animated.View 
            style={[
              styles.dotsContainer,
              { transform: [{ translateX: shakeAnim }] }
            ]}
          >
            {Array.from({ length: PIN_LENGTH }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i < currentPin.length && styles.dotFilled,
                  error && styles.dotError,
                ]}
              />
            ))}
          </Animated.View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <View style={styles.keypad}>
          {[
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
            ['', '0', 'delete'],
          ].map((row, rowIndex) => (
            <View key={rowIndex} style={styles.keypadRow}>
              {row.map((key, keyIndex) => {
                if (key === '') {
                  return <View key={keyIndex} style={styles.keyEmpty} />;
                }
                if (key === 'delete') {
                  return (
                    <Pressable
                      key={keyIndex}
                      style={({ pressed }) => [
                        styles.key,
                        styles.keyDelete,
                        pressed && styles.keyPressed,
                      ]}
                      onPress={handleDelete}
                    >
                      <Delete size={24} color={colors.text} />
                    </Pressable>
                  );
                }
                return (
                  <Pressable
                    key={keyIndex}
                    style={({ pressed }) => [
                      styles.key,
                      pressed && styles.keyPressed,
                    ]}
                    onPress={() => handleNumberPress(key)}
                  >
                    <Text style={styles.keyText}>{key}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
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
    justifyContent: 'flex-end',
    padding: 16,
    paddingTop: 60,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 22,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 20,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.backgroundTertiary,
    borderWidth: 2,
    borderColor: colors.cardBorder,
  },
  dotFilled: {
    backgroundColor: colors.teal,
    borderColor: colors.teal,
  },
  dotError: {
    borderColor: colors.expense,
  },
  errorText: {
    color: colors.expense,
    fontSize: 14,
    marginTop: 20,
    textAlign: 'center',
  },
  keypad: {
    paddingHorizontal: 40,
    paddingBottom: 60,
    gap: 12,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  key: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: colors.backgroundTertiary,
    transform: [{ scale: 0.95 }],
  },
  keyDelete: {
    backgroundColor: 'transparent',
  },
  keyEmpty: {
    width: 75,
    height: 75,
  },
  keyText: {
    fontSize: 28,
    fontWeight: '500' as const,
    color: colors.text,
  },
});
