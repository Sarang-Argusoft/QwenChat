import { create } from 'zustand';
import type { Message, Conversation } from '@/types';

interface ChatState {
    activeConversationId: string | null;
    conversations: Conversation[];
    messages: Message[];
    isGenerating: boolean;
    streamingContent: string;
    memoryEnabled: boolean;  // partial token buffer during streaming

    // Actions
    setActiveConversation: (id: string) => void;
    setConversations: (list: Conversation[]) => void;
    addConversation: (conv: Conversation) => void;
    removeConversation: (id: string) => void;
    setMessages: (messages: Message[]) => void;
    appendMessage: (message: Message) => void;
    updateLastAssistantMessage: (content: string) => void;
    setIsGenerating: (val: boolean) => void;
    setStreamingContent: (val: string) => void;
    toggleMemory: () => void;      // ← ADD

}

export const useChatStore = create<ChatState>()((set) => ({
    activeConversationId: null,
    conversations: [],
    messages: [],
    isGenerating: false,
    streamingContent: '',
    memoryEnabled: true,           // ← ADD


    setActiveConversation: (id) => set({ activeConversationId: id }),
    setConversations: (list) => set({ conversations: list }),
    addConversation: (conv) =>
        set((s) => ({ conversations: [conv, ...s.conversations] })),
    removeConversation: (id) =>
        set((s) => ({ conversations: s.conversations.filter((c) => c.id !== id) })),

    setMessages: (messages) => set({ messages }),
    appendMessage: (message) =>
        set((s) => ({ messages: [...s.messages, message] })),

    updateLastAssistantMessage: (content) =>
        set((s) => {
            const msgs = [...s.messages];
            // Find last assistant message (the streaming placeholder)
            for (let i = msgs.length - 1; i >= 0; i--) {
                if (msgs[i].role === 'assistant') {
                    msgs[i] = { ...msgs[i], content, isStreaming: true };
                    break;
                }
            }
            return { messages: msgs };
        }),

    setIsGenerating: (val) => set({ isGenerating: val }),
    setStreamingContent: (val) => set({ streamingContent: val }),
    toggleMemory: () => set((s) => ({ memoryEnabled: !s.memoryEnabled })), // ← ADD

}));