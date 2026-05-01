import { NativeModules } from 'react-native';
import { useCallback, useRef } from 'react';
import { useChatStore } from '@/store/chatStore';
import * as db from '@/services/dbService';
import type { Message } from '@/types';

type GemmaNativeModule = {
    ask: (prompt: string) => Promise<string>;
};

const gemmaModule = NativeModules.GemmaModule as GemmaNativeModule | undefined;

function makeId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function useChat(conversationId: string) {
    const {
        messages,
        setMessages,
        appendMessage,
        updateLastAssistantMessage,
        isGenerating,
        setIsGenerating,
        memoryEnabled,

    } = useChatStore();

    const abortControllerRef = useRef<AbortController | null>(null);

    const loadMessages = useCallback(async () => {
        if (!conversationId) return;
        const msgs = await db.getMessages(conversationId);
        setMessages(msgs);
    }, [conversationId, setMessages]);

    const sendMessage = useCallback(
        async (text: string) => {
            if (!conversationId || !text.trim() || isGenerating) return;

            const userMsg: Message = {
                id: makeId(),
                conversationId,
                role: 'user',
                content: text.trim(),
                createdAt: Date.now(),
            };

            // 1. Save user message to DB + show in UI immediately
            await db.saveMessage(userMsg);
            appendMessage(userMsg);

            // 2. Add a streaming placeholder for the assistant
            const assistantPlaceholder: Message = {
                id: makeId(),
                conversationId,
                role: 'assistant',
                content: '',
                createdAt: Date.now(),
                isStreaming: true,
            };
            appendMessage(assistantPlaceholder);
            setIsGenerating(true);

            // 3. Build context (last 20 messages, excluding the new user msg)
            // const history = await db.getRecentMessagesForContext(conversationId, 20);
            const history = memoryEnabled
                ? await db.getRecentMessagesForContext(conversationId, 20)
                : [];

            // 4. Run inference
            abortControllerRef.current = new AbortController();

            // llmService.generateResponse({
            //     conversationHistory: history,
            //     userMessage: text.trim(),
            //     signal: abortControllerRef.current.signal,

            //     onToken: (_token, fullText) => {
            //         // Update the streaming placeholder token-by-token
            //         updateLastAssistantMessage(fullText);
            //     },

            //     onComplete: async (fullText) => {
            //         setIsGenerating(false);
            //         const finalMsg: Message = {
            //             ...assistantPlaceholder,
            //             content: fullText,
            //             isStreaming: false,
            //         };
            //         // Replace placeholder with finalized message in store
            //         updateLastAssistantMessage(fullText);
            //         // Persist to DB
            //         // await db.saveMessage({ ...finalMsg, isStreaming: undefined });
            //         const { isStreaming: _isStreaming, ...msgToSave } = finalMsg;
            //         await db.saveMessage(msgToSave);

            //         // Auto-title the conversation on first exchange
            //         const allMsgs = await db.getMessages(conversationId, 2);
            //         if (allMsgs.length <= 2) {
            //             const title = text.slice(0, 40) + (text.length > 40 ? '…' : '');
            //             await db.updateConversation(conversationId, { title });
            //         }
            //     },

            //     onError: (err) => {
            //         setIsGenerating(false);
            //         updateLastAssistantMessage(`⚠️ Error: ${err.message}`);
            //         console.error('[useChat] generation error', err);
            //     },
            // });

            try {
                if (!gemmaModule) {
                    throw new Error('GemmaModule is not available. Rebuild the Android app and verify the native module is registered.');
                }

                abortControllerRef.current = new AbortController();

                // 👉 Build prompt with history
                const prompt = [
                    ...history.map((m) => `${m.role}: ${m.content}`),
                    `user: ${text.trim()}`,
                    `assistant:`
                ].join('\n');

                // 🔥 Call Gemma
                const fullText = await gemmaModule.ask(prompt);

                // ⚡ Simulate streaming (typewriter effect)
                let currentText = '';
                for (let i = 0; i < fullText.length; i++) {
                    currentText += fullText[i];
                    updateLastAssistantMessage(currentText);

                    await new Promise((r) => setTimeout(r, 10)); // speed control
                }

                setIsGenerating(false);

                const finalMsg: Message = {
                    ...assistantPlaceholder,
                    content: fullText,
                    isStreaming: false,
                };

                // Save to DB
                const { isStreaming: _isStreaming, ...msgToSave } = finalMsg;
                await db.saveMessage(msgToSave);

                // Auto-title logic
                const allMsgs = await db.getMessages(conversationId, 2);
                if (allMsgs.length <= 2) {
                    const title = text.slice(0, 40) + (text.length > 40 ? '…' : '');
                    await db.updateConversation(conversationId, { title });
                }

            } catch (err: any) {
                setIsGenerating(false);
                updateLastAssistantMessage(`⚠️ Error: ${err.message}`);
                console.error('[Gemma] error', err);
            }
        },
        [
            conversationId,
            isGenerating,
            appendMessage,
            updateLastAssistantMessage,
            setIsGenerating,
            memoryEnabled,
        ]
    );

    const stopGeneration = useCallback(() => {
        abortControllerRef.current?.abort();
        setIsGenerating(false);
    }, [setIsGenerating]);

    return { messages, isGenerating, loadMessages, sendMessage, stopGeneration };
}
