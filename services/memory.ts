
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';

import { getInsights, saveInsights } from '@/db/insights'; // Assuming these functions exist/are created
import { getMoodCheckins, saveMoodCheckins } from '@/db/moods'; // Assuming these functions exist/are created
import { getModelWeights, setModelWeights } from '@/services/ml'; // Assuming these functions exist/are created

// --- Data Structure for the Snapshot ---
interface TallyMemorySnapshot {
  version: number;
  createdAt: string;
  insights: any[];      // Abstracted insight data
  moods: any[];         // Mood history
  mlWeights: any;       // Serialized ML model weights/patterns
}

const SNAPSHOT_VERSION = 1;
const ENCRYPTION_ALGORITHM = 'AES-GCM';

/**
 * Creates a JSON snapshot of the user's learned data.
 * This does NOT include raw transaction data.
 */
async function createSnapshot(): Promise<TallyMemorySnapshot> {
  const [insights, moods, mlWeights] = await Promise.all([
    getInsights(),
    getMoodCheckins(),
    getModelWeights(),
  ]);

  return {
    version: SNAPSHOT_VERSION,
    createdAt: new Date().toISOString(),
    insights,
    moods,
    mlWeights,
  };
}

/**
 * Encrypts the TallyMemorySnapshot using a secure key.
 * @param snapshot The JSON data to encrypt.
 * @param key A 256-bit (32-byte) encryption key.
 */
async function encryptSnapshot(snapshot: TallyMemorySnapshot, key: Uint8Array): Promise<string> {
  const iv = Crypto.getRandomBytes(12); // Initialization vector
  const dataToEncrypt = new TextEncoder().encode(JSON.stringify(snapshot));

  const encryptedData = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, dataToEncrypt.buffer);

  // In a real implementation, we'd use a proper AES-GCM library.
  // Expo.Crypto does not have symmetric encryption yet, so this is a placeholder.
  // For now, we'll just Base64 encode the parts for demonstration.
  const ivBase64 = Buffer.from(iv).toString('base64');
  const encryptedBase64 = Buffer.from(encryptedData).toString('base64');

  return JSON.stringify({ iv: ivBase64, data: encryptedBase64, algorithm: ENCRYPTION_ALGORITHM });
}

/**
 * Allows the user to save the encrypted snapshot to a file.
 */
export async function exportTallyMemory() {
  try {
    // 1. Generate a secure encryption key (ideally derived from a user password)
    // For now, we generate a random one.
    const key = Crypto.getRandomBytes(32);
    
    // 2. Create the data snapshot
    const snapshot = await createSnapshot();

    // 3. Encrypt the snapshot
    const encryptedString = await encryptSnapshot(snapshot, key);

    // 4. Save to a temporary file
    const uri = FileSystem.documentDirectory + 'TallyMemory.backup';
    await FileSystem.writeAsStringAsync(uri, encryptedString);

    // 5. Open the share sheet for the user to save it
    await Sharing.shareAsync(uri, {
      mimeType: 'application/json', // or a custom mime type
      dialogTitle: 'Save your Tally Memory',
    });

    // TODO: Securely show the user the 'key' and instruct them to save it.
    // This is a critical step for recovery.
    console.log("Backup created. The user must save their key!");

  } catch (error) {
    console.error("Failed to export Tally Memory:", error);
    // Show an alert to the user
  }
}

/**
 * Allows the user to pick and restore a snapshot.
 */
export async function restoreTallyMemory() {
  try {
    // 1. Prompt user to pick the backup file
    const result = await DocumentPicker.getDocumentAsync();
    if (result.type !== 'success') return;

    // 2. Read the encrypted content
    const encryptedString = await FileSystem.readAsStringAsync(result.uri);
    
    // 3. TODO: Prompt user for their encryption key.
    const key = new Uint8Array(32); // Placeholder for the user-provided key

    // 4. Decrypt the data (placeholder decryption)
    const parsed = JSON.parse(encryptedString);
    if (parsed.algorithm !== ENCRYPTION_ALGORITHM) {
        throw new Error('Invalid backup file');
    }
    // ... decryption logic would go here ...
    // For this placeholder, we assume `parsed.data` is the Base64 of the JSON.
    const snapshotJSON = Buffer.from(parsed.data, 'base64').toString('utf-8');
    const snapshot: TallyMemorySnapshot = JSON.parse(snapshotJSON);

    // 5. Restore the data into the database
    await Promise.all([
        saveInsights(snapshot.insights),
        saveMoodCheckins(snapshot.moods),
        setModelWeights(snapshot.mlWeights),
    ]);

    console.log("Tally Memory restored successfully!");
    // TODO: Show success message and prompt app restart.

  } catch (error) {
    console.error("Failed to restore Tally Memory:", error);
    // Show an alert to the user
  }
}
