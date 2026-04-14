import * as FileSystem from 'expo-file-system/legacy';
// import * as FileSystem from 'expo-file-system';
import { getModelConfig, type ModelId } from '@/constants/model';
import { updateModelMetadata } from './dbService';
import { useModelStore } from '@/store/modelStore';

export function getModelLocalPath(modelId: ModelId): string {
    const model = getModelConfig(modelId);
    // App's private document directory — persists across app restarts,
    // not visible to other apps, not cleared by Android's "Clear Cache"
    return `${FileSystem.documentDirectory}models/${model.filename}`;
}

export async function isModelDownloaded(modelId: ModelId): Promise<boolean> {
    const path = getModelLocalPath(modelId);
    const info = await FileSystem.getInfoAsync(path);
    return info.exists && (info.size ?? 0) > 100_000_000; // > 100MB sanity check
}

export async function getDownloadedModelSize(modelId: ModelId): Promise<number | null> {
    const path = getModelLocalPath(modelId);
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists || !info.size) return null;
    return info.size;
}

export async function getRemoteModelSize(modelId: ModelId): Promise<number | null> {
    const model = getModelConfig(modelId);

    try {
        const response = await fetch(model.downloadUrl, { method: 'HEAD' });
        const contentLength = response.headers.get('content-length');
        if (!contentLength) return null;

        const size = Number(contentLength);
        return Number.isFinite(size) && size > 0 ? size : null;
    } catch {
        return null;
    }
}

export async function downloadModel(
    modelId: ModelId,
    onProgress: (progress: number) => void
): Promise<string> {
    const model = getModelConfig(modelId);
    const localPath = getModelLocalPath(modelId);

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
        model.downloadUrl,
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

    const actualSize = await getDownloadedModelSize(modelId);

    // Persist to DB
    await updateModelMetadata(modelId, {
        localPath,
        sizeBytes: actualSize ?? model.sizeBytes,
        status: 'downloaded',
        downloadProgress: 100,
    });

    return localPath;
}

export async function deleteModel(modelId: ModelId): Promise<void> {
    const path = getModelLocalPath(modelId);
    await FileSystem.deleteAsync(path, { idempotent: true });
    await updateModelMetadata(modelId, { localPath: null, status: 'not_downloaded', downloadProgress: 0 });
}