import { Goal } from '@/types';
import { db, executeSqlAsync } from './database';

// --- Types ---
type GoalCreate = Omit<Goal, 'id' | 'current_amount' | 'start_date'>;

/**
 * Creates a new budget goal and saves it to the database.
 */
export const addGoal = async (goalData: GoalCreate): Promise<Goal> => {
  const startDate = new Date().toISOString();
  const sql = `
    INSERT INTO goals (name, target_amount, start_date, target_date, icon, color, archived)
    VALUES (?, ?, ?, ?, ?, ?, 0);
  `;
  const params = [goalData.name, goalData.target_amount, startDate, goalData.target_date, goalData.icon, goalData.color];

  return new Promise((resolve, reject) => {
    db.transaction(
      tx => {
        executeSqlAsync(tx, sql, params)
          .then(result => {
            const newGoal: Goal = {
              id: result.insertId!,
              ...goalData,
              current_amount: 0,
              start_date: startDate,
            };
            resolve(newGoal);
          })
          .catch(reject);
      },
      error => reject(error)
    );
  });
};

/**
 * Retrieves all non-archived budget goals from the database.
 */
export const getActiveGoals = async (): Promise<Goal[]> => {
    const sql = `SELECT * FROM goals WHERE archived = 0 ORDER BY target_date ASC;`;
    
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            executeSqlAsync(tx, sql)
                .then(result => {
                    const goals: Goal[] = result.rows._array;
                    resolve(goals);
                })
                .catch(reject);
        }, error => reject(error));
    });
};

/**
 * Updates the current amount of a specific goal.
 */
export const updateGoalAmount = async (id: number, newAmount: number): Promise<void> => {
    const sql = `UPDATE goals SET current_amount = ? WHERE id = ?;`;
    
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            executeSqlAsync(tx, sql, [newAmount, id])
                .then(() => resolve())
                .catch(reject);
        }, error => reject(error));
    });
};

/**
 * Archives a specific budget goal.
 */
export const archiveGoal = async (id: number): Promise<void> => {
    const sql = `UPDATE goals SET archived = 1 WHERE id = ?;`;
    
    return new Promise((resolve, reject) => {
        db.transaction(tx => {
            executeSqlAsync(tx, sql, [id])
                .then(() => resolve())
                .catch(reject);
        }, error => reject(error));
    });
};
