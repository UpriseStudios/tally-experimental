import React, { ReactNode } from 'react';
import { render, waitFor, act } from '@testing-library/react-native';
import { ConnectedAccountsProvider, useConnectedAccounts } from './ConnectedAccountsContext';
import { SupabaseProvider } from './SupabaseContext'; // Assuming you have this
import { runSql } from '@/db';

// Mock the db module
jest.mock('@/db', () => ({
  runSql: jest.fn(),
}));

const mockRunSql = runSql as jest.Mock;

// Mock Supabase context if needed by your hooks
const MockSupabaseProvider = ({ children }: { children: ReactNode }) => (
  // Replace with a minimal mock if you have a Supabase context
  <>{children}</>
);

describe('ConnectedAccountsContext', () => {
  beforeEach(() => {
    mockRunSql.mockClear();
  });

  it('should load connected accounts on mount', async () => {
    const mockAccounts = [
      { id: 1, name: 'Test Bank', logo: 'logo.png', institution: 'test' },
    ];
    mockRunSql.mockResolvedValueOnce({ rows: { _array: mockAccounts } });

    let capturedAccounts: any[] | undefined;
    const TestComponent = () => {
      const { accounts } = useConnectedAccounts();
      capturedAccounts = accounts;
      return null;
    };

    render(
      <MockSupabaseProvider>
        <ConnectedAccountsProvider>
          <TestComponent />
        </ConnectedAccountsProvider>
      </MockSupabaseProvider>
    );

    await waitFor(() => {
      expect(capturedAccounts).toEqual(mockAccounts);
      expect(mockRunSql).toHaveBeenCalledWith("SELECT * FROM connected_accounts;");
    });
  });

  it('should allow adding a new account', async () => {
    // Start with no accounts
    mockRunSql.mockResolvedValueOnce({ rows: { _array: [] } });

    const newAccount = { id: 2, name: 'New Bank', institution: 'new', access_token: 'abc' };

    let capturedContext: any;
    const TestComponent = () => {
      capturedContext = useConnectedAccounts();
      return null;
    };

    render(
      <MockSupabaseProvider>
        <ConnectedAccountsProvider>
          <TestComponent />
        </ConnectedAccountsProvider>
      </MockSupabaseProvider>
    );

    await waitFor(() => expect(capturedContext.accounts).toEqual([]));

    // Mock the insertion and the refetch
    mockRunSql.mockResolvedValueOnce({ rows: { _array: [] } });
    mockRunSql.mockResolvedValueOnce({ rows: { _array: [newAccount] } });

    await act(async () => {
      await capturedContext.addAccount(newAccount);
    });

    await waitFor(() => {
      expect(mockRunSql).toHaveBeenCalledWith(
        `INSERT INTO connected_accounts (name, institution, access_token) VALUES (?, ?, ?);`,
        ['New Bank', 'new', 'abc']
      );
      expect(capturedContext.accounts).toEqual([newAccount]);
    });
  });
});
