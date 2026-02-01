# TrueLayer Integration & Pro Insights - Implementation Guide

## 🎉 What's New

Your Tally Budget Watcher app now has:
1. ✅ **Full TrueLayer Integration** - Connect real bank accounts
2. ✅ **Advanced Pro Insights** - AI-powered spending analysis
3. ✅ **Enhanced Insights Screen** - Pro upgrade flow

---

## 🏦 TrueLayer Bank Connection

### Setup Required

1. **Sign up for TrueLayer**
   - Visit https://console.truelayer.com/
   - Create an account and application
   - Get your Client ID and Client Secret

2. **Configure Environment Variables**
   Create a `.env` file:
   ```env
   EXPO_PUBLIC_TRUELAYER_CLIENT_ID=your_client_id_here
   EXPO_PUBLIC_TRUELAYER_CLIENT_SECRET=your_client_secret_here
   ```

3. **Configure Redirect URI**
   In TrueLayer Console, add these redirect URIs:
   - `tally://auth-callback` (for iOS)
   - `tally://auth-callback` (for Android)
   - `https://your-app.com/auth-callback` (for web/testing)

4. **Update app.json**
   Make sure your scheme is set:
   ```json
   {
     "expo": {
       "scheme": "tally"
     }
   }
   ```

### How It Works

The `services/trueLayer.ts` file handles:
- **OAuth Flow**: Opens TrueLayer auth in browser
- **Token Management**: Securely stores access/refresh tokens
- **Account Syncing**: Fetches accounts and balances
- **Transaction Import**: Pulls recent transactions
- **Auto-categorization**: Categorizes transactions automatically

### Usage Example

```typescript
import trueLayerService from '@/services/trueLayer';

// Initialize the service
await trueLayerService.initialize();

// Connect a bank
const result = await trueLayerService.connectBank();
if (result.success) {
  // Fetch accounts
  const accounts = await trueLayerService.getAccounts();
  
  // Convert to app format and add
  for (const account of accounts) {
    const connectedAccount = await trueLayerService.convertToConnectedAccount(account);
    await addAccount(connectedAccount);
  }
}

// Fetch transactions
const transactions = await trueLayerService.getTransactions(
  accountId,
  getDaysAgo(30), // From 30 days ago
  new Date()      // To now
);
```

### Security Features

- ✅ Tokens stored in `expo-secure-store` (hardware-backed on device)
- ✅ Automatic token refresh
- ✅ 90-day consent expiry (Open Banking standard)
- ✅ State parameter for CSRF protection
- ✅ No sensitive data in logs (production)

### Testing

TrueLayer provides a sandbox environment:
- Set `enable_mock: true` in dev mode
- Use mock bank credentials
- Test full flow without real bank connection

---

## 🧠 Pro Insights System

### Overview

The new `services/proInsights.ts` generates advanced financial insights for Pro users.

### Features

#### 1. **Spending Pattern Analysis**
- Detects category spending changes (>30% increase/decrease)
- Compares last 30 days vs previous 30 days
- Alerts on significant shifts

```typescript
// Example insight generated:
{
  type: 'baseline_shift',
  title: 'Food & Drink spending increased',
  description: 'Your food & drink spending is up 45% this month (£320 vs £220)',
  amount: 100,
  percentChange: 45,
  severity: 'warning'
}
```

#### 2. **Unusual Spending Detection**
- Uses statistical analysis (standard deviation)
- Flags days with spending >2 σ above mean
- Helps catch budget overruns

#### 3. **Savings Opportunities**
- Small frequent purchases (coffee, snacks)
- Same-day duplicate trips to merchants
- Expensive habits vs cheaper alternatives

```typescript
// Example insight:
{
  type: 'quiet_leak',
  title: 'Small purchases add up',
  description: 'You\'ve spent £85 on 42 small purchases (under £5) this month',
  amount: 85,
  severity: 'info'
}
```

#### 4. **Subscription Optimization**
- Detects duplicate subscriptions
- Calculates total subscription cost
- Annual spending summaries

