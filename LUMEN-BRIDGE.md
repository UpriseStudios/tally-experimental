# Lumen Bridge - Complete Implementation Guide

## 🌉 What is Lumen Bridge?

A **privacy-first** connection between Tally (budget app) and Lumen (AI wellness app) that shares aggregated financial signals - NOT transaction details.

**Key principle**: Mirror-level insights, never statement-level data.

---

## 🎯 Architecture Overview

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│                 │         │   Supabase       │         │                 │
│  Tally App      │────────▶│   Bridge         │◀────────│  Lumen App      │
│  (Creates       │  HTTPS  │   (Signals       │  HTTPS  │  (Reads         │
│   Signals)      │         │    Storage)      │         │   Signals)      │
│                 │         │                  │         │                 │
└─────────────────┘         └──────────────────┘         └─────────────────┘
       ▲                            ▲                            ▲
       │                            │                            │
   User Consent               RLS Security                 User Request
   (Opt-in)                   (Privacy)                    (On-demand)
```

### Components

1. **Tally** - Generates signals, manages consent, publishes data
2. **Supabase Bridge** - Stores signals securely with RLS
3. **Lumen** - Reads signals when user requests (read-only)

---

## 📊 Data Contract (v1)

### What Gets Shared

```typescript
type TallySignalsV1 = {
  version: 1;
  asOf: string;              // ISO timestamp
  currency: "GBP" | "USD";

  // Financial mirrors (aggregated)
  safeToSpend?: number;      // Balance - upcoming bills
  runwayDays?: number;       // Days until money runs out
  upcomingBillsCount7d?: number;  // Count only
  upcomingBillsTotal7d?: number;  // Total only

  // Subscriptions (high-confidence only)
  subscriptionAlerts?: Array<{
    name: string;            // e.g., "Netflix"
    monthly: number;         // Amount
    confidence?: number;     // 0-1 scale
  }>;

  // Emotional (opt-in ONLY)
  stressFlag?: "none" | "mild" | "high";
};
```

### What NEVER Gets Shared

❌ Individual transactions
❌ Merchant details
❌ Account numbers
❌ Bank statements
❌ Transaction history
❌ Specific dates of purchases

---

## 🔐 Security & Privacy

### 1. Consent System

**Default**: OFF (sharing disabled)

Users must:
1. ✅ Explicitly enable sharing
2. ✅ Choose which signals to share (granular scopes)
3. ✅ Set duration (until revoked OR time-limited)
4. ✅ Sign in with Supabase Auth

### 2. Scopes (Granular Permissions)

```typescript
type SignalScope =
  | "signals:safe_to_spend"      // Safe-to-spend + runway
  | "signals:upcoming_bills"     // Bills count & total
  | "signals:subscriptions"      // Subscription alerts
  | "signals:stress";            // Emotional wellness (opt-in)
```

Users pick which scopes to grant. Each can be toggled independently.

### 3. Duration Options

- **Until revoked** (default, recommended)
- **24 hours** (auto-expires)
- **7 days** (auto-expires)

Auto-expiry triggers:
- Consent disabled
- Signals purged from cloud
- User must re-enable

### 4. Revoke (Instant & Complete)

```typescript
await revokeBridge();
```

**What happens:**
1. Local consent disabled
2. Cloud signals deleted
3. Connection broken
4. Optional: sign out

**Time to complete**: < 2 seconds

---

## 🏗️ Implementation in Tally

### Files Added

```
bridge/
├── types.ts                 # Signal & consent types
├── computeSignals.ts        # Generate signals from app state
├── consentStore.ts          # Local consent management
├── publishSignals.ts        # Upload to Supabase
└── revoke.ts                # Full disconnection

app/
└── connect-lumen.tsx        # Consent UI screen

supabase/
└── migrations/
    └── 001_lumen_bridge.sql # Database schema
```

### Usage Example

```typescript
import { computeSignals } from '@/bridge/computeSignals';
import { enableConsent } from '@/bridge/consentStore';
import { publishSignals } from '@/bridge/publishSignals';

// 1. User enables consent
await enableConsent(
  ['signals:safe_to_spend', 'signals:upcoming_bills'],
  'until_revoked'
);

// 2. Compute signals
const signals = computeSignals({
  balance: 1847.32,
  transactions,
  recurringCharges,
  monthlyExpenses: 800,
});

