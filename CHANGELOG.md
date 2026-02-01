# Changelog

All notable changes to the Tally Budget Watcher project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **TrueLayer Bank Integration**: Real Open Banking API integration
  - Full OAuth flow for bank authentication
  - Secure token storage with expo-secure-store
  - Real-time account balance fetching
  - Transaction history retrieval
  - Automatic categorization of transactions
  - Support for 300+ UK & European banks
  - Sandbox mode for development/testing
  - Production-ready with proper error handling
  - See `TRUELAYER_SETUP.md` for complete setup guide

- **Secure Token Storage Service** (`services/tokenStorage.ts`):
  - Uses expo-secure-store on iOS/Android
  - Fallback to AsyncStorage on web
  - Encrypted storage for API tokens
  - Token expiry checking
  - Automatic token refresh support

- **TrueLayer Service** (`services/trueLayerService.ts`):
  - OAuth authentication flow
  - Account data fetching
  - Balance retrieval
  - Transaction history
  - Smart transaction categorization
  - Data format conversion to app types
  - Comprehensive error handling

- **Error Boundary Component**: Global error handling with user-friendly error screens
  - Catches React errors and prevents app crashes
  - Shows helpful error messages with retry functionality
  - Includes development-only error details
  - Ready for integration with error tracking services (Sentry, Bugsnag)

- **Currency Utilities** (`utils/currency.ts`):
  - `formatCurrency()` - Internationalized currency formatting with Intl API
  - `formatCurrencyCompact()` - Format without decimals for display
  - `getCurrencySymbol()` - Get currency symbol for supported currencies
  - `parseCurrency()` - Parse currency strings back to numbers
  - `formatTransactionAmount()` - Format with expense/income indicators
  - `isSupportedCurrency()` - Validate currency codes
  - Supports GBP, USD, EUR, CAD, AUD with easy extensibility

- **Date Utilities** (`utils/date.ts`):
  - `formatRelativeDate()` - Smart date formatting (Today, Yesterday, day names)
  - `formatTransactionDate()` - Consistent transaction date formatting
  - `getDaysAgo()` / `getDaysAhead()` - Date calculation helpers
  - `formatDateRange()` - Format date ranges for display
  - `getTimeOfDayGreeting()` - Time-based greetings
  - `formatDateForAPI()` - ISO 8601 formatting for APIs
  - `isPastDate()` / `isToday()` - Date validation helpers
  - `getCurrentMonthRange()` / `getCurrentWeekRange()` - Date range helpers

- **Enhanced Entitlements System**:
  - Added `ENTITLEMENT_LIMITS` configuration object for easy limit management
  - New entitlement properties:
    - `transactionHistoryDays` - How far back users can view transactions
    - `canViewInsights` - Feature flag for insights access
    - `canViewAnnualWrapped` - Feature flag for annual summary
    - `canViewSubscriptionAudit` - Feature flag for subscription analysis
  - Better separation of Pro and Bank Sync features

- **Testing Infrastructure**:
  - Jest configuration (`jest.config.js`)
  - Jest setup file with mocked Expo modules
  - Example test files:
    - `__tests__/utils/currency.test.ts` - Currency utility tests
    - `__tests__/utils/date.test.ts` - Date utility tests
  - Test scripts in package.json:
    - `npm test` - Run all tests
    - `npm run test:watch` - Watch mode for development
    - `npm run test:coverage` - Generate coverage reports
    - `npm run type-check` - TypeScript type checking

### Changed
- **Bank Connection Screen** (`app/bank-connection.tsx`):
  - Now uses real TrueLayer API instead of mocks
  - Proper OAuth authentication flow
  - Real account data from connected banks
  - Improved error handling with user feedback
  - Transaction syncing capability
  - Support for multiple account types (current, savings, credit)

- **App Configuration** (`app.json`):
  - Updated scheme from `rork-app` to `tallybudget`
  - Required for TrueLayer OAuth callbacks
  - Better app identification

- **Dependencies** (`package.json`):
  - Added expo-secure-store for secure token storage
  - Required for production bank integrations

- **ConnectedAccountsContext**: Fixed race conditions in async operations
  - Updated `addAccount()`, `removeAccount()`, and `updateAccount()` to use functional setState
  - Removed stale closure dependencies
  - Added error re-throwing for better error handling up the chain
  - Changed `console.log` to `console.error` for errors

- **Today Screen** (`app/(tabs)/(today)/index.tsx`):
  - Now uses `formatCurrencyCompact()` for all currency displays
  - Uses `formatRelativeDate()` for date display
  - Uses `getTimeOfDayGreeting()` for greeting
  - Removed duplicate utility functions
  - Updated to use new entitlement flags (`canViewSubscriptionAudit`, `canViewAnnualWrapped`)
  - Improved error handling with `console.error` instead of `console.log`

- **SafeToSpendCard Component**:
  - Updated to use `formatCurrencyCompact()` utility
  - More consistent currency formatting throughout

- **Root Layout** (`app/_layout.tsx`):
  - Wrapped entire app with `ErrorBoundary`
  - Added error handling for the entire application tree

### Fixed
- Race conditions in `ConnectedAccountsContext` when rapidly adding/removing accounts
- Hardcoded currency symbols replaced with flexible formatter
- Inconsistent date formatting across the app
- Missing error handling for various async operations

### Development
- Added comprehensive TypeScript type definitions for new utilities
- Improved code organization with dedicated utils folder
- Better separation of concerns between UI and business logic
- Enhanced developer experience with testing tools

## [1.0.0] - Initial Release

### Features
- 💰 Safe to Spend calculator with upcoming bills
- 📊 Transaction tracking with categories
- 🔄 Recurring charge detection
- 📅 Cash flow calendar
- 💳 Bank account management (mock data)
- 😊 Mood tracking for financial wellness
- 📈 Spending insights
- 🎁 Annual wrapped summary
- 🔔 Subscription audit
- 📸 Receipt scanning
- ➕ Manual expense entry
- 💎 Pro features with entitlements system
- 🔄 Bank Sync subscription model

### Technical
- Built with React Native & Expo
- File-based routing with Expo Router
- TypeScript throughout
- Context-based state management
- AsyncStorage for local persistence
- Modern React patterns (hooks, functional components)

---

## Upgrade Guide

### To use the new utilities:

**Currency formatting:**
```typescript
// Old
<Text>£{amount.toFixed(2)}</Text>

// New
import { formatCurrency, formatCurrencyCompact } from '@/utils/currency';
<Text>{formatCurrency(amount)}</Text>
<Text>{formatCurrencyCompact(amount)}</Text>
```

**Date formatting:**
```typescript
// Old
const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

// New
import { formatRelativeDate } from '@/utils/date';
const date = formatRelativeDate(new Date());
```

**Entitlements:**
```typescript
// Old
const { hasPro } = useEntitlements();
if (!hasPro) { /* lock feature */ }

// New
const { canViewAnnualWrapped, canViewSubscriptionAudit } = useEntitlements();
if (!canViewAnnualWrapped) { /* lock feature */ }
```

---

## Notes

- Mock data is still being used for transactions and bank accounts
- Real bank integration (TrueLayer/Plaid) is planned for future release
- In-app purchases need to be implemented with RevenueCat or expo-iap
- Consider implementing Sentry or Bugsnag for production error tracking