#### 5. **Cash Flow Analysis**
- Calculates savings rate
- Compares to 20% recommended rate
- Provides actionable advice

#### 6. **Merchant Frequency Analysis**
- Identifies frequent merchants
- Suggests bulk purchases or subscriptions
- Coffee shop optimization

#### 7. **Weekend vs Weekday Spending**
- Compares spending patterns
- Flags >50% weekend spending increases
- Helps with budgeting

#### 8. **Category Optimization**
- Cross-category insights (groceries + food)
- Meal planning suggestions
- Bulk buying opportunities

### Usage

```typescript
import { generateProInsights } from '@/services/proInsights';

// Generate all insights
const insights = generateProInsights(transactions);

// Insights are sorted by severity and recency
insights.forEach(insight => {
  console.log(insight.title);
  console.log(insight.description);
  console.log(`Potential saving: £${insight.amount}`);
});
```

### Customization

Edit `proInsights.ts` to:
- Adjust thresholds (currently 30% for spending changes)
- Add new insight types
- Customize categorization logic
- Add merchant-specific rules

---

## 📱 Enhanced Insights Screen

### Free Users (Base Camp)
- See 3 basic insights
- Pro upgrade banner with benefits
- "Unlock Pro" call-to-action
- Shows "+X more Pro insights available"

### Pro Users
- See ALL AI-generated insights (15+)
- No upgrade banner
- Real-time insight generation
- Full analysis across all categories

### Implementation

The insights screen automatically:
1. Checks `canViewInsights` from entitlements
2. Generates Pro insights if enabled
3. Shows upgrade banner if not
4. Limits insights for free users

---

## 🔐 Security Best Practices

### Production Checklist

- [ ] Move credentials to secure environment variables
- [ ] Use `expo-secure-store` for tokens (already implemented)
- [ ] Enable TrueLayer production mode
- [ ] Add rate limiting to API calls
- [ ] Implement proper error tracking (Sentry)
- [ ] Add biometric auth before bank connections
- [ ] Encrypt sensitive data in AsyncStorage
- [ ] Test token refresh flow
- [ ] Handle consent expiry notifications

### Environment Setup

```bash
# .env.production
EXPO_PUBLIC_TRUELAYER_CLIENT_ID=prod_client_id
EXPO_PUBLIC_TRUELAYER_CLIENT_SECRET=prod_client_secret

# .env.development
EXPO_PUBLIC_TRUELAYER_CLIENT_ID=sandbox_client_id
EXPO_PUBLIC_TRUELAYER_CLIENT_SECRET=sandbox_client_secret
```

---

## 🧪 Testing Guide

### Test TrueLayer Connection

1. **Enable Sandbox Mode**
   ```typescript
   // In trueLayer.ts, it's already enabled for __DEV__
   enable_mock: __DEV__ ? 'true' : 'false'
   ```

2. **Use Mock Bank**
   - In app, click "Connect Bank"
   - Select any bank
   - Use TrueLayer's mock credentials
   - Test full OAuth flow

3. **Test Token Refresh**
   ```typescript
   // Set short expiry for testing
   const expiresIn = 60; // 1 minute instead of 1 hour
   // Make API calls after 1 minute
   // Should auto-refresh
   ```

### Test Pro Insights

```typescript
// Create test transaction data
const testTransactions = [
  { amount: -50, merchant: 'Starbucks', date: '2025-01-15', category: 'food_drink' },
  { amount: -50, merchant: 'Starbucks', date: '2025-01-16', category: 'food_drink' },
  // ... add 10 more Starbucks transactions
];

const insights = generateProInsights(testTransactions);
// Should generate "Frequent coffee purchases" insight
```

---

## 📊 Insights Algorithm Details

### Spending Pattern Detection

```typescript
// Calculation
const percentChange = ((recent - previous) / previous) * 100;

// Thresholds
if (percentChange > 30 && recent > 50) {
  // Significant increase
}
if (percentChange < -20 && previous > 50) {
  // Significant decrease (good!)
}
```

### Anomaly Detection

