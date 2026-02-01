# TrueLayer Integration Setup Guide

## Overview

Tally Budget Watcher now includes **full TrueLayer Open Banking integration** for connecting real bank accounts and syncing transactions automatically.

---

## 🚀 Quick Start

### 1. Get TrueLayer Credentials

1. **Sign up for TrueLayer Console**:
   - Go to [https://console.truelayer.com/](https://console.truelayer.com/)
   - Create a free account
   - Verify your email

2. **Create an Application**:
   - Click "Create Application"
   - Name it "Tally Budget Watcher" (or your app name)
   - Select "Sandbox" environment for development

3. **Get Your Credentials**:
   - Copy your **Client ID**
   - Copy your **Client Secret**
   - ⚠️ Keep these secure! Never commit them to version control

4. **Configure Redirect URI**:
   - In TrueLayer Console, go to your app settings
   - Add redirect URI: `tallybudget://truelayer/callback`
     - This comes from the app's Expo scheme (`app.json` → `expo.scheme`) + the callback path used in code.
   - Click "Save"

### 2. Configure Your App

1. **Create Environment File**:
   ```bash
   cp .env.example .env
   ```

2. **Add Your Credentials**:
   Edit `.env` and add your TrueLayer credentials:
   ```env
   EXPO_PUBLIC_TRUELAYER_CLIENT_ID=your-actual-client-id
   EXPO_PUBLIC_TRUELAYER_CLIENT_SECRET=your-actual-client-secret
   EXPO_PUBLIC_TRUELAYER_ENVIRONMENT=sandbox
   ```

3. **Confirm app.json scheme**:
   This repo currently uses:
   ```json
   {
     "expo": {
       "scheme": "tallybudget"
     }
   }
   ```

### 3. Install Dependencies

```bash
npm install
# or
bun install
```

### 4. Test the Integration

1. **Run the app**:
   ```bash
   npm start
   ```

2. **Connect a test bank**:
   - Navigate to Settings
   - Tap "Add Bank"
   - Select a bank (use "Mock Bank" in sandbox mode)
   - Complete the authorization flow
   - Select accounts to sync

---

## 📋 Features

### What's Included

✅ **Bank Account Connection**
- OAuth 2.0 flow via TrueLayer
- Secure token storage with expo-secure-store
- Automatic token refresh
- Support for multiple banks

✅ **Account Syncing**
- Real-time balance updates
- Account details (name, type, last 4 digits)
- Support for current, savings, and credit accounts

✅ **Transaction Import**
- Automatic transaction categorization
- Merchant name detection
- Historical transaction sync
- Recurring transaction detection

✅ **Security**
- Secure token storage
- Encrypted communication
- 90-day consent management
- Easy account disconnection

---

## 🏗️ Architecture

### File Structure

```
services/
  └── trueLayerService.ts   # TrueLayer API service

app/
  └── bank-connection.tsx   # Bank connection UI (UPDATED)

contexts/
  └── ConnectedAccountsContext.tsx  # Account management
```

### How It Works

```
User taps "Add Bank"
      ↓
App opens TrueLayer auth page (in-app browser)
      ↓
User selects bank and logs in
      ↓
Bank redirects back with auth code
      ↓
App exchanges code for access token
      ↓
App fetches accounts and balances
      ↓
User selects which accounts to sync
      ↓
Accounts saved to app storage
      ↓
Transactions synced automatically
```

---

## 🔧 API Reference

### TrueLayerService

Located in `services/trueLayerService.ts`

#### Methods

**`initialize()`**
- Loads stored tokens
- Refreshes expired tokens
- Call this on app startup

**`connectBank()`**
- Initiates OAuth flow
- Returns `{ success: boolean, error?: string }`
- Opens browser for user authentication

**`getAccounts()`**
- Fetches connected bank accounts
- Returns array of `TrueLayerAccount[]`
- Requires valid access token

**`getBalance(accountId: string)`**
- Gets current balance for an account
- Returns `TrueLayerBalance`

**`getTransactions(accountId: string, fromDate?, toDate?)`**
- Fetches transactions for an account
- Optional date range filtering
- Returns `TrueLayerTransaction[]`

**`disconnect()`**
- Revokes consent and clears tokens
- Removes all stored credentials

#### Helper Methods

**`convertToConnectedAccount(trueLayerAccount)`**
- Converts TrueLayer format to app format
- Fetches balance automatically

**`convertToTransactions(trueLayerTransactions)`**
- Converts TrueLayer transactions to app format
- Auto-categorizes transactions
- Detects merchants

---

## 🧪 Testing

### Sandbox Mode

TrueLayer provides a sandbox environment for testing:

1. **Mock Bank Available**:
   - When in sandbox mode, you'll see "Mock Bank" in the bank list
   - Use any credentials to log in
   - Creates test accounts automatically

2. **Test Data**:
   - Mock accounts include sample transactions
   - Balances update in real-time
   - All API features work identically to production

### Test Flow

```bash
# 1. Ensure sandbox mode
EXPO_PUBLIC_TRUELAYER_ENVIRONMENT=sandbox

# 2. Run app
npm start

# 3. Test bank connection
# - Go to Settings → Add Bank
# - Select "Mock Bank"
# - Use any credentials (e.g., username: test, password: test)
# - Authorize access
# - Select accounts
# - Verify accounts appear in app
```

---

## 🔐 Security Best Practices

### Development
- ✅ Use `.env` for credentials
- ✅ Add `.env` to `.gitignore`
- ✅ Use sandbox mode for testing
- ✅ Never commit credentials

### Production
- ⚠️ **Move client_secret to backend**
  - Client secrets should NOT be in mobile apps
  - Implement backend token exchange
  - Mobile app only handles auth code

- ✅ Use expo-secure-store for tokens
- ✅ Enable SSL pinning
- ✅ Implement certificate pinning
- ✅ Add biometric authentication
- ✅ Monitor for suspicious activity

---

## 📱 Production Deployment

### Before Going Live

1. **Switch to Production Environment**:
   ```env
   EXPO_PUBLIC_TRUELAYER_ENVIRONMENT=production
   ```

2. **Apply for Production Access**:
   - Contact TrueLayer to upgrade from sandbox
   - Complete compliance requirements
   - Update redirect URIs for production

3. **Implement Backend Token Exchange**:
   ```typescript
   // ❌ DON'T do this in production (client secret exposed)
  // Mobile apps are public clients: use PKCE and do NOT use a client secret.
  const token = await exchangeCodeForToken(code);

   // ✅ DO this in production (backend handles secret)
   const token = await yourBackend.exchangeToken(code);
   ```

4. **Add Error Monitoring**:
   - Integrate Sentry
   - Monitor failed connections
   - Track API errors

5. **Test with Real Banks**:
   - Test with multiple banks
   - Verify transaction import
   - Check consent renewal flow

---

## 🐛 Troubleshooting

### Common Issues

**"Authentication failed"**
- Check redirect URI matches exactly in TrueLayer Console
- Verify client ID and secret are correct
- Ensure environment is set to "sandbox" for testing

**"No accounts found"**
- User may have cancelled flow
- Bank may not have supported accounts
- Check API credentials

**"Token expired"**
- Tokens expire after ~1 hour
- Service automatically refreshes
- Ensure refresh token is stored

**"Connection was cancelled"**
- User closed browser before completing
- This is normal - just try again

### Debug Mode

Enable detailed logging:

```typescript
// In services/trueLayer.ts
const DEBUG = __DEV__; // Enable debug logs in development

if (DEBUG) {
  console.log('TrueLayer request:', endpoint, options);
  console.log('TrueLayer response:', data);
}
```

### Check Token Status

```typescript
import trueLayerService from '@/services/trueLayer';

// Check if authenticated
const isAuth = trueLayerService.isAuthenticated();
console.log('Authenticated:', isAuth);

// Clear tokens if needed
await trueLayerService.clearTokens();
```

---

## 📊 Transaction Categorization

The service automatically categorizes transactions:

| Category | Detection Logic |
|----------|----------------|
| Income | Positive amount, contains "salary" |
| Groceries | Tesco, Sainsbury's, Asda, Waitrose, Morrisons |
| Food & Drink | Restaurant, cafe, Pret, Costa |
| Transport | Uber, TfL, train, petrol |
| Subscriptions | Netflix, Spotify, Amazon Prime |
| Bills | Council tax, water, electric, gas |

**Customize Categories**:
Edit the `categorizeTransaction()` method in `services/trueLayer.ts`

---

## 🔄 Sync Strategy

### Initial Sync
- Imports last 90 days of transactions
- Downloads all available accounts
- Gets current balances

### Ongoing Sync
- Refresh tokens automatically
- Sync new transactions daily
- Update balances on app open
- Re-authorize if consent expires

### Manual Refresh
Users can manually trigger sync:
- Pull to refresh on transactions screen
- "Sync Now" button in settings

---

## 🎯 Next Steps

### Enhancements to Add

1. **Background Sync**:
   ```typescript
   import * as BackgroundFetch from 'expo-background-fetch';
   import * as TaskManager from 'expo-task-manager';
   
   TaskManager.defineTask('SYNC_TRANSACTIONS', async () => {
     await trueLayerService.syncAllAccounts();
   });
   ```

2. **Push Notifications**:
   - Notify on large transactions
   - Alert when bills are due
   - Consent expiry warnings

3. **Transaction Rules**:
   - Custom categorization rules
   - Auto-split transactions
   - Budget alerts

4. **Multi-Currency**:
   - Support foreign accounts
   - Currency conversion
   - Exchange rate tracking

---

## 📚 Resources

- [TrueLayer Documentation](https://docs.truelayer.com/)
- [Open Banking Standard](https://www.openbanking.org.uk/)
- [Expo SecureStore Docs](https://docs.expo.dev/versions/latest/sdk/securestore/)
- [OAuth 2.0 Spec](https://oauth.net/2/)

---

## ✅ Checklist

Before deploying:

- [ ] TrueLayer account created
- [ ] App registered in TrueLayer Console
- [ ] Credentials added to `.env`
- [ ] Redirect URI configured
- [ ] Tested with Mock Bank
- [ ] Error handling implemented
- [ ] Token refresh working
- [ ] Accounts sync successfully
- [ ] Transactions import correctly
- [ ] Biometric auth added (recommended)
- [ ] Backend token exchange (production only)
- [ ] Sentry error tracking enabled
- [ ] Privacy policy updated
- [ ] Terms of service includes Open Banking consent

---

## 🆘 Support

**Need help?**
- [TrueLayer Support](https://docs.truelayer.com/docs/support)
- [Expo Forums](https://forums.expo.dev/)
- Check the troubleshooting section above

**Found a bug?**
- Check console logs
- Review TrueLayer API responses
- Test with Mock Bank first
- Verify credentials and configuration

---

**🎉 You're ready to connect real banks!**

Start with sandbox mode, test thoroughly, then move to production when ready.
