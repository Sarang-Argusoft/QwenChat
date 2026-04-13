
import { initLlama, LlamaContext } from 'llama.rn';
import { MODEL_CONFIG, SYSTEM_PROMPT } from '@/constants/model';
import { useModelStore } from '@/store/modelStore';


let _context: LlamaContext | null = null;

export async function loadModel(modelPath: string): Promise<void> {
    if (_context) return;

    const { getInfoAsync } = await import('expo-file-system/legacy');
    const info = await getInfoAsync(modelPath);
    if (!info.exists) {
        throw new Error('Model file not found at path: ' + modelPath);
    }

    try {
        _context = await initLlama({
            model: modelPath,
            use_mlock: false,
            use_mmap: true,
            n_ctx: 4096,
            n_threads: 6,
            n_batch: 512,
            n_gpu_layers: 0,
        });
        console.log('[llmService] Model loaded successfully');
    } catch (err) {
        _context = null;
        throw new Error(
            `Failed to load model: ${err instanceof Error ? err.message : String(err)}`
        );
    }
}

export async function unloadModel(): Promise<void> {
    if (_context) {
        try {
            await _context.release();
        } catch (e) {
            console.warn('[llmService] Error releasing context:', e);
        }
        _context = null;
        useModelStore.getState().setLlamaContext(null);
    }
}

export function isModelLoaded(): boolean {
    return _context !== null;
}

/**
 * Truncates history to fit within safe token budget.
 * Rough estimate: 1 token ≈ 4 characters.
 */
function truncateHistory(
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    userMessage: string,
    maxTokens = 1800 // stay well under n_ctx of 512
): Array<{ role: 'user' | 'assistant'; content: string }> {
    const userTokenEstimate = Math.ceil(userMessage.length / 4);
    const systemTokenEstimate = Math.ceil(SYSTEM_PROMPT.length / 4);
    // Reserve tokens: system + user + 50 buffer for prompt template overhead
    let budget = maxTokens - userTokenEstimate - systemTokenEstimate - 50;

    const result: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    // Walk history from newest to oldest, add until budget runs out
    for (let i = history.length - 1; i >= 0; i--) {
        const tokenEstimate = Math.ceil(history[i].content.length / 4);
        if (budget - tokenEstimate < 0) break;
        budget -= tokenEstimate;
        result.unshift(history[i]);
    }

    return result;
}

function buildPrompt(
    history: Array<{ role: 'user' | 'assistant'; content: string }>,
    userMessage: string
): string {
    let prompt = `<|im_start|>system\n${SYSTEM_PROMPT}<|im_end|>\n`;

    for (const msg of history) {
        prompt += `<|im_start|>${msg.role}\n${msg.content}<|im_end|>\n`;
    }

    prompt += `<|im_start|>user\n${userMessage}<|im_end|>\n<|im_start|>assistant\n`;

    // Log prompt token estimate for debugging
    const estimate = Math.ceil(prompt.length / 4);
    console.log(`[llmService] Prompt token estimate: ~${estimate}`);

    return prompt;
}

export interface GenerateOptions {
    conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
    userMessage: string;
    onToken: (token: string, fullText: string) => void;
    onComplete: (fullText: string) => void;
    onError: (error: Error) => void;
    signal?: AbortSignal;
}

export async function generateResponse(options: GenerateOptions): Promise<void> {
    if (!_context) {
        options.onError(new Error('Model not loaded. Please load the model first.'));
        return;
    }

    // Truncate history to fit in context window
    const safeHistory = truncateHistory(
        options.conversationHistory,
        options.userMessage
    );

    const prompt = buildPrompt(safeHistory, options.userMessage);
    let fullText = '';
    let aborted = false;

    options.signal?.addEventListener('abort', () => {
        aborted = true;
        try {
            _context?.stopCompletion();
        } catch (e) {
            console.warn('[llmService] stopCompletion error:', e);
        }
    });

    try {
        await _context.completion(
            {
                prompt,
                n_predict: 256,
                temperature: 0.7,
                top_p: 0.9,
                top_k: 40,
                stop: ['<|im_end|>', '<|im_start|>', '\n<|im_start|>'],
                // emit_partial_completion: true,
            },
            (data: { token: string }) => {
                if (aborted) return;
                // Skip any stray stop tokens that leak through
                const token = data.token
                    .replace('<|im_end|>', '')
                    .replace('<|im_start|>', '');
                if (!token) return;
                fullText += token;
                options.onToken(token, fullText);
            }
        );

        if (!aborted) {
            options.onComplete(fullText.trim());
        }
    } catch (err) {
        if (!aborted) {
            console.error('[llmService] completion error:', err);

            // Context may be corrupted after an error — reset it
            console.warn('[llmService] Resetting context after error...');
            try {
                await _context?.release();
            } catch (_) { }
            _context = null;
            useModelStore.getState().setLlamaContext(null);
            useModelStore.getState().setStatus('downloaded');

            options.onError(
                new Error(
                    'Generation failed. The model context was reset.\nPlease tap "Load Model" again to continue.'
                )
            );
        }
    }
}