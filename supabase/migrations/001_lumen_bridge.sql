-- Lumen Bridge - Supabase Schema
-- Privacy-first signal sharing between Tally and Lumen

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- Table: tally_signals
-- Stores aggregated financial signals (NOT individual transactions)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tally_signals (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  signals_json JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster updates
CREATE INDEX IF NOT EXISTS idx_tally_signals_updated_at 
  ON public.tally_signals(updated_at);

-- ============================================================================
-- Table: bridge_consent (optional - can store in Tally only)
-- Tracks consent state for auditing
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.bridge_consent (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL DEFAULT false,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for expiry cleanup
CREATE INDEX IF NOT EXISTS idx_bridge_consent_expires_at 
  ON public.bridge_consent(expires_at) 
  WHERE expires_at IS NOT NULL;

-- ============================================================================
-- Row Level Security (RLS) Policies
-- Users can only access their own data
-- ============================================================================

-- Enable RLS
ALTER TABLE public.tally_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bridge_consent ENABLE ROW LEVEL SECURITY;

-- tally_signals policies
CREATE POLICY "Users can view own signals"
  ON public.tally_signals
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own signals"
  ON public.tally_signals
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own signals"
  ON public.tally_signals
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own signals"
  ON public.tally_signals
  FOR DELETE
  USING (auth.uid() = user_id);

-- bridge_consent policies
CREATE POLICY "Users can view own consent"
  ON public.bridge_consent
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own consent"
  ON public.bridge_consent
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own consent"
  ON public.bridge_consent
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own consent"
  ON public.bridge_consent
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- Functions for automatic cleanup and maintenance
-- ============================================================================

-- Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for tally_signals
CREATE TRIGGER update_tally_signals_updated_at
  BEFORE UPDATE ON public.tally_signals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for bridge_consent
CREATE TRIGGER update_bridge_consent_updated_at
  BEFORE UPDATE ON public.bridge_consent
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Function: Purge expired signals
-- Run this via cron or edge function
-- ============================================================================

CREATE OR REPLACE FUNCTION purge_expired_signals()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete signals for users with expired consent
  DELETE FROM public.tally_signals
  WHERE user_id IN (
    SELECT user_id 
    FROM public.bridge_consent 
    WHERE expires_at IS NOT NULL 
    AND expires_at < NOW()
  );
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Also disable expired consent
  UPDATE public.bridge_consent
  SET enabled = false
  WHERE expires_at IS NOT NULL 
  AND expires_at < NOW()
  AND enabled = true;
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION purge_expired_signals() TO authenticated;

-- ============================================================================
-- Example queries for Lumen to use
-- ============================================================================

-- Get signals for current user (Lumen side)
-- SELECT signals_json FROM public.tally_signals WHERE user_id = auth.uid();

-- Check if user has Tally connected (Lumen side)
-- SELECT EXISTS(SELECT 1 FROM public.tally_signals WHERE user_id = auth.uid());

-- Get consent state (if using consent table)
-- SELECT * FROM public.bridge_consent WHERE user_id = auth.uid();

-- ============================================================================
-- Verification queries (run these after setup)
-- ============================================================================

-- Verify RLS is enabled
-- SELECT tablename, rowsecurity FROM pg_tables 
-- WHERE schemaname = 'public' 
-- AND tablename IN ('tally_signals', 'bridge_consent');

-- Check policies
-- SELECT * FROM pg_policies 
-- WHERE schemaname = 'public' 
-- AND tablename IN ('tally_signals', 'bridge_consent');

-- ============================================================================
-- Notes for implementation
-- ============================================================================

-- 1. This schema keeps data minimal and privacy-focused
-- 2. Users can only see their own data (RLS enforced)
-- 3. Expired signals are auto-purged via function
-- 4. All timestamps in UTC for consistency
-- 5. JSONB allows flexible signal schema evolution
-- 6. ON DELETE CASCADE ensures cleanup when user deletes account

-- ============================================================================
-- Optional: Indexes for performance at scale
-- ============================================================================

-- If you expect millions of users, add these:
-- CREATE INDEX idx_tally_signals_created_at ON public.tally_signals(created_at);
-- CREATE INDEX idx_bridge_consent_enabled ON public.bridge_consent(enabled) WHERE enabled = true;

-- ============================================================================
-- Sample data structure for signals_json
-- ============================================================================

-- {
--   "version": 1,
--   "asOf": "2025-01-28T20:00:00Z",
--   "currency": "GBP",
--   "safeToSpend": 1245.50,
--   "runwayDays": 45,
--   "upcomingBillsCount7d": 3,
--   "upcomingBillsTotal7d": 234.50,
--   "subscriptionAlerts": [
--     {
--       "name": "Netflix",
--       "monthly": 15.99,
--       "confidence": 0.95
--     }
--   ],
--   "stressFlag": "none"
-- }
