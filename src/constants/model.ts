// // Qwen3-1.8B-Instruct in Q4_K_M quantization (~1.1 GB)
// // This is a community GGUF conversion on HuggingFace
export const MODEL_CONFIG = {
    id: 'qwen3-1.8b-q4km',
    name: 'Qwen3 1.8B (Q4_K_M)',
    // Replace with exact HuggingFace URL once Qwen 3.5 GGUFs are published.
    // The pattern below follows the standard llama.cpp community repo format.
    downloadUrl:
        'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf',
    filename: 'qwen3-1.8b-q4km.gguf',
    sizeBytes: 1_100_000_000, // ~1.1 GB
    contextLength: 4096,
    // llama.rn inference params
    inferenceParams: {
        n_predict: 4000,      // max tokens per response
        temperature: 0.1,
        top_p: 0.9,
        top_k: 40,
        n_threads: 4,        // good for mid-range octa-core
        n_ctx: 4096,
    },
} as const;

// export const SYSTEM_PROMPT =
//     'You are a helpful, concise AI assistant running fully offline on an Android device. ' +
//     'Answer clearly and accurately. If you are unsure, say so.';

// // Min free RAM we want before loading the model (in bytes)
// export const MIN_RAM_BYTES = 2_000_000_000; // 2 GB free


// export const MODEL_CONFIG = {
//     id: 'qwen2.5-0.5b-q4km',
//     name: 'Qwen2.5 0.5B (Q4_K_M)',
//     downloadUrl:
//         'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
//     filename: 'qwen2.5-0.5b-q4km.gguf',
//     sizeBytes: 400_000_000, // ~400 MB
//     contextLength: 4096,
//     inferenceParams: {
//         n_predict: 512,
//         temperature: 0.7,
//         top_p: 0.9,
//         top_k: 40,
//         n_threads: 4,
//         n_ctx: 4096,
//     },
// } as const;

export const SYSTEM_PROMPT =
    'You are a helpful, concise AI assistant running fully offline on an Android device. ' +
    'Answer clearly and accurately. If you are unsure, say so.' +
    'If you do not know something, say so honestly. Do not make up facts.';

// Min free RAM we want before loading the model (in bytes)
export const MIN_RAM_BYTES = 1_000_000_000; // 1 GB free    