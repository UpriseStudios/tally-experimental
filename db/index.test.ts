import { runSql, initializeDB } from './index';
import * as SQLite from 'expo-sqlite';

// Mock the expo-sqlite module
jest.mock('expo-sqlite', () => ({
  openDatabase: jest.fn(() => ({
    transaction: jest.fn((callback) => {
      const mockTx = {
        executeSql: jest.fn((sql, params, successCallback) => {
          const mockResultSet = { rows: { _array: [{ id: 1, name: 'Test Item' }] } };
          if (successCallback) {
            successCallback(mockTx, mockResultSet);
          }
        }),
      };
      callback(mockTx);
    }),
    closeAsync: jest.fn(),
    deleteAsync: jest.fn(),
  })),
}));

const mockOpenDatabase = SQLite.openDatabase as jest.Mock;

describe('Database Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('runSql', () => {
    it('should execute the given SQL and return the result', async () => {
      // We need to initialize the DB to open the mock DB connection
      await initializeDB(); 

      const sql = 'SELECT * FROM test WHERE id = ?';
      const params = [1];
      const result = await runSql(sql, params);

      expect(result.rows._array).toEqual([{ id: 1, name: 'Test Item' }]);
    });
  });
});
