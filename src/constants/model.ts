export interface ModelConfig {
    id: string;
    name: string;
    downloadUrl: string;
    filename: string;
    sizeBytes: number;
    contextLength: number;
    inferenceParams: {
        n_predict: number;
        temperature: number;
        top_p: number;
        top_k: number;
        n_threads: number;
        n_ctx: number;
    };
}

// Qwen2.5 1.5B — Q4_K_M (~1.1 GB)
export const QWEN_MODEL: ModelConfig = {
    id: 'qwen3-1.8b-q4km',
    name: 'Qwen2.5 1.5B (Q4_K_M)',
    downloadUrl:
        'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    filename: 'qwen3-1.8b-q4km.gguf',
    sizeBytes: 1_100_000_000, // ~1.1 GB
    contextLength: 4096,
    inferenceParams: {
        n_predict: 4000,
        temperature: 0.1,
        top_p: 0.9,
        top_k: 40,
        n_threads: 4,
        n_ctx: 4096,
    },
};

// Gemma 4 2B — IQ2_M (~2.29 GB)
export const GEMMA_MODEL: ModelConfig = {
    id: 'gemma4-e2b-iq2m',
    name: 'Gemma 4 2B (IQ2_M)',
    downloadUrl:
        'https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-UD-IQ2_M.gguf',
    filename: 'gemma-4-E2B-it-UD-IQ2_M.gguf',
    sizeBytes: 2_290_000_000, // ~2.29 GB
    contextLength: 4096,
    inferenceParams: {
        n_predict: 4000,
        temperature: 0.1,
        top_p: 0.9,
        top_k: 40,
        n_threads: 4,
        n_ctx: 4096,
    },
};

export const MODELS: ModelConfig[] = [QWEN_MODEL, GEMMA_MODEL];

// Keep backward-compat reference (used in a few legacy spots)
export const MODEL_CONFIG = QWEN_MODEL;

export const SYSTEM_PROMPT =
    'You are a helpful, concise AI assistant running fully offline on an Android device. ' +
    'Answer clearly and accurately. If you are unsure, say so.' +
    'If you do not know something, say so honestly. Do not make up facts.';

// Min free RAM we want before loading the model (in bytes)
export const MIN_RAM_BYTES = 1_000_000_000; // 1 GB free