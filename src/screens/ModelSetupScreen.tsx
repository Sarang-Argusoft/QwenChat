import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import * as Device from 'expo-device';
import DeviceInfo from 'react-native-device-info';
import { Ionicons } from '@expo/vector-icons';
import { useModel } from '@/hooks/useModel';
import { AVAILABLE_MODELS, getModelConfig } from '@/constants/model';

function formatBytes(bytes: number): string {
    if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`;
    if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(0)} MB`;
    return `${bytes} B`;
}

function StatusBadge({ status }: { status: string }) {
    const map: Record<string, { color: string; icon: keyof typeof Ionicons.glyphMap }> = {
        not_downloaded: { color: '#64748b', icon: 'cloud-download-outline' },
        downloading: { color: '#f59e0b', icon: 'arrow-down-circle-outline' },
        downloaded: { color: '#22c55e', icon: 'checkmark-circle-outline' },
        loading: { color: '#3b82f6', icon: 'hourglass-outline' },
        loaded: { color: '#22c55e', icon: 'flash-outline' },
        error: { color: '#ef4444', icon: 'alert-circle-outline' },
    };
    const cfg = map[status] ?? map.error;
    return (
        <View style={[styles.badge, { borderColor: cfg.color }]}>
            <Ionicons name={cfg.icon} size={14} color={cfg.color} />
            <Text style={[styles.badgeText, { color: cfg.color }]}>
                {status.replace('_', ' ').toUpperCase()}
            </Text>
        </View>
    );
}

