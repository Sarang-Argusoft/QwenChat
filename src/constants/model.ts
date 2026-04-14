export type PromptFormat = 'chatml' | 'gemma';

export interface ModelConfig {
    id: string;
    shortName: string;
    name: string;
    downloadUrl: string;
    filename: string;
    sizeBytes: number;
    contextLength: number;
    formatLabel: string;
    promptFormat: PromptFormat;
    minRamBytes: number;
    inferenceParams: {
        n_predict: number;
        temperature: number;
        top_p: number;
        top_k: number;
        n_threads: number;
        n_ctx: number;
    };
}

export const MODEL_CONFIGS = {
    qwen3: {
        id: 'qwen3-1.8b-q4km',
        shortName: 'Qwen',
        name: 'Qwen3 1.8B (Q4_K_M)',
        downloadUrl:
            'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
        filename: 'qwen3-1.8b-q4km.gguf',
        sizeBytes: 1_100_000_000,
        contextLength: 4096,
        formatLabel: 'GGUF Q4_K_M (4-bit quantized)',
        promptFormat: 'chatml',
        minRamBytes: 3_000_000_000,
        inferenceParams: {
            n_predict: 4000,
            temperature: 0.1,
            top_p: 0.9,
            top_k: 40,
            n_threads: 4,
            n_ctx: 4096,
        },
    },
    gemma4: {
        id: 'gemma-4-e2b-it-ud-iq2m',
        shortName: 'Gemma 4',
        name: 'Gemma 4 E2B IT (Q4_K_M)',
        downloadUrl:
            'https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_K_M.gguf',
        filename: 'gemma-4-E2B-it-Q4_K_M.gguf',
        sizeBytes: 2_290_000_000,
        contextLength: 4096,
        formatLabel: 'GGUF Q4_K_M',
        promptFormat: 'gemma',
        minRamBytes: 6_000_000_000,
        inferenceParams: {
            n_predict: 4000,
            temperature: 0.2,
            top_p: 0.9,
            top_k: 40,
            n_threads: 4,
            n_ctx: 4096,
        },
    },
} as const satisfies Record<string, ModelConfig>;

export type ModelId = (typeof MODEL_CONFIGS)[keyof typeof MODEL_CONFIGS]['id'];

export const AVAILABLE_MODELS = Object.values(MODEL_CONFIGS) as Array<
    (typeof MODEL_CONFIGS)[keyof typeof MODEL_CONFIGS]
>;
export const DEFAULT_MODEL_ID: ModelId = MODEL_CONFIGS.qwen3.id;
export const MODEL_CONFIG = MODEL_CONFIGS.qwen3;

export function getModelConfig(modelId: ModelId): ModelConfig {
    return AVAILABLE_MODELS.find((model) => model.id === modelId) ?? MODEL_CONFIG;
}

export const SYSTEM_PROMPT =
    'You are a helpful, concise AI assistant running fully offline on an Android device. ' +
    'Answer clearly and accurately. If you are unsure, say so.' +
    'If you do not know something, say so honestly. Do not make up facts.';

export const MIN_RAM_BYTES = 3_000_000_000;
