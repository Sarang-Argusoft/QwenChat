import { useCallback } from 'react';
import { useModelStore } from '@/store/modelStore';
import * as downloadService from '@/services/downloadService';
import * as llmService from '@/services/llmService';
import * as db from '@/services/dbService';
import { getModelConfig, type ModelId } from '@/constants/model';

export function useModel() {
    const {
        activeModelId,
        metadata,
        setActiveModelId,
        setStatus,
        setMetadata,
        replaceMetadata,
        setDownloadProgress,
    } = useModelStore();

    // Called once on app start — syncs DB state into Zustand
    const syncModelState = useCallback(async (modelId = activeModelId) => {
        const saved = await db.getModelMetadata(modelId);
        if (!saved) return;

        // Verify file still actually exists
        const fileExists = await downloadService.isModelDownloaded(modelId);
        const downloadedSize = fileExists
            ? await downloadService.getDownloadedModelSize(modelId)
            : null;
        const remoteSize = !fileExists
            ? await downloadService.getRemoteModelSize(modelId)
            : null;
        const isActiveModelLoaded =
            llmService.isModelLoaded() && llmService.getLoadedModelId() === modelId;
        const status = !fileExists
            ? 'not_downloaded'
            : isActiveModelLoaded
                ? 'loaded'
                : saved.status;
        const sizeBytes = downloadedSize ?? remoteSize ?? saved.sizeBytes;

        if (fileExists && !isActiveModelLoaded && saved.status === 'loaded') {
            await db.updateModelMetadata(modelId, { status: 'downloaded' });
        }

        if (sizeBytes !== saved.sizeBytes) {
            await db.updateModelMetadata(modelId, { sizeBytes });
        }

        replaceMetadata({
            ...saved,
            sizeBytes,
            status: status === 'loading' ? 'downloaded' : status,
        });
    }, [activeModelId, replaceMetadata]);

    const selectModel = useCallback(async (modelId: ModelId) => {
        if (modelId === activeModelId) return;

        setActiveModelId(modelId);
        const saved = await db.getModelMetadata(modelId);
        const model = getModelConfig(modelId);

        replaceMetadata(
            saved ?? {
                id: model.id,
                name: model.name,
                filename: model.filename,
                localPath: null,
                sizeBytes: model.sizeBytes,
                status: 'not_downloaded',
                downloadProgress: 0,
                contextLength: model.contextLength,
            }
        );

        await syncModelState(modelId);
    }, [activeModelId, replaceMetadata, setActiveModelId, syncModelState]);

    const downloadModel = useCallback(async () => {
        setStatus('downloading');
        try {
            const path = await downloadService.downloadModel(activeModelId, (progress) => {
                setDownloadProgress(progress);
            });
            setMetadata({ localPath: path, status: 'downloaded', downloadProgress: 100 });
        } catch (err) {
            setStatus('error');
            console.error('[useModel] download error', err);
            throw err;
        }
    }, [activeModelId, setStatus, setMetadata, setDownloadProgress]);

    const loadModel = useCallback(async () => {
        const path = metadata.localPath;
        if (!path) throw new Error('No local model path — download first');

        setStatus('loading');
        try {
            await db.clearLoadedModelStatuses(activeModelId);
            await llmService.loadModel(path, activeModelId);
            setStatus('loaded');
            await db.updateModelMetadata(activeModelId, { status: 'loaded' });
        } catch (err) {
            setStatus('error');
            console.error('[useModel] load error', err);
            throw err;
        }
    }, [activeModelId, metadata.localPath, setStatus]);

    const unloadModel = useCallback(async () => {
        await llmService.unloadModel();
        setStatus('downloaded');
        await db.clearLoadedModelStatuses();
        await db.updateModelMetadata(activeModelId, { status: 'downloaded' });
    }, [activeModelId, setStatus]);

    const deleteModel = useCallback(async () => {
        await llmService.unloadModel();
        await db.clearLoadedModelStatuses();
        await downloadService.deleteModel(activeModelId);
        setMetadata({ localPath: null, status: 'not_downloaded', downloadProgress: 0 });
    }, [activeModelId, setMetadata]);

    return {
        activeModelId,
        metadata,
        syncModelState,
        selectModel,
        downloadModel,
        loadModel,
        unloadModel,
        deleteModel,
    };
}