export default function ModelSetupScreen() {
    const {
        activeModelId,
        metadata,
        syncModelState,
        selectModel,
        downloadModel,
        loadModel,
        unloadModel,
        deleteModel,
    } =
        useModel();
    const [totalRam, setTotalRam] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
    const modelConfig = getModelConfig(activeModelId);
    const displaySizeBytes = metadata.sizeBytes || modelConfig.sizeBytes;

    // useEffect(() => {
    //     syncModelState();
    //     // Device.getTotalMemoryAsync().then(setTotalRam).catch(() => null);
    //     Device.getMaxMemoryAsync().then(setTotalRam).catch(() => null);
    // }, [syncModelState]);

    useEffect(() => {
        const init = async () => {
            try {
                await syncModelState();
            } catch (e: any) {
                setError('DB not ready yet. Please restart the app.');
                console.error('[ModelSetup] syncModelState error', e);
            }
        };
        init();
        DeviceInfo.getTotalMemory().then(setTotalRam).catch(() => null);
    }, [syncModelState]);

    const ramOk = totalRam !== null ? totalRam >= modelConfig.minRamBytes : null;

    const handleDownload = async () => {
        setError(null);
        setLoading(true);
        try {
            await downloadModel();
        } catch (e: any) {
            setError(e.message ?? 'Download failed');
        } finally {
            setLoading(false);
        }
    };

    const handleLoad = async () => {
        setError(null);
        setLoading(true);
        try {
            await loadModel();
        } catch (e: any) {
            setError(e.message ?? 'Failed to load model');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = () => {
        Alert.alert('Delete Model', 'This will delete the model file from your device. Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    setLoading(true);
                    await deleteModel();
                    setLoading(false);
                },
            },
        ]);
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Model Info Card */}
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Choose a Model</Text>
                <TouchableOpacity
                    style={styles.dropdownTrigger}
                    onPress={() => setIsModelDropdownOpen((open) => !open)}
                    disabled={loading}
                >
                    <View style={styles.dropdownTriggerText}>
                        <Text style={styles.dropdownLabel}>Selected Model</Text>
                        <Text style={styles.dropdownValue}>{modelConfig.shortName}</Text>
                    </View>
                    <Ionicons
                        name={isModelDropdownOpen ? 'chevron-up-outline' : 'chevron-down-outline'}
                        size={18}
                        color="#cbd5e1"
                    />
                </TouchableOpacity>

                {isModelDropdownOpen && (
                    <View style={styles.dropdownMenu}>
                        {AVAILABLE_MODELS.map((model) => {
                            const selected = model.id === activeModelId;
                            return (
                                <TouchableOpacity
                                    key={model.id}
                                    style={[styles.dropdownOption, selected && styles.dropdownOptionSelected]}
                                    onPress={async () => {
                                        setError(null);
                                        setLoading(true);
                                        try {
                                            await selectModel(model.id);
                                            setIsModelDropdownOpen(false);
                                        } catch (e: any) {
                                            setError(e.message ?? 'Failed to switch model');
                                        } finally {
                                            setLoading(false);
                                        }
                                    }}
                                    disabled={loading}
                                >
                                    <View style={styles.dropdownOptionText}>
                                        <Text
                                            style={[
                                                styles.dropdownOptionTitle,
                                                selected && styles.dropdownOptionTitleSelected,
                                            ]}
                                        >
                                            {model.shortName}
                                        </Text>
                                        <Text style={styles.dropdownOptionMeta}>
                                            {formatBytes(model.id === activeModelId ? displaySizeBytes : model.sizeBytes)}
                                        </Text>
                                    </View>
                                    {selected && (
                                        <Ionicons name="checkmark-circle" size={18} color="#3b82f6" />
                                    )}
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}

                <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>{modelConfig.name}</Text>
                    <StatusBadge status={metadata.status} />
                </View>

                <View style={styles.infoRow}>
                    <Ionicons name="server-outline" size={16} color="#64748b" />
                    <Text style={styles.infoText}>Size: {formatBytes(displaySizeBytes)}</Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="layers-outline" size={16} color="#64748b" />
                    <Text style={styles.infoText}>Context: {modelConfig.contextLength} tokens</Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="hardware-chip-outline" size={16} color="#64748b" />
                    <Text style={styles.infoText}>Format: {modelConfig.formatLabel}</Text>
                </View>
            </View>

            {/* RAM Check */}
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>Device Compatibility</Text>
                <View style={styles.infoRow}>
                    <Ionicons
                        name={ramOk === null ? 'help-circle-outline' : ramOk ? 'checkmark-circle' : 'warning'}
                        size={18}
                        color={ramOk === null ? '#64748b' : ramOk ? '#22c55e' : '#f59e0b'}
                    />
                    <Text style={styles.infoText}>
                        Total RAM:{' '}
                        {totalRam !== null ? formatBytes(totalRam) : 'Checking...'}{' '}
                        {ramOk === false && `(Low for ${modelConfig.shortName} — try Qwen or a smaller quantization)`}
                    </Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="phone-portrait-outline" size={16} color="#64748b" />
                    <Text style={styles.infoText}>
                        {Device.modelName ?? 'Android device'}
                    </Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="speedometer-outline" size={16} color="#64748b" />
                    <Text style={styles.infoText}>
                        Recommended RAM for {modelConfig.shortName}: {formatBytes(modelConfig.minRamBytes)}
                    </Text>
                </View>
            </View>

            {/* Download Progress */}
            {metadata.status === 'downloading' && (
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>Downloading Model</Text>
                    <View style={styles.progressTrack}>
                        <View
                            style={[styles.progressFill, { width: `${metadata.downloadProgress}%` }]}
                        />
                    </View>
                    <Text style={styles.progressText}>{metadata.downloadProgress}%</Text>
                </View>
            )}

            {/* Error */}
            {error && (
                <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color="#ef4444" />
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            )}

            {/* Action Buttons */}
            <View style={styles.actions}>
                {metadata.status === 'not_downloaded' && (
                    <TouchableOpacity
                        style={[styles.btn, styles.primaryBtn]}
                        onPress={handleDownload}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <Ionicons name="cloud-download-outline" size={20} color="#fff" />
                        )}
                        <Text style={styles.btnText}>Download Model (~{formatBytes(displaySizeBytes)})</Text>
                    </TouchableOpacity>
                )}

                {metadata.status === 'downloaded' && (
                    <>
                        <TouchableOpacity
                            style={[styles.btn, styles.primaryBtn]}
                            onPress={handleLoad}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" size="small" />
                            ) : (
                                <Ionicons name="flash-outline" size={20} color="#fff" />
                            )}
                            <Text style={styles.btnText}>Load Model into Memory</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.btn, styles.dangerBtn]}
                            onPress={handleDelete}
                            disabled={loading}
                        >
                            <Ionicons name="trash-outline" size={18} color="#ef4444" />
                            <Text style={[styles.btnText, { color: '#ef4444' }]}>Delete Model File</Text>
                        </TouchableOpacity>
                    </>
                )}

                {metadata.status === 'loaded' && (
                    <TouchableOpacity
                        style={[styles.btn, styles.warningBtn]}
                        onPress={unloadModel}
                        disabled={loading}
                    >
                        <Ionicons name="power-outline" size={20} color="#f59e0b" />
                        <Text style={[styles.btnText, { color: '#f59e0b' }]}>Unload Model (Free RAM)</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Tips */}
            <View style={styles.tipsCard}>
                <Text style={styles.tipsTitle}>💡 Tips</Text>
                <Text style={styles.tipText}>• Load the model once per session. It stays in RAM until you unload it or close the app.</Text>
                <Text style={styles.tipText}>• Loading takes 5–15 seconds on mid-range devices.</Text>
                <Text style={styles.tipText}>• First token generation may be slow (~3–5s). Subsequent tokens stream faster.</Text>
                <Text style={styles.tipText}>• If the app crashes on load, try rebooting your phone to free up RAM.</Text>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0f172a' },
    content: { padding: 16, gap: 14 },
    card: {
        backgroundColor: '#1e293b',
        borderRadius: 14,
        padding: 16,
        borderWidth: 1,
        borderColor: '#334155',
        gap: 10,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    dropdownTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#0f172a',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#334155',
        marginBottom: 4,
    },
    dropdownTriggerText: { gap: 2 },
    dropdownLabel: {
        color: '#64748b',
        fontSize: 12,
        fontWeight: '600',
    },
    dropdownValue: {
        color: '#f8fafc',
        fontSize: 15,
        fontWeight: '700',
    },
    dropdownMenu: {
        backgroundColor: '#0f172a',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#334155',
        overflow: 'hidden',
    },
    dropdownOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1e293b',
    },
    dropdownOptionSelected: {
        backgroundColor: '#13233d',
    },
    dropdownOptionText: { gap: 2 },
    dropdownOptionTitle: {
        color: '#cbd5e1',
        fontSize: 14,
        fontWeight: '700',
    },
    dropdownOptionTitleSelected: {
        color: '#f8fafc',
    },
    dropdownOptionMeta: {
        color: '#64748b',
        fontSize: 12,
    },
    cardTitle: { color: '#f1f5f9', fontSize: 17, fontWeight: '700' },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
    },
    badgeText: { fontSize: 11, fontWeight: '600' },
    sectionTitle: { color: '#94a3b8', fontSize: 13, fontWeight: '600', marginBottom: 4 },
    infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    infoText: { color: '#94a3b8', fontSize: 14 },
    progressTrack: {
        height: 8,
        backgroundColor: '#334155',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: { height: '100%', backgroundColor: '#3b82f6', borderRadius: 4 },
    progressText: { color: '#94a3b8', fontSize: 13, textAlign: 'right' },
    actions: { gap: 10 },
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: 16,
        borderRadius: 12,
    },
    primaryBtn: { backgroundColor: '#3b82f6' },
    dangerBtn: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#ef4444',
    },
    warningBtn: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#f59e0b',
    },
    btnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
    errorBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#1e293b',
        borderRadius: 10,
        padding: 12,
        borderWidth: 1,
        borderColor: '#ef4444',
    },
    errorText: { color: '#ef4444', fontSize: 13, flex: 1 },
    tipsCard: {
        backgroundColor: '#1e293b',
        borderRadius: 14,
        padding: 16,
        borderWidth: 1,
        borderColor: '#334155',
        gap: 6,
    },
    tipsTitle: { color: '#f1f5f9', fontWeight: '700', fontSize: 15, marginBottom: 4 },
    tipText: { color: '#64748b', fontSize: 13, lineHeight: 20 },
});