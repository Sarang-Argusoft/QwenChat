// import React from 'react';
// import { createDrawerNavigator } from '@react-navigation/drawer';
// import { View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
// import { DrawerContentScrollView, DrawerContentComponentProps } from '@react-navigation/drawer';
// import { Ionicons } from '@expo/vector-icons';
// import ChatScreen from '../screens/ChatScreen';
// import ModelSetupScreen from '../screens/ModelSetupScreen';
// import { DrawerParamList } from './types';
// import { useConversations } from '../hooks/useConversations';
// import { useModelStore } from '../store/modelStore';

// const Drawer = createDrawerNavigator<DrawerParamList>();

// function CustomDrawerContent(props: DrawerContentComponentProps) {
//     const { conversations, createConversation, deleteConversation } = useConversations();
//     const modelStatus = useModelStore((s) => s.metadata.status);

//     const handleNewChat = async () => {
//         const id = await createConversation('New Chat');
//         props.navigation.navigate('Chat', { conversationId: id });
//     };

//     return (
//         <DrawerContentScrollView {...props} style={styles.drawer}>
//             {/* Header */}
//             <View style={styles.drawerHeader}>
//                 <Text style={styles.appTitle}>QwenChat</Text>
//                 <View style={[styles.statusDot, { backgroundColor: modelStatus === 'loaded' ? '#22c55e' : '#f59e0b' }]} />
//             </View>

//             {/* New Chat Button */}
//             <TouchableOpacity style={styles.newChatBtn} onPress={handleNewChat}>
//                 <Ionicons name="add" size={20} color="#fff" />
//                 <Text style={styles.newChatText}>New Chat</Text>
//             </TouchableOpacity>

//             {/* Conversation List */}
//             <FlatList
//                 data={conversations}
//                 keyExtractor={(item) => item.id}
//                 scrollEnabled={false}
//                 renderItem={({ item }) => (
//                     <TouchableOpacity
//                         style={styles.convItem}
//                         onPress={() => props.navigation.navigate('Chat', { conversationId: item.id })}
//                         onLongPress={() => deleteConversation(item.id)}
//                     >
//                         <Ionicons name="chatbubble-outline" size={16} color="#94a3b8" />
//                         <View style={styles.convTextWrap}>
//                             <Text style={styles.convTitle} numberOfLines={1}>{item.title}</Text>
//                             {item.lastMessage && (
//                                 <Text style={styles.convLast} numberOfLines={1}>{item.lastMessage}</Text>
//                             )}
//                         </View>
//                     </TouchableOpacity>
//                 )}
//             />

//             {/* Model Setup Link */}
//             <TouchableOpacity
//                 style={styles.modelSetupBtn}
//                 onPress={() => props.navigation.navigate('ModelSetup')}
//             >
//                 <Ionicons name="hardware-chip-outline" size={18} color="#94a3b8" />
//                 <Text style={styles.modelSetupText}>Model Setup</Text>
//             </TouchableOpacity>
//         </DrawerContentScrollView>
//     );
// }

// export default function DrawerNavigator() {
//     return (
//         <Drawer.Navigator
//             drawerContent={(props) => <CustomDrawerContent {...props} />}
//             screenOptions={{
//                 headerStyle: { backgroundColor: '#0f172a' },
//                 headerTintColor: '#f1f5f9',
//                 headerTitleStyle: { fontWeight: '600' },
//                 drawerStyle: { backgroundColor: '#1e293b', width: 280 },
//             }}
//         >
//             <Drawer.Screen
//                 name="Chat"
//                 component={ChatScreen}
//                 initialParams={{ conversationId: '' }}
//                 options={{ title: 'Chat' }}
//             />
//             <Drawer.Screen
//                 name="ModelSetup"
//                 component={ModelSetupScreen}
//                 options={{ title: 'Model Setup' }}
//             />
//         </Drawer.Navigator>
//     );
// }