// 3. Publish (if consent active)
const result = await publishSignals(signals);
```

---

## 🎨 UI Flow

### Connect to Lumen Screen

1. **Header**: "Connect to Lumen"
2. **Privacy Notice**: Explains mirror-level data only
3. **Scope Toggles**: User picks what to share
   - ✅ Safe to Spend & Runway
   - ✅ Upcoming Bills
   - ✅ Subscription Alerts
   - ✅ Emotional Wellness (opt-in)
4. **Duration**: Until revoked / 24h / 7 days
5. **What won't be shared**: Explicit list of excluded data
6. **Actions**:
   - If not connected: "Enable Sharing" button
   - If connected: "Stop Sharing" button (destructive style)

### Settings Integration

Add to Settings screen:
```typescript
<Pressable onPress={() => router.push('/connect-lumen')}>
  <Text>Connect to Lumen</Text>
  {isConnected && <Badge>Connected</Badge>}
</Pressable>
```

---

## 🗄️ Supabase Setup

### 1. Run Migration

```sql
-- In Supabase SQL Editor
-- Run: supabase/migrations/001_lumen_bridge.sql
```

Creates:
- `tally_signals` table (with RLS)
- `bridge_consent` table (optional)
- Auto-expiry function
- Proper indexes

### 2. Configure Environment

```env
# .env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Enable Auth

In Supabase Dashboard:
- Authentication → Providers → Email (enable)
- Or: Google, Apple (for social auth)

### 4. Verify RLS

```sql
-- Should return true for both tables
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('tally_signals', 'bridge_consent');
```

---

## 🔄 Sync Strategy

### When to Publish

**Tally publishes signals when:**
1. ✅ User opens app (if consent active)
2. ✅ Financial state changes significantly
3. ✅ User manually refreshes
4. ❌ NOT on background tasks (privacy)

**Rate limiting**: Max once per 5 minutes (prevents spam)

### What Lumen Does

**Lumen pulls signals when:**
1. ✅ User asks for "Money view"
2. ✅ User enables "Spoons mode" with financial awareness
3. ❌ NOT automatically on app open (privacy)

**Lumen's query**:
```typescript
const { data } = await supabase
  .from('tally_signals')
  .select('signals_json')
  .eq('user_id', userId)
  .single();
```

---

## 🧪 Testing

### 1. Test Consent Flow

```typescript
import { enableConsent, isConsentActive } from '@/bridge/consentStore';

// Enable
await enableConsent(['signals:safe_to_spend'], 'until_revoked');

// Verify
const active = await isConsentActive(); // true

// Disable
await disableConsent();

// Verify
const stillActive = await isConsentActive(); // false
```

### 2. Test Signal Generation

```typescript
import { computeSignals } from '@/bridge/computeSignals';

const signals = computeSignals({
  balance: 1500,
  transactions: mockTransactions,
  recurringCharges: mockCharges,
  currency: 'GBP',
});

console.log(signals);
// {
//   version: 1,
//   asOf: "2025-01-28T...",
//   currency: "GBP",
//   safeToSpend: 1265.50,
//   runwayDays: 45,
//   ...
// }
```

### 3. Test Publish

```typescript
// Requires Supabase auth
await signInForBridge('user@example.com', 'password');

const result = await publishSignals(signals);
console.log(result.success); // true
```

### 4. Test Revoke

```typescript
const { success, errors } = await revokeBridge();
console.log(success); // true
console.log(errors); // []
```

---

## 📱 Pro vs Base Camp

### Base Camp (Free)
- ❌ Cannot connect to Lumen
- Local-only data
- No cloud sync

### Pro (Paid)
- ✅ Can connect to Lumen
- Must sign in (Supabase Auth)
- Full signal sharing

**Gate in code**:
```typescript
const { canConnectToLumen } = useEntitlements();

if (!canConnectToLumen) {
  // Show Pro upgrade prompt
  return <ProUpgradePrompt feature="Lumen Connection" />;
}
```

---

## 🔧 Troubleshooting

### Signals not publishing

**Check:**
1. Is consent enabled? `await isConsentActive()`
2. Is user authenticated? `await isAuthenticated()`
3. Are scopes selected? `await getGrantedScopes()`
4. Check browser console for errors

### "User not authenticated" error

**Solution**:
```typescript
// Sign in first
await signInForBridge(email, password);

// Then publish
await publishSignals(signals);
```

### Signals showing in Supabase but not in Lumen

**Check RLS policies**:
```sql
-- Verify user can read own signals
SELECT * FROM tally_signals WHERE user_id = auth.uid();
```

### Revoke not deleting cloud data

