import { useCallback, useEffect } from 'react';
import { useChatStore } from '@/store/chatStore';
import * as db from '@/services/dbService';

export function useConversations() {
    const conversations = useChatStore((s) => s.conversations);
    const setConversations = useChatStore((s) => s.setConversations);
    const addConversation = useChatStore((s) => s.addConversation);
    const removeConversation = useChatStore((s) => s.removeConversation);

    const loadConversations = useCallback(async () => {
        const list = await db.getAllConversations();
        setConversations(list);
    }, [setConversations]);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    const createConversation = useCallback(
        async (title: string): Promise<string> => {
            const conv = await db.createConversation(title);
            addConversation(conv);
            return conv.id;
        },
        [addConversation]
    );

    const deleteConversation = useCallback(
        async (id: string) => {
            await db.deleteConversation(id);
            removeConversation(id);
        },
        [removeConversation]
    );

    const renameConversation = useCallback(async (id: string, title: string) => {
        await db.updateConversation(id, { title });
        await loadConversations();
    }, [loadConversations]);

    return { conversations, createConversation, deleteConversation, renameConversation, loadConversations };
}