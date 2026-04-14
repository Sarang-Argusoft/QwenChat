import React, { useState, useCallback } from 'react';
import {
    View, TextInput, TouchableOpacity,
    StyleSheet, ActivityIndicator, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useModelStore } from '@/store/modelStore';
import { getModelConfig } from '@/constants/model';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
    onSend: (text: string) => void;
    onStop: () => void;
    isGenerating: boolean;
    disabled?: boolean;
}

export default function ChatInput({ onSend, onStop, isGenerating, disabled }: Props) {
    const [text, setText] = useState('');
    const activeModelId = useModelStore((s) => s.activeModelId);
    const modelName = getModelConfig(activeModelId).shortName;
    const insets = useSafeAreaInsets();

    const handleSend = useCallback(() => {
        if (!text.trim()) return;
        onSend(text);
        setText('');
    }, [text, onSend]);

    return (
        <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                placeholder={`Message ${modelName}...`}
                placeholderTextColor="#64748b"
                multiline
                maxLength={2000}
                editable={!disabled}
                onSubmitEditing={Platform.OS === 'android' ? undefined : handleSend}
            />
            {isGenerating ? (
                <TouchableOpacity style={styles.stopBtn} onPress={onStop}>
                    <Ionicons name="stop" size={22} color="#ef4444" />
                </TouchableOpacity>
            ) : (
                <TouchableOpacity
                    style={[styles.sendBtn, (!text.trim() || disabled) && styles.sendBtnDisabled]}
                    onPress={handleSend}
                    disabled={!text.trim() || disabled}
                >
                    <Ionicons name="send" size={20} color="#fff" />
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingHorizontal: 12,
        paddingTop: 10,
        backgroundColor: '#0f172a',
        borderTopWidth: 1,
        borderTopColor: '#1e293b',
        gap: 10,
    },
    input: {
        flex: 1,
        minHeight: 44,
        maxHeight: 120,
        backgroundColor: '#1e293b',
        borderRadius: 22,
        paddingHorizontal: 16,
        paddingVertical: 10,
        color: '#f1f5f9',
        fontSize: 15,
        borderWidth: 1,
        borderColor: '#334155',
    },
    sendBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#3b82f6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    sendBtnDisabled: { backgroundColor: '#334155' },
    stopBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#1e293b',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ef4444',
    },
});