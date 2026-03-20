import { useCallback } from 'react';
import { useModelStore } from '@/store/modelStore';
import * as downloadService from '@/services/downloadService';
import * as llmService from '@/services/llmService';
import * as db from '@/services/dbService';

export function useModel() {
    const { metadata, setStatus, setMetadata, setDownloadProgress } = useModelStore();

    // Called once on app start — syncs DB state into Zustand
    const syncModelState = useCallback(async () => {
        const saved = await db.getModelMetadata();
        if (!saved) return;

        // Verify file still actually exists
        const fileExists = await downloadService.isModelDownloaded();
        const status = fileExists ? saved.status : 'not_downloaded';

        setMetadata({
            ...saved,
            status: status === 'loading' || status === 'loaded' ? 'downloaded' : status,
        });
    }, [setMetadata]);

    const downloadModel = useCallback(async () => {
        setStatus('downloading');
        try {
            const path = await downloadService.downloadModel((progress) => {
                setDownloadProgress(progress);
            });
            setMetadata({ localPath: path, status: 'downloaded', downloadProgress: 100 });
        } catch (err) {
            setStatus('error');
            console.error('[useModel] download error', err);
            throw err;
        }
    }, [setStatus, setMetadata, setDownloadProgress]);

    const loadModel = useCallback(async () => {
        const path = metadata.localPath;
        if (!path) throw new Error('No local model path — download first');

        setStatus('loading');
        try {
            await llmService.loadModel(path);
            setStatus('loaded');
            await db.updateModelMetadata({ status: 'loaded' });
        } catch (err) {
            setStatus('error');
            console.error('[useModel] load error', err);
            throw err;
        }
    }, [metadata.localPath, setStatus]);

    const unloadModel = useCallback(async () => {
        await llmService.unloadModel();
        setStatus('downloaded');
        await db.updateModelMetadata({ status: 'downloaded' });
    }, [setStatus]);

    const deleteModel = useCallback(async () => {
        await llmService.unloadModel();
        await downloadService.deleteModel();
        setMetadata({ localPath: null, status: 'not_downloaded', downloadProgress: 0 });
    }, [setMetadata]);

    return { metadata, syncModelState, downloadModel, loadModel, unloadModel, deleteModel };
}