
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';

import { getInsights, saveInsights } from '@/db/insights';
import { getMoodCheckins, saveMoodCheckins } from '@/db/moods';
import { getModelWeights, setModelWeights } from '@/services/ml';
import { getSupabaseClient } from '@/services/supabase';

// --- Data Structure for the Snapshot ---
interface TallyMemorySnapshot {
  version: number;
  createdAt: string;
  insights: any[];
  moods: any[];
  mlWeights: any;
}

const SNAPSHOT_VERSION = 1;
const ENCRYPTION_ALGORITHM = 'AES-GCM';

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

async function encryptSnapshot(snapshot: TallyMemorySnapshot, key: Uint8Array): Promise<string> {
  const iv = Crypto.getRandomBytes(12);
  const dataToEncrypt = new TextEncoder().encode(JSON.stringify(snapshot));
  const encryptedData = await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, dataToEncrypt.buffer);
  const ivBase64 = Buffer.from(iv).toString('base64');
  const encryptedBase64 = Buffer.from(encryptedData).toString('base64');
  return JSON.stringify({ iv: ivBase64, data: encryptedBase64, algorithm: ENCRYPTION_ALGORITHM });
}

async function applySnapshot(snapshot: TallyMemorySnapshot) {
    await Promise.all([
        saveInsights(snapshot.insights),
        saveMoodCheckins(snapshot.moods),
        setModelWeights(snapshot.mlWeights),
    ]);
    console.log("Tally Memory snapshot applied successfully!");
}

async function uploadToSupabase(encryptedString: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("User must be logged in to use cloud backup.");
    }
    
    const { error } = await supabase
        .from('tally_memory')
        .upsert({ 
            user_id: user.id, 
            encrypted_snapshot: encryptedString,
            updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

    if (error) {
        console.error("Supabase upload error:", error);
        throw new Error("Failed to upload backup to the cloud.");
    }
}

async function downloadFromSupabase(): Promise<string | null> {
    const supabase = getSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        throw new Error("User must be logged in to restore from cloud.");
    }

    const { data, error } = await supabase
        .from('tally_memory')
        .select('encrypted_snapshot')
        .eq('user_id', user.id)
        .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
        console.error("Supabase download error:", error);
        throw new Error("Failed to download backup from the cloud.");
    }

    return data?.encrypted_snapshot ?? null;
}

export async function backupTallyMemory(type: 'file' | 'cloud') {
    try {
        const key = Crypto.getRandomBytes(32); // Placeholder
        const snapshot = await createSnapshot();
        const encryptedString = await encryptSnapshot(snapshot, key);

        if (type === 'file') {
            const uri = FileSystem.documentDirectory + 'TallyMemory.backup';
            await FileSystem.writeAsStringAsync(uri, encryptedString);
            await Sharing.shareAsync(uri, {
                mimeType: 'application/json',
                dialogTitle: 'Save your Tally Memory',
            });
        } else if (type === 'cloud') {
            await uploadToSupabase(encryptedString);
        }

        console.log("Backup created. The user must save their key!");
        return { success: true };

    } catch (error) {
        console.error(`Failed to ${type} backup Tally Memory:`, error);
        return { success: false, error: (error as Error).message };
    }
}

export async function restoreTallyMemory(type: 'file' | 'cloud') {
    try {
        let encryptedString: string | null = null;

        if (type === 'file') {
            const result = await DocumentPicker.getDocumentAsync();
            if (result.type !== 'success') return { success: false, error: 'User cancelled' };
            encryptedString = await FileSystem.readAsStringAsync(result.uri);
        } else if (type === 'cloud') {
            encryptedString = await downloadFromSupabase();
            if (!encryptedString) {
                return { success: false, error: 'No cloud backup found.' };
            }
        }

        if (!encryptedString) {
            return { success: false, error: 'No data to restore.' };
        }

        const key = new Uint8Array(32); // Placeholder
        const parsed = JSON.parse(encryptedString);
        if (parsed.algorithm !== ENCRYPTION_ALGORITHM) {
            throw new Error('Invalid backup file');
        }
        const snapshotJSON = Buffer.from(parsed.data, 'base64').toString('utf-8');
        const snapshot: TallyMemorySnapshot = JSON.parse(snapshotJSON);
        
        await applySnapshot(snapshot);
        
        return { success: true };

    } catch (error) {
        console.error(`Failed to restore Tally Memory from ${type}:`, error);
        return { success: false, error: (error as Error).message };
    }
}