**Solution**:
```typescript
// Use full revoke instead of pause
await fullRevoke(); // Purges everything
```

---

## 🚀 Deployment Checklist

### Tally Side
- [ ] Supabase project created
- [ ] Migration run successfully
- [ ] RLS verified
- [ ] Environment variables set
- [ ] Auth configured
- [ ] Connect screen tested
- [ ] Revoke flow tested
- [ ] Rate limiting enabled

### Lumen Side
- [ ] Same Supabase project
- [ ] RLS read access verified
- [ ] UI for "View Tally data"
- [ ] Graceful handling when no data
- [ ] Privacy policy updated

### Both Apps
- [ ] Terms of Service updated
- [ ] Privacy policy covers bridge
- [ ] User education (help docs)
- [ ] Support for disconnect requests

---

## 📊 Monitoring & Analytics

### Track These Metrics

**Tally:**
- Connection rate (% users who enable)
- Scope preferences (which scopes most popular)
- Average duration before revoke
- Publish success rate
- Error rates

**Lumen:**
- How often users access Tally data
- Features that use signals
- User satisfaction with integration

**Combined:**
- Active bridges (users connected)
- Retention impact
- Support tickets related to bridge

---

## 🔮 Future Enhancements (v2+)

### Planned Features
1. **Transaction summaries** (opt-in, Pro++ only)
   - Last 7 days total by category
   - Still aggregated, no details
2. **Predicted cash flow** (7-day forecast)
3. **Goal tracking** (savings goals)
4. **Alerts in Lumen** (low balance warnings)

### Always Privacy-First
Every new feature:
- Explicit opt-in
- Granular scope
- Easy to revoke
- Minimized data

---

## 📚 API Reference

### Consent Store

```typescript
// Get current consent
const consent = await getConsent();

// Enable with scopes
await enableConsent(scopes, duration);

// Disable
await disableConsent();

// Update scopes
await updateScopes(newScopes);

// Check if active
const active = await isConsentActive();
```

### Publish Signals

```typescript
// Publish
const { success, error } = await publishSignals(signals);

// Delete
const { success } = await deleteSignals();

// Get published
const { signals } = await getPublishedSignals();
```

### Revoke

```typescript
// Quick revoke (keep auth)
await quickRevoke();

// Full revoke (sign out)
await fullRevoke();

// Check status
const status = await getRevokeStatus();
```

---

## 💡 Best Practices

### For Developers

1. **Always check consent** before publishing
2. **Rate limit** publishes (5-minute minimum)
3. **Validate signals** before sending
4. **Handle errors gracefully** (don't break app)
5. **Log important events** (connect, revoke, errors)

### For Users

1. **Review scopes** before enabling
2. **Use time-limited** if uncertain
3. **Revoke anytime** (it's instant)
4. **Check what's shared** (view published signals)

---

## 🎓 Examples

### Minimal Working Example

```typescript
// 1. Enable consent
await enableConsent(
  ['signals:safe_to_spend'],
  'until_revoked'
);

// 2. Generate signals
const signals = computeSignals({
  balance: 1500,
  transactions: [],
  recurringCharges: [],
});

// 3. Publish
await publishSignals(signals);

// 4. Later: revoke
await revokeBridge();
```

### Production Example

```typescript
// In app startup or significant financial change
async function syncWithLumen() {
  // Check consent
  const active = await isConsentActive();
  if (!active) return;

  // Check rate limit
  const shouldPublish = await shouldPublishNow();
  if (!shouldPublish) {
    console.log('Rate limited, skipping publish');
    return;
  }

  // Generate signals
  const signals = computeSignals(getFinancialState());

  // Validate
  const { valid, errors } = validateSignals(signals);
  if (!valid) {
    console.error('Invalid signals:', errors);
    return;
  }

  // Publish
  const result = await publishSignals(signals);
  
  if (result.success) {
    await recordPublishTime();
    console.log('✓ Signals published');
  } else {
    console.error('✗ Publish failed:', result.error);
  }
}
```

---

## 📝 Summary

**Lumen Bridge** is a privacy-first, consent-based system for sharing aggregated financial signals between Tally and Lumen.

**Key features:**
- ✅ User consent required (default OFF)
- ✅ Granular scopes
- ✅ Time-limited or permanent
- ✅ Instant revoke
- ✅ RLS security
- ✅ No transaction details

**Implementation status:** ✅ Complete and ready to deploy!

For questions or issues, check the inline code documentation or create an issue.
