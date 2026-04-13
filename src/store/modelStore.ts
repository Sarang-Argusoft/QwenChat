import { create } from 'zustand';
import type { ModelMetadata, ModelStatus } from '@/types';
import { QWEN_MODEL, GEMMA_MODEL, ModelConfig } from '@/constants/model';

function defaultMetadata(config: ModelConfig): ModelMetadata {
    return {
        id: config.id,
        name: config.name,
        filename: config.filename,
        localPath: null,
        sizeBytes: config.sizeBytes,
        status: 'not_downloaded',
        downloadProgress: 0,
        contextLength: config.contextLength,
    };
}

interface ModelState {
    // Which model is currently selected
    selectedModelId: string;

    // Per-model metadata keyed by model id
    metadataMap: Record<string, ModelMetadata>;

    // The llama.rn context object — typed as `any` because llama.rn
    // doesn't export its context type; we wrap it in llmService anyway.
    llamaContext: any | null;

    // Derived: metadata of the currently selected model
    readonly metadata: ModelMetadata;

    // Actions
    setSelectedModel: (modelId: string) => void;
    setMetadata: (modelId: string, updates: Partial<ModelMetadata>) => void;
    setMetadataForSelected: (updates: Partial<ModelMetadata>) => void;
    setLlamaContext: (ctx: any | null) => void;
    setStatus: (status: ModelStatus) => void;
    setDownloadProgress: (progress: number) => void;
}

export const useModelStore = create<ModelState>((set, get) => ({
    selectedModelId: QWEN_MODEL.id,

    metadataMap: {
        [QWEN_MODEL.id]: defaultMetadata(QWEN_MODEL),
        [GEMMA_MODEL.id]: defaultMetadata(GEMMA_MODEL),
    },

    llamaContext: null,

    get metadata() {
        const { selectedModelId, metadataMap } = get();
        return metadataMap[selectedModelId];
    },

    setSelectedModel: (modelId) => set({ selectedModelId: modelId }),

    setMetadata: (modelId, updates) =>
        set((state) => ({
            metadataMap: {
                ...state.metadataMap,
                [modelId]: { ...state.metadataMap[modelId], ...updates },
            },
        })),

    setMetadataForSelected: (updates) =>
        set((state) => ({
            metadataMap: {
                ...state.metadataMap,
                [state.selectedModelId]: {
                    ...state.metadataMap[state.selectedModelId],
                    ...updates,
                },
            },
        })),

    setLlamaContext: (ctx) => set({ llamaContext: ctx }),

    setStatus: (status) =>
        set((state) => ({
            metadataMap: {
                ...state.metadataMap,
                [state.selectedModelId]: {
                    ...state.metadataMap[state.selectedModelId],
                    status,
                },
            },
        })),

    setDownloadProgress: (progress) =>
        set((state) => ({
            metadataMap: {
                ...state.metadataMap,
                [state.selectedModelId]: {
                    ...state.metadataMap[state.selectedModelId],
                    downloadProgress: progress,
                },
            },
        })),
}));