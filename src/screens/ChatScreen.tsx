import React, { useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { ChatScreenProps } from '@/navigation/types';
import { useChat } from '@/hooks/useChat';
import { useModelStore } from '@/store/modelStore';
import { useConversations } from '@/hooks/useConversations';
import MessageList from '@/components/chat/MessageList';
import ChatInput from '@/components/chat/ChatInput';
import { Ionicons } from '@expo/vector-icons';
import { useChatStore } from '@/store/chatStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ChatScreen({ route, navigation }: ChatScreenProps) {
    const { conversationId } = route.params;
    const { messages, isGenerating, loadMessages, sendMessage, stopGeneration } =
        useChat(conversationId);
    const modelStatus = useModelStore((s) => s.metadata.status);
    const { conversations } = useConversations();


    useEffect(() => {
        const conv = conversations.find((c) => c.id === conversationId);
        if (conv) {
            navigation.setOptions({ title: conv.title ?? 'Chat' });
        }
    }, [conversations, conversationId, navigation]);

    useEffect(() => {
        if (conversationId) loadMessages();
    }, [conversationId, loadMessages]);

    const isModelReady = modelStatus === 'loaded';
    const memoryEnabled = useChatStore((s) => s.memoryEnabled);
    const toggleMemory = useChatStore((s) => s.toggleMemory);
    const insets = useSafeAreaInsets();

    useEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <TouchableOpacity
                    onPress={toggleMemory}
                    style={{ marginRight: 12, flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                    <Ionicons
                        name={memoryEnabled ? 'bookmark' : 'bookmark-outline'}
                        size={20}
                        color={memoryEnabled ? '#3b82f6' : '#64748b'}
                    />
                    <Text style={{ color: memoryEnabled ? '#3b82f6' : '#64748b', fontSize: 12, fontWeight: '600' }}>
                        {memoryEnabled ? 'Memory' : 'No Memory'}
                    </Text>
                </TouchableOpacity>
            ),
        });
    }, [memoryEnabled, toggleMemory, navigation]);

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        >
            {/* Model not loaded warning */}
            {!isModelReady && (
                <TouchableOpacity
                    style={styles.warningBanner}
                    onPress={() => navigation.navigate('ModelSetup')}
                >
                    <Ionicons name="warning-outline" size={16} color="#f59e0b" />
                    <Text style={styles.warningText}>
                        Model not loaded — tap to set up
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color="#f59e0b" />
                </TouchableOpacity>
            )}

            {/* Messages */}
            {messages.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="chatbubbles-outline" size={56} color="#334155" />
                    <Text style={styles.emptyTitle}>Start a conversation</Text>
                    <Text style={styles.emptySubtitle}>
                        {isModelReady
                            ? 'Type a message below to begin.'
                            : 'Load the model first, then start chatting.'}
                    </Text>
                </View>
            ) : (
                <MessageList messages={messages} />
            )}

            {/* Input */}
            <ChatInput
                onSend={sendMessage}
                onStop={stopGeneration}
                isGenerating={isGenerating}
                disabled={!isModelReady || !conversationId}
            />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0f172a',
    },
    warningBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#1c1400',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#713f12',
    },
    warningText: { flex: 1, color: '#f59e0b', fontSize: 13, fontWeight: '500' },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 32,
    },
    emptyTitle: { color: '#475569', fontSize: 18, fontWeight: '600' },
    emptySubtitle: { color: '#334155', fontSize: 14, textAlign: 'center', lineHeight: 21 },
});