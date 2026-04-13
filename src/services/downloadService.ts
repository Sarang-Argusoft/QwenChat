import * as FileSystem from 'expo-file-system/legacy';
import { ModelConfig } from '@/constants/model';
import { updateModelMetadata } from './dbService';
import { useModelStore } from '@/store/modelStore';

export function getModelLocalPath(config: ModelConfig): string {
    // App's private document directory — persists across app restarts,
    // not visible to other apps, not cleared by Android's "Clear Cache"
    return `${FileSystem.documentDirectory}models/${config.filename}`;
}

export async function isModelDownloaded(config: ModelConfig): Promise<boolean> {
    const path = getModelLocalPath(config);
    const info = await FileSystem.getInfoAsync(path);
    return info.exists && (info.size ?? 0) > 100_000_000; // > 100MB sanity check
}

export async function downloadModel(
    config: ModelConfig,
    onProgress: (progress: number) => void
): Promise<string> {
    const localPath = getModelLocalPath(config);

    // Ensure directory exists
    const dir = `${FileSystem.documentDirectory}models/`;
    const dirInfo = await FileSystem.getInfoAsync(dir);
    if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    }

    // Remove any partial download
    const existing = await FileSystem.getInfoAsync(localPath);
    if (existing.exists && (existing.size ?? 0) < 100_000_000) {
        await FileSystem.deleteAsync(localPath, { idempotent: true });
    }

    const downloadResumable = FileSystem.createDownloadResumable(
        config.downloadUrl,
        localPath,
        {},
        (downloadProgress) => {
            const progress = Math.floor(
                (downloadProgress.totalBytesWritten /
                    downloadProgress.totalBytesExpectedToWrite) *
                100
            );
            onProgress(progress);
            useModelStore.getState().setDownloadProgress(progress);
        }
    );

    const result = await downloadResumable.downloadAsync();
    if (!result || result.status !== 200) {
        throw new Error(`Download failed: HTTP ${result?.status}`);
    }

    // Persist to DB
    await updateModelMetadata(config.id, { localPath, status: 'downloaded', downloadProgress: 100 });

    return localPath;
}

export async function deleteModel(config: ModelConfig): Promise<void> {
    const path = getModelLocalPath(config);
    await FileSystem.deleteAsync(path, { idempotent: true });
    await updateModelMetadata(config.id, { localPath: null, status: 'not_downloaded', downloadProgress: 0 });
}