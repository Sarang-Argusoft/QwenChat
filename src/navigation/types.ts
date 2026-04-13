import type { StackScreenProps } from '@react-navigation/stack';

export type RootStackParamList = {
  Conversations: undefined;
  Chat: { conversationId: string };
  ModelSetup: undefined;
};

// Keep DrawerParamList as alias for backward compatibility
export type DrawerParamList = RootStackParamList;

export type ConversationsScreenProps = StackScreenProps<RootStackParamList, 'Conversations'>;
export type ChatScreenProps = StackScreenProps<RootStackParamList, 'Chat'>;
export type ModelSetupScreenProps = StackScreenProps<RootStackParamList, 'ModelSetup'>;