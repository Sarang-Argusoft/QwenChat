import { useCallback } from 'react';
import { useModelStore } from '@/store/modelStore';
import * as downloadService from '@/services/downloadService';
import * as llmService from '@/services/llmService';
import * as db from '@/services/dbService';
import { MODELS } from '@/constants/model';

export function useModel() {
    const {
        metadata,
        selectedModelId,
        metadataMap,
        setSelectedModel,
        setStatus,
        setMetadataForSelected,
        setMetadata,
        setDownloadProgress,
    } = useModelStore();

    // Derive the ModelConfig object for the currently selected model
    const selectedConfig = MODELS.find((m) => m.id === selectedModelId)!;

    // Called once on app start — syncs DB state into Zustand for all models
    const syncModelState = useCallback(async () => {
        for (const config of MODELS) {
            const saved = await db.getModelMetadata(config.id);
            if (!saved) continue;

            // Verify file still actually exists
            const fileExists = await downloadService.isModelDownloaded(config);
            const status = fileExists ? saved.status : 'not_downloaded';

            setMetadata(config.id, {
                ...saved,
                status: status === 'loading' || status === 'loaded' ? 'downloaded' : status,
            });
        }
    }, [setMetadata]);

    const downloadModel = useCallback(async () => {
        setStatus('downloading');
        try {
            const path = await downloadService.downloadModel(selectedConfig, (progress) => {
                setDownloadProgress(progress);
            });
            setMetadataForSelected({ localPath: path, status: 'downloaded', downloadProgress: 100 });
        } catch (err) {
            setStatus('error');
            console.error('[useModel] download error', err);
            throw err;
        }
    }, [selectedConfig, setStatus, setMetadataForSelected, setDownloadProgress]);

    const loadModel = useCallback(async () => {
        const path = metadata.localPath;
        if (!path) throw new Error('No local model path — download first');

        setStatus('loading');
        try {
            await llmService.loadModel(path);
            setStatus('loaded');
            await db.updateModelMetadata(selectedModelId, { status: 'loaded' });
        } catch (err) {
            setStatus('error');
            console.error('[useModel] load error', err);
            throw err;
        }
    }, [metadata.localPath, selectedModelId, setStatus]);

    const unloadModel = useCallback(async () => {
        await llmService.unloadModel();
        setStatus('downloaded');
        await db.updateModelMetadata(selectedModelId, { status: 'downloaded' });
    }, [selectedModelId, setStatus]);

    const deleteModel = useCallback(async () => {
        await llmService.unloadModel();
        await downloadService.deleteModel(selectedConfig);
        setMetadataForSelected({ localPath: null, status: 'not_downloaded', downloadProgress: 0 });
    }, [selectedConfig, setMetadataForSelected]);

    return {
        metadata,
        metadataMap,
        selectedModelId,
        selectedConfig,
        setSelectedModel,
        syncModelState,
        downloadModel,
        loadModel,
        unloadModel,
        deleteModel,
    };
}