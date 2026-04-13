import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ToastAndroid } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import type { Message } from '@/types';

interface Props {
    message: Message;
}

const MessageBubble = memo(({ message }: Props) => {
    const isUser = message.role === 'user';

    const handleCopy = async () => {
        await Clipboard.setStringAsync(message.content);
        ToastAndroid.show('Copied to clipboard', ToastAndroid.SHORT);
    };

    return (
        <View style={[styles.row, isUser ? styles.rowUser : styles.rowAssistant]}>
            {!isUser && (
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>Q</Text>
                </View>
            )}
            <TouchableOpacity
                style={[
                    styles.bubble,
                    isUser ? styles.userBubble : styles.assistantBubble,
                ]}
                onLongPress={handleCopy}
                activeOpacity={0.8}
            >
                <Text style={[styles.text, isUser ? styles.userText : styles.assistantText]}>
                    {message.content}
                    {message.isStreaming && <Text style={styles.cursor}>▌</Text>}
                </Text>
                <View style={styles.footer}>
                    <Text style={styles.time}>
                        {new Date(message.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                        })}
                    </Text>
                    {!message.isStreaming && (
                        <TouchableOpacity onPress={handleCopy} style={styles.copyBtn}>
                            <Ionicons name="copy-outline" size={12} color="#64748b" />
                        </TouchableOpacity>
                    )}
                </View>
            </TouchableOpacity>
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
    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 2,
    },
    time: { fontSize: 10, color: '#64748b' },
    copyBtn: { padding: 2, marginLeft: 6 },
});