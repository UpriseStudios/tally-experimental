import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as Battery from 'expo-battery';
import { getIntelligenceEngine } from './intelligenceEngine';
import { mockTransactions } from '@/mocks/transactions';

const IDLE_TIMEOUT = 10 * 60 * 1000; // 10 minutes

let lastInteraction = Date.now();
let isCharging = false;
let isWifi = false;

async function checkConditions() {
  const now = Date.now();
  const appState = AppState.currentState;
  
  // Is app in background?
  if (appState !== 'background') return false;

  // Is device idle?
  if (now - lastInteraction < IDLE_TIMEOUT) return false;

  // Is device charging?
  if (!isCharging) return false;

  // Is device on Wi-Fi?
  if (!isWifi) return false;

  return true;
}

async function runTraining() {
  const conditionsMet = await checkConditions();
  if (!conditionsMet) return;

  console.log('[TrainingScheduler] Conditions met, starting training...');

  try {
    const intelligence = getIntelligenceEngine();
    
    // Check if learning is enabled by user
    if (!await intelligence.isEnabled()) {
      console.log('[TrainingScheduler] Learning is disabled, skipping.');
      return;
    }

    // In a real app, you'd fetch this from your database
    const transactions = mockTransactions;
    
    await intelligence.trainIncremental(transactions);
    
    console.log('[TrainingScheduler] Training finished successfully.');
  } catch (error) {
    console.error('[TrainingScheduler] Error during training:', error);
  }
}

function setupListeners() {
  // Track app state
  AppState.addEventListener('change', (nextAppState) => {
    if (nextAppState === 'active') {
      lastInteraction = Date.now();
    }
  });

  // Track battery charging state
  Battery.addBatteryStateListener(({ batteryState }) => {
    const newIsCharging = batteryState === Battery.BatteryState.CHARGING;
    if (newIsCharging !== isCharging) {
      isCharging = newIsCharging;
      runTraining(); // Re-check conditions when charging state changes
    }
  });

  // Track network state
  NetInfo.addEventListener(state => {
    const newIsWifi = state.type === 'wifi' && state.isConnected === true;
    if (newIsWifi !== isWifi) {
      isWifi = newIsWifi;
      runTraining(); // Re-check conditions when network state changes
    }
  });

  // Periodically check for idle state
  setInterval(() => {
    runTraining();
  }, 5 * 60 * 1000); // Check every 5 minutes
}

// Initialize the scheduler
export function initializeTrainingScheduler() {
  console.log('[TrainingScheduler] Initializing...');
  setupListeners();
  
  // Initial check
  setTimeout(() => {
    Battery.getBatteryStateAsync().then(state => {
      isCharging = state === Battery.BatteryState.CHARGING;
    });
    NetInfo.fetch().then(state => {
      isWifi = state.type === 'wifi' && state.isConnected === true;
    });
    runTraining();
  }, 5000); // 5s delay to allow app to settle
}
