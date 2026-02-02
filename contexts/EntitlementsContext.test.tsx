import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import { EntitlementsProvider, useEntitlements } from './EntitlementsContext';
import Purchases from 'react-native-purchases';

// Mock react-native-purchases
jest.mock('react-native-purchases', () => ({
  setDebugLogsEnabled: jest.fn(),
  configure: jest.fn(),
  addCustomerInfoUpdateListener: jest.fn(() => jest.fn()), // Returns a cleanup function
  getCustomerInfo: jest.fn(),
}));

const mockGetCustomerInfo = Purchases.getCustomerInfo as jest.Mock;

describe('EntitlementsContext', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should set isPro to true if user has active pro entitlement', async () => {
    // Mock customer info to simulate a pro user
    mockGetCustomerInfo.mockResolvedValueOnce({
      entitlements: {
        active: { pro: {} },
      },
    });

    let capturedIsPro: boolean | undefined;

    // Test component to consume the context
    const TestComponent = () => {
      const { isPro } = useEntitlements();
      capturedIsPro = isPro;
      return null;
    };

    render(
      <EntitlementsProvider>
        <TestComponent />
      </EntitlementsProvider>
    );

    // Wait for the customer info to be processed
    await waitFor(() => {
      expect(capturedIsPro).toBe(true);
    });
  });

  it('should set isPro to false if user does not have active pro entitlement', async () => {
    // Mock customer info to simulate a non-pro user
    mockGetCustomerInfo.mockResolvedValueOnce({
      entitlements: {
        active: {}, // No active entitlements
      },
    });

    let capturedIsPro: boolean | undefined;

    const TestComponent = () => {
      const { isPro } = useEntitlements();
      capturedIsPro = isPro;
      return null;
    };

    render(
      <EntitlementsProvider>
        <TestComponent />
      </EntitlementsProvider>
    );

    await waitFor(() => {
      expect(capturedIsPro).toBe(false);
    });
  });
});
