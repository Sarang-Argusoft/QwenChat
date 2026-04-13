import React, { useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useConversations } from '@/hooks/useConversations';

export default function ConversationsScreen() {
  const navigation = useNavigation<any>();
  const { conversations, createConversation, deleteConversation, loadConversations } =
    useConversations();

  useEffect(() => {
    loadConversations();
  }, []);

  const handleNewChat = async () => {
    const id = await createConversation('New Chat');
    navigation.navigate('Chat', { conversationId: id });
  };

  return (
    <View style={styles.container}>
      {/* Header Buttons */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Conversations</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('ModelSetup')}
          >
            <Ionicons name="hardware-chip-outline" size={22} color="#94a3b8" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.newChatBtn} onPress={handleNewChat}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.newChatText}>New Chat</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Conversations List */}
      {conversations.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="chatbubbles-outline" size={56} color="#334155" />
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySubtitle}>Tap "New Chat" to get started</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.convItem}
              onPress={() => navigation.navigate('Chat', { conversationId: item.id })}
              onLongPress={() =>
                Alert.alert('Delete', 'Delete this conversation?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => deleteConversation(item.id),
                  },
                ])
              }
            >
              <Ionicons name="chatbubble-outline" size={20} color="#3b82f6" />
              <View style={styles.convInfo}>
                <Text style={styles.convTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                {item.lastMessage && (
                  <Text style={styles.convLast} numberOfLines={1}>
                    {item.lastMessage}
                  </Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={18} color="#475569" />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  title: { color: '#f1f5f9', fontSize: 20, fontWeight: '700' },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 8 },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  newChatText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { color: '#475569', fontSize: 18, fontWeight: '600' },
  emptySubtitle: { color: '#334155', fontSize: 14 },
  convItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  convInfo: { flex: 1 },
  convTitle: { color: '#e2e8f0', fontSize: 15, fontWeight: '500' },
  convLast: { color: '#64748b', fontSize: 13, marginTop: 2 },
});