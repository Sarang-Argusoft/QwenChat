import { create } from 'zustand';
import type { ModelMetadata, ModelStatus } from '@/types';
import { DEFAULT_MODEL_ID, getModelConfig, type ModelId } from '@/constants/model';

const defaultModelConfig = getModelConfig(DEFAULT_MODEL_ID);

interface ModelState {
    activeModelId: ModelId;
    metadata: ModelMetadata;
    // The llama.rn context object — typed as `any` because llama.rn
    // doesn't export its context type; we wrap it in llmService anyway.
    llamaContext: any | null;

    // Actions
    setActiveModelId: (modelId: ModelId) => void;
    setMetadata: (updates: Partial<ModelMetadata>) => void;
    replaceMetadata: (metadata: ModelMetadata) => void;
    setLlamaContext: (ctx: any | null) => void;
    setStatus: (status: ModelStatus) => void;
    setDownloadProgress: (progress: number) => void;
}

export const useModelStore = create<ModelState>((set) => ({
    activeModelId: DEFAULT_MODEL_ID,
    metadata: {
        id: defaultModelConfig.id,
        name: defaultModelConfig.name,
        filename: defaultModelConfig.filename,
        localPath: null,
        sizeBytes: defaultModelConfig.sizeBytes,
        status: 'not_downloaded',
        downloadProgress: 0,
        contextLength: defaultModelConfig.contextLength,
    },
    llamaContext: null,

    setActiveModelId: (activeModelId) => set({ activeModelId }),

    setMetadata: (updates) =>
        set((state) => ({ metadata: { ...state.metadata, ...updates } })),

    replaceMetadata: (metadata) => set({ metadata }),

    setLlamaContext: (ctx) => set({ llamaContext: ctx }),

    setStatus: (status) =>
        set((state) => ({ metadata: { ...state.metadata, status } })),

    setDownloadProgress: (progress) =>
        set((state) => ({
            metadata: { ...state.metadata, downloadProgress: progress },
        })),
}));