// const styles = StyleSheet.create({
//     drawer: { backgroundColor: '#1e293b' },
//     drawerHeader: {
//         flexDirection: 'row',
//         alignItems: 'center',
//         justifyContent: 'space-between',
//         paddingHorizontal: 16,
//         paddingVertical: 20,
//         borderBottomWidth: 1,
//         borderBottomColor: '#334155',
//     },
//     appTitle: { color: '#f1f5f9', fontSize: 20, fontWeight: '700' },
//     statusDot: { width: 10, height: 10, borderRadius: 5 },
//     newChatBtn: {
//         flexDirection: 'row',
//         alignItems: 'center',
//         gap: 8,
//         margin: 12,
//         padding: 12,
//         backgroundColor: '#3b82f6',
//         borderRadius: 10,
//     },
//     newChatText: { color: '#fff', fontWeight: '600', fontSize: 15 },
//     convItem: {
//         flexDirection: 'row',
//         alignItems: 'center',
//         gap: 10,
//         paddingHorizontal: 16,
//         paddingVertical: 12,
//         borderBottomWidth: 1,
//         borderBottomColor: '#334155',
//     },
//     convTextWrap: { flex: 1 },
//     convTitle: { color: '#e2e8f0', fontSize: 14, fontWeight: '500' },
//     convLast: { color: '#64748b', fontSize: 12, marginTop: 2 },
//     modelSetupBtn: {
//         flexDirection: 'row',
//         alignItems: 'center',
//         gap: 10,
//         padding: 16,
//         marginTop: 12,
//         borderTopWidth: 1,
//         borderTopColor: '#334155',
//     },
//     modelSetupText: { color: '#94a3b8', fontSize: 14 },
// });

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ChatScreen from '../screens/ChatScreen';
import ModelSetupScreen from '../screens/ModelSetupScreen';
import { useConversations } from '../hooks/useConversations';
import { useModelStore } from '../store/modelStore';

// ─── Navigation Types ───────────────────────────────────────────────────────
export type RootStackParamList = {
  Conversations: undefined;
  Chat: { conversationId: string };
  ModelSetup: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

// ─── Conversations List Screen ───────────────────────────────────────────────
function ConversationsScreen() {
  const navigation = useNavigation<any>();
  const { conversations, createConversation, deleteConversation, loadConversations } =
    useConversations();
  const modelStatus = useModelStore((s) => s.metadata.status);

  React.useEffect(() => {
    loadConversations();
  }, []);

  const handleNewChat = async () => {
    const id = await createConversation('New Chat');
    navigation.navigate('Chat', { conversationId: id });
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Text style={styles.appTitle}>QwenChat</Text>
          <View style={[
            styles.statusDot,
            { backgroundColor: modelStatus === 'loaded' ? '#22c55e' : '#f59e0b' }
          ]} />
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('ModelSetup')}
          >
            <Ionicons name="hardware-chip-outline" size={22} color="#94a3b8" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.newChatBtn} onPress={handleNewChat}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.newChatText}>New Chat</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* List */}
      {conversations.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="chatbubbles-outline" size={56} color="#334155" />
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySubtitle}>Tap "New Chat" to begin</Text>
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
                Alert.alert('Delete Conversation', 'This will delete all messages. Continue?', [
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
                <Text style={styles.convTitle} numberOfLines={1}>{item.title}</Text>
                {item.lastMessage && (
                  <Text style={styles.convLast} numberOfLines={1}>{item.lastMessage}</Text>
                )}
              </View>
              <Ionicons name="chevron-forward" size={16} color="#475569" />
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

// ─── Root Stack Navigator ────────────────────────────────────────────────────
export default function DrawerNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#0f172a' },
        headerTintColor: '#f1f5f9',
        headerTitleStyle: { fontWeight: '600' },
        cardStyle: { backgroundColor: '#0f172a' },
      }}
    >
      <Stack.Screen
        name="Conversations"
        component={ConversationsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={{ title: 'Chat' }}
      />
      <Stack.Screen
        name="ModelSetup"
        component={ModelSetupScreen}
        options={{ title: 'Model Setup' }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingTop: 50,
    backgroundColor: '#0f172a',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  appTitle: { color: '#f1f5f9', fontSize: 22, fontWeight: '700' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 6 },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3b82f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  newChatText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 32,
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