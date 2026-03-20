import type { DrawerScreenProps } from '@react-navigation/drawer';

export type DrawerParamList = {
    Chat: { conversationId: string };
    ModelSetup: undefined;
};

export type ChatScreenProps = DrawerScreenProps<DrawerParamList, 'Chat'>;
export type ModelSetupScreenProps = DrawerScreenProps<DrawerParamList, 'ModelSetup'>;