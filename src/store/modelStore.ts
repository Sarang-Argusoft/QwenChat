import { create } from 'zustand';
import type { ModelMetadata, ModelStatus } from '@/types';
import { MODEL_CONFIG } from '@/constants/model';

interface ModelState {
    metadata: ModelMetadata;
    // The llama.rn context object — typed as `any` because llama.rn
    // doesn't export its context type; we wrap it in llmService anyway.
    llamaContext: any | null;

    // Actions
    setMetadata: (updates: Partial<ModelMetadata>) => void;
    setLlamaContext: (ctx: any | null) => void;
    setStatus: (status: ModelStatus) => void;
    setDownloadProgress: (progress: number) => void;
}

export const useModelStore = create<ModelState>((set) => ({
    metadata: {
        id: MODEL_CONFIG.id,
        name: MODEL_CONFIG.name,
        filename: MODEL_CONFIG.filename,
        localPath: null,
        sizeBytes: MODEL_CONFIG.sizeBytes,
        status: 'not_downloaded',
        downloadProgress: 0,
        contextLength: MODEL_CONFIG.contextLength,
    },
    llamaContext: null,

    setMetadata: (updates) =>
        set((state) => ({ metadata: { ...state.metadata, ...updates } })),

    setLlamaContext: (ctx) => set({ llamaContext: ctx }),

    setStatus: (status) =>
        set((state) => ({ metadata: { ...state.metadata, status } })),

    setDownloadProgress: (progress) =>
        set((state) => ({
            metadata: { ...state.metadata, downloadProgress: progress },
        })),
}));