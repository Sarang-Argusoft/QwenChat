import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { Message } from '@/types';

interface Props {
    message: Message;
}

const MessageBubble = memo(({ message }: Props) => {
    const isUser = message.role === 'user';

    return (
        <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
            {!isUser && (
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>Q</Text>
                </View>
            )}
            <View
                style={[
                    styles.bubble,
                    isUser ? styles.userBubble : styles.assistantBubble,
                ]}
            >
                <Text style={[styles.text, isUser ? styles.userText : styles.assistantText]}>
                    {message.content}
                    {message.isStreaming && <Text style={styles.cursor}>▌</Text>}
                </Text>
                <Text style={styles.time}>
                    {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                </Text>
            </View>
        </View>
    );
});

MessageBubble.displayName = 'MessageBubble';
export default MessageBubble;

const styles = StyleSheet.create({
    row: { flexDirection: 'row', marginVertical: 4, paddingHorizontal: 12 },
    rowUser: { justifyContent: 'flex-end' },
    rowAssistant: { justifyContent: 'flex-start', alignItems: 'flex-end' },
    avatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#3b82f6',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
        marginBottom: 4,
    },
    avatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    bubble: {
        maxWidth: '75%',
        borderRadius: 16,
        paddingHorizontal: 14,
        paddingVertical: 8,
        paddingBottom: 4,
    },
    userBubble: {
        backgroundColor: '#3b82f6',
        borderBottomRightRadius: 4,
    },
    assistantBubble: {
        backgroundColor: '#1e293b',
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: '#334155',
    },
    text: { fontSize: 15, lineHeight: 22 },
    userText: { color: '#fff' },
    assistantText: { color: '#e2e8f0' },
    cursor: { color: '#60a5fa' },
    time: { fontSize: 10, color: '#64748b', textAlign: 'right', marginTop: 2 },
});