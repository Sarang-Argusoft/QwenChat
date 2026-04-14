import React, { useEffect, useRef } from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import type { Message } from '@/types';
import MessageBubble from './MessageBubble';

interface Props {
    messages: Message[];
}

export default function MessageList({ messages }: Props) {
    const flatListRef = useRef<FlatList>(null);

    useEffect(() => {
        if (messages.length > 0) {
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
        }
    }, [messages]);

    return (
        <FlatList
            ref={flatListRef}
            style={styles.container}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            contentContainerStyle={styles.list}
            ListFooterComponent={<View style={{ height: 8 }} />}
            removeClippedSubviews
            maxToRenderPerBatch={20}
            windowSize={10}
        />
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    list: { paddingTop: 12, paddingBottom: 8 },
});