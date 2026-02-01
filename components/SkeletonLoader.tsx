
import React from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import colors from '@/constants/colors';

const SkeletonLoader = () => {
  const animatedValue = new Animated.Value(0);

  React.useEffect(() => {
    Animated.loop(
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      })
    ).start();
  }, [animatedValue]);

  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  const Shimmer = () => (
    <Animated.View
      style={[
        styles.shimmer,
        { transform: [{ translateX }] },
      ]}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.icon} />
      <View style={styles.content}>
        <View style={styles.line1} />
        <View style={styles.line2} />
      </View>
      <View style={styles.amount} />
      <Shimmer />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden', // Important for the shimmer effect
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.cardBorder, // Placeholder color
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  line1: {
    width: '70%',
    height: 16,
    backgroundColor: colors.cardBorder,
    borderRadius: 4,
    marginBottom: 8,
  },
  line2: {
    width: '40%',
    height: 12,
    backgroundColor: colors.cardBorder,
    borderRadius: 4,
  },
  amount: {
    width: 50,
    height: 20,
    backgroundColor: colors.cardBorder,
    borderRadius: 4,
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#ffffff',
    opacity: 0.1,
  },
});

export default SkeletonLoader;
