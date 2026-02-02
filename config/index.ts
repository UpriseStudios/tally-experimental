/**
 * Tally Centralized Configuration
 * 
 * Single source of truth for:
 * - Support contact information
 * - External URLs (privacy, terms)
 * - App constants
 * - Feature flags
 * 
 * Update once, changes everywhere.
 */

export const config = {
  /**
   * Support & Contact
   */
  support: {
    email: 'support@uprisestudios.co.uk',
    subject: 'Tally Support Request',
  },

  /**
   * Legal & Policies
   */
  legal: {
    // Temporary: GitHub pages hosting
    // TODO: Migrate to uprisestudios.co.uk/privacy after domain setup
    privacyPolicyUrl: 'https://uprisestudios.github.io/tally-privacy',
    
    // TODO: Add when ready
    // termsOfServiceUrl: 'https://uprisestudios.co.uk/terms',
  },

  /**
   * Monetization
   */
  pricing: {
    proPriceGBP: 9.99,
    proDescription: 'One-time purchase. Lifetime access.',
    proFeatures: [
      'Full foresights engine (8 prediction types)',
      '8 advanced insights',
      'Connect up to 3 banks',
      'Subscription audit',
      'Annual wrapped',
      'Advanced filtering',
    ],
  },

  /**
   * Foresights Engine
   */
  foresights: {
    // Free tier
    freeTierLimit: 2, // Max foresights for free users
    
    // Confidence gating
    minimumConfidence: 0.5, // Below this, suppress foresight
    highConfidence: 0.75,   // Above this, mark as "high confidence"
    
    // Data requirements
    minimumDaysForFullForecast: 30,
    recommendedDaysForAccuracy: 90,
    
    // Forecasting horizons
    shortHorizonDays: 14,   // High confidence
    longHorizonDays: 90,    // Lower confidence
  },

  /**
   * Financial Metrics
   */
  metrics: {
    // Outlier filtering (MAD-based)
    madMultiplier: 3,       // 3 × MAD = outlier threshold
    
    // Spend classification
    fixedSpendWeight: 0.7,  // Weight for recurring bills in burn rate
    variableSpendWeight: 0.3, // Weight for discretionary in burn rate
    
    // Minimum data for reliability
    minimumTransactionsForMetrics: 10,
    minimumIncomeEventsForPayday: 2,
  },

  /**
   * UI Constants
   */
  ui: {
    maxForesightsOnToday: 3,
    maxInsightsInFeed: 10,
    animationDuration: 200,
  },

  /**
   * Feature Flags
   */
  features: {
    enableWebSearch: false,      // Disabled in v1
    enableExportData: true,      // ENABLED: Data export ✅
    enableSharedAccounts: false, // Future feature
    enableBudgetGoals: true,    // ACTIVATE: Budget Goals feature
  },

  /**
   * Intelligence Engine (v2.0)
   */
  intelligence: {
    // User opt-in required
    defaultEnabled: false,
    
    // Training requirements
    minTransactionsForTraining: 50,
    trainingWindowDays: 90,
    
    // Confidence thresholds
    minConfidenceToShow: 0.6,
    highConfidenceThreshold: 0.8,
    
    // Performance limits
    cpuBudgetMs: 150,      // Max 150ms per operation
    maxModelSizeMB: 10,    // Max 10MB model size
    batteryAwareScheduling: true,
    
    // Feature flags
    enableAnomalyDetection: true,
    enableCategoryLearning: true,
    enableIncomePrediction: true,
  },

  /**
   * App Metadata
   */
  app: {
    version: '2.0.0',  // v2.0 - Intelligence Engine
    buildNumber: 2,
    name: 'Tally Budget Watcher',
    tagline: 'Your calm financial companion',
  },
} as const;

// Type-safe config access
export type Config = typeof config;

// Convenience exports
export const { support, legal, pricing, foresights, metrics, ui, features, intelligence, app } = config;

export default config;
