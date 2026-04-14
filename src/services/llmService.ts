import { initLlama, LlamaContext, loadLlamaModelInfo } from 'llama.rn';
import DeviceInfo from 'react-native-device-info';
import { getModelConfig, SYSTEM_PROMPT, type ModelId } from '@/constants/model';
import { useModelStore } from '@/store/modelStore';


let _context: LlamaContext | null = null;
let _loadedModelId: ModelId | null = null;

function formatBytes(bytes: number): string {
    if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
    if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(0)} MB`;
    return `${bytes} B`;
}

function getModelInfoSummary(info: unknown): string {
    if (!info || typeof info !== 'object') return '';

    const modelInfo = info as {
        desc?: string;
        size?: number;
        metadata?: Record<string, unknown>;
    };

    const architecture = typeof modelInfo.metadata?.['general.architecture'] === 'string'
        ? modelInfo.metadata['general.architecture']
        : null;
    const description = typeof modelInfo.desc === 'string' ? modelInfo.desc : null;
    const parts = [architecture ? `architecture=${architecture}` : null, description ? `desc=${description}` : null]
        .filter(Boolean);

    return parts.length > 0 ? ` (${parts.join(', ')})` : '';
}

export async function loadModel(modelPath: string, modelId: ModelId): Promise<void> {
    if (_context && _loadedModelId === modelId) return;
    if (_context && _loadedModelId !== modelId) {
        await unloadModel();
    }

    const modelConfig = getModelConfig(modelId);

    const { getInfoAsync } = await import('expo-file-system/legacy');
    const info = await getInfoAsync(modelPath);
    if (!info.exists) {
        throw new Error('Model file not found at path: ' + modelPath);
    }

    const totalRam = await DeviceInfo.getTotalMemory().catch(() => null);
    if (totalRam !== null && totalRam < modelConfig.minRamBytes) {
        throw new Error(
            `${modelConfig.shortName} needs about ${formatBytes(modelConfig.minRamBytes)} RAM, ` +
            `but this device reports ${formatBytes(totalRam)}. ` +
            `Try the Qwen model or a smaller Gemma quantization.`
        );
    }

    let modelInfoSummary = '';
    try {
        const modelInfo = await loadLlamaModelInfo(modelPath);
        modelInfoSummary = getModelInfoSummary(modelInfo);
    } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        throw new Error(
            `Could not read ${modelConfig.shortName} model metadata before loading: ${reason}`
        );
    }

    try {
        _context = await initLlama({
            model: modelPath,
            use_mlock: false,
            use_mmap: true,
            n_ctx: modelConfig.inferenceParams.n_ctx,
            n_threads: modelConfig.inferenceParams.n_threads,
            n_batch: 512,
            n_gpu_layers: 0,
        });
        _loadedModelId = modelId;
        console.log('[llmService] Model loaded successfully');
    } catch (err) {
        _context = null;
        _loadedModelId = null;
        const baseMessage = err instanceof Error ? err.message : String(err);
        const totalRamText = totalRam !== null ? formatBytes(totalRam) : 'unknown RAM';
        throw new Error(
            `Failed to load ${modelConfig.shortName}${modelInfoSummary}: ${baseMessage}. ` +
            `Model size is ${formatBytes(modelConfig.sizeBytes)} and device RAM is ${totalRamText}.`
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
        _loadedModelId = null;
        useModelStore.getState().setLlamaContext(null);
    }
}

export function isModelLoaded(): boolean {
    return _context !== null;
}

export function getLoadedModelId(): ModelId | null {
    return _loadedModelId;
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
    const { activeModelId } = useModelStore.getState();
    const modelConfig = getModelConfig(activeModelId);

    if (modelConfig.promptFormat === 'gemma') {
        let prompt = `<start_of_turn>system\n${SYSTEM_PROMPT}<end_of_turn>\n`;

        for (const msg of history) {
            prompt += `<start_of_turn>${msg.role}\n${msg.content}<end_of_turn>\n`;
        }

        prompt += `<start_of_turn>user\n${userMessage}<end_of_turn>\n<start_of_turn>model\n`;
        const estimate = Math.ceil(prompt.length / 4);
        console.log(`[llmService] Prompt token estimate: ~${estimate}`);
        return prompt;
    }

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

    const { activeModelId } = useModelStore.getState();
    const modelConfig = getModelConfig(activeModelId);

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
                n_predict: Math.min(modelConfig.inferenceParams.n_predict, 256),
                temperature: modelConfig.inferenceParams.temperature,
                top_p: modelConfig.inferenceParams.top_p,
                top_k: modelConfig.inferenceParams.top_k,
                stop: modelConfig.promptFormat === 'gemma'
                    ? ['<end_of_turn>', '<start_of_turn>']
                    : ['<|im_end|>', '<|im_start|>', '\n<|im_start|>'],
                // emit_partial_completion: true,
            },
            (data: { token: string }) => {
                if (aborted) return;
                // Skip any stray stop tokens that leak through
                const token = data.token
                    .replace('<|im_end|>', '')
                    .replace('<|im_start|>', '')
                    .replace('<end_of_turn>', '')
                    .replace('<start_of_turn>', '');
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
            _loadedModelId = null;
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