```typescript
// Statistical analysis
const averageDaily = sum / count;
const stdDev = calculateStdDev(dailySpending);

// Flag if > 2 standard deviations
if (spending > averageDaily + 2 * stdDev) {
  // Unusual spending day
}
```

### Savings Rate

```typescript
const savingsRate = ((income - expenses) / income) * 100;

// Recommendations
if (savingsRate < 10) {
  severity: 'warning'  // Too low
}
if (savingsRate >= 20) {
  severity: 'info'     // Great job!
}
```

---

## 🚀 Next Steps

### Week 1: Testing
- [ ] Set up TrueLayer sandbox account
- [ ] Test bank connection flow
- [ ] Verify token storage/refresh
- [ ] Test transaction import
- [ ] Review insights generated

### Week 2: Polish
- [ ] Add loading states to bank connection
- [ ] Improve error messages
- [ ] Add retry logic
- [ ] Test on iOS and Android
- [ ] Add analytics tracking

### Week 3: Production Prep
- [ ] Get production TrueLayer credentials
- [ ] Security audit
- [ ] Add consent management
- [ ] Implement disconnect flow
- [ ] Test token expiry handling

### Week 4: Launch
- [ ] Submit for Open Banking certification (if needed)
- [ ] Update privacy policy
- [ ] Add help documentation
- [ ] Monitor error rates
- [ ] Collect user feedback

---

## 🐛 Troubleshooting

### Bank Connection Fails

**Problem**: OAuth redirect not working
**Solution**: Check redirect URI in TrueLayer console matches app scheme

**Problem**: "No authorization code received"
**Solution**: User may have cancelled. Check state parameter validation.

**Problem**: Token exchange fails
**Solution**: Verify client ID and secret are correct

### Insights Not Showing

**Problem**: No Pro insights
**Solution**: Check `canViewInsights` in entitlements context

**Problem**: Insights seem wrong
**Solution**: Check transaction data quality and categorization

**Problem**: Too many insights
**Solution**: Adjust thresholds in `proInsights.ts`

### Performance Issues

**Problem**: Slow insight generation
**Solution**: Insights are calculated on-demand. Consider caching for 24h.

**Problem**: Too many API calls to TrueLayer
**Solution**: Implement local caching and batch requests

---

## 📚 Additional Resources

### TrueLayer
- Documentation: https://docs.truelayer.com/
- API Reference: https://docs.truelayer.com/reference
- Console: https://console.truelayer.com/
- Support: support@truelayer.com

### Open Banking
- Open Banking Standard: https://www.openbanking.org.uk/
- Consumer Guide: https://www.openbanking.org.uk/customers/
- Security Guide: https://www.openbanking.org.uk/customers/security-and-protection/

### Expo Secure Store
- Documentation: https://docs.expo.dev/versions/latest/sdk/securestore/
- Best Practices: https://docs.expo.dev/guides/using-securestore/

---

## 💡 Pro Tips

1. **Caching**: Cache TrueLayer responses for 5 minutes to reduce API calls
2. **Batch Updates**: Sync all accounts in one go, not one by one
3. **Error Handling**: Show user-friendly errors, log details for debugging
4. **Insights Tuning**: Adjust thresholds based on user feedback
5. **Testing**: Use TrueLayer sandbox extensively before going live

---

## 🎯 Success Metrics

Track these metrics to measure success:

### Bank Connections
- Connection success rate (target: >90%)
- Average time to connect
- Token refresh success rate
- Consent renewal rate

### Insights Engagement
- Insights viewed per user
- Insights acted upon
- Pro conversion from insights screen
- Insight dismissal rate

### User Satisfaction
- Feature usage frequency
- Session duration
- Retention improvement
- Support ticket reduction

---

**Need Help?**

Check the comprehensive documentation in the codebase:
- `services/trueLayer.ts` - Full TrueLayer implementation
- `services/proInsights.ts` - Insights algorithm
- `app/(tabs)/insights/index.tsx` - UI implementation

Your app now has enterprise-grade bank integration and intelligent insights! 🚀
