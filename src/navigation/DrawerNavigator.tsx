import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { DrawerContentScrollView, DrawerContentComponentProps } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import ChatScreen from '../screens/ChatScreen';
import ModelSetupScreen from '../screens/ModelSetupScreen';
import { DrawerParamList } from './types';
import { useConversations } from '../hooks/useConversations';
import { useModelStore } from '../store/modelStore';

const Drawer = createDrawerNavigator<DrawerParamList>();

function CustomDrawerContent(props: DrawerContentComponentProps) {
    const { conversations, createConversation, deleteConversation } = useConversations();
    const modelStatus = useModelStore((s) => s.metadata.status);

    const handleNewChat = async () => {
        const id = await createConversation('New Chat');
        props.navigation.navigate('Chat', { conversationId: id });
    };

    return (
        <DrawerContentScrollView {...props} style={styles.drawer}>
            {/* Header */}
            <View style={styles.drawerHeader}>
                <Text style={styles.appTitle}>QwenChat</Text>
                <View style={[styles.statusDot, { backgroundColor: modelStatus === 'loaded' ? '#22c55e' : '#f59e0b' }]} />
            </View>

            {/* New Chat Button */}
            <TouchableOpacity style={styles.newChatBtn} onPress={handleNewChat}>
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.newChatText}>New Chat</Text>
            </TouchableOpacity>

            {/* Conversation List */}
            <FlatList
                data={conversations}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        style={styles.convItem}
                        onPress={() => props.navigation.navigate('Chat', { conversationId: item.id })}
                        onLongPress={() => deleteConversation(item.id)}
                    >
                        <Ionicons name="chatbubble-outline" size={16} color="#94a3b8" />
                        <View style={styles.convTextWrap}>
                            <Text style={styles.convTitle} numberOfLines={1}>{item.title}</Text>
                            {item.lastMessage && (
                                <Text style={styles.convLast} numberOfLines={1}>{item.lastMessage}</Text>
                            )}
                        </View>
                    </TouchableOpacity>
                )}
            />

            {/* Model Setup Link */}
            <TouchableOpacity
                style={styles.modelSetupBtn}
                onPress={() => props.navigation.navigate('ModelSetup')}
            >
                <Ionicons name="hardware-chip-outline" size={18} color="#94a3b8" />
                <Text style={styles.modelSetupText}>Model Setup</Text>
            </TouchableOpacity>
        </DrawerContentScrollView>
    );
}

export default function DrawerNavigator() {
    return (
        <Drawer.Navigator
            drawerContent={(props) => <CustomDrawerContent {...props} />}
            screenOptions={{
                headerStyle: { backgroundColor: '#0f172a' },
                headerTintColor: '#f1f5f9',
                headerTitleStyle: { fontWeight: '600' },
                drawerStyle: { backgroundColor: '#1e293b', width: 280 },
            }}
        >
            <Drawer.Screen
                name="Chat"
                component={ChatScreen}
                initialParams={{ conversationId: '' }}
                options={{ title: 'Chat' }}
            />
            <Drawer.Screen
                name="ModelSetup"
                component={ModelSetupScreen}
                options={{ title: 'Model Setup' }}
            />
        </Drawer.Navigator>
    );
}

const styles = StyleSheet.create({
    drawer: { backgroundColor: '#1e293b' },
    drawerHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#334155',
    },
    appTitle: { color: '#f1f5f9', fontSize: 20, fontWeight: '700' },
    statusDot: { width: 10, height: 10, borderRadius: 5 },
    newChatBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        margin: 12,
        padding: 12,
        backgroundColor: '#3b82f6',
        borderRadius: 10,
    },
    newChatText: { color: '#fff', fontWeight: '600', fontSize: 15 },
    convItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#334155',
    },
    convTextWrap: { flex: 1 },
    convTitle: { color: '#e2e8f0', fontSize: 14, fontWeight: '500' },
    convLast: { color: '#64748b', fontSize: 12, marginTop: 2 },
    modelSetupBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        padding: 16,
        marginTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#334155',
    },
    modelSetupText: { color: '#94a3b8', fontSize: 14 },
});