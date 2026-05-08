import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLibrary } from "@/hooks/useLibrary";
import { chunkText } from "@/hooks/useChunker";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";
import { WaveformBar } from "@/components/ui/WaveformBar";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;
const ELEVENLABS_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"; // Rachel — clear American accent

type Stage = "idle" | "recording" | "processing" | "done";

export default function TrainingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    text: string;
    title: string;
    sourceType: string;
    libraryId?: string;
    scenarioId?: string;
    progress?: string;
  }>();
  const { addItem, updateProgress } = useLibrary();

  const rawText = params.text ?? "";
  const title = params.title ?? "Training";
  const chunks = chunkText(rawText, 40);
  const startProgress = Number(params.progress ?? 0);
  const startChunk = Math.floor((startProgress / 100) * chunks.length);

  const [chunkIndex, setChunkIndex] = useState(Math.max(0, startChunk));
  const [stage, setStage] = useState<Stage>("idle");
  const [originalUri, setOriginalUri] = useState<string | null>(null);
  const [proUri, setProUri] = useState<string | null>(null);
  const [playingOriginal, setPlayingOriginal] = useState(false);
  const [playingPro, setPlayingPro] = useState(false);
  const [libraryId, setLibraryId] = useState<string | undefined>(params.libraryId);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const originalSoundRef = useRef<Audio.Sound | null>(null);
  const proSoundRef = useRef<Audio.Sound | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const currentChunk = chunks[chunkIndex] ?? "";
  const isLastChunk = chunkIndex >= chunks.length - 1;
  const progress = chunks.length > 0 ? Math.round(((chunkIndex + 1) / chunks.length) * 100) : 0;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    return () => {
      fadeAnim.setValue(0);
    };
  }, [chunkIndex]);

  useEffect(() => {
    if (stage === "recording") {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [stage]);

  const ensureAudioPermission = async () => {
    const { status } = await Audio.requestPermissionsAsync();
    return status === "granted";
  };

  const startRecording = async () => {
    const granted = await ensureAudioPermission();
    if (!granted) {
      Alert.alert("Permission required", "Microphone access is needed to record.");
      return;
    }
    try {
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setStage("recording");
      setOriginalUri(null);
      setProUri(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } catch {
      Alert.alert("Error", "Could not start recording.");
    }
  };

  const stopAndProcess = async () => {
    if (!recordingRef.current) return;
    setStage("processing");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setOriginalUri(uri);

      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });

      if (uri) {
        const formData = new FormData();
        formData.append("audio", {
          uri,
          type: "audio/m4a",
          name: "recording.m4a",
        } as any);
        formData.append("voice_id", ELEVENLABS_VOICE_ID);

        const resp = await fetch(`${API_BASE}/elevenlabs/speech-to-speech`, {
          method: "POST",
          body: formData,
        });

        if (!resp.ok) throw new Error("S2S failed");

        const blob = await resp.blob();
        const proFileUri = uri.replace(".m4a", "_pro.mp3");
        // Save blob to temp — on RN we use the blob URL approach
        const reader = new FileReader();
        const proUrl = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        setProUri(proUrl);
      }

      setStage("done");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Save/update library
      if (!libraryId && rawText) {
        const item = await addItem({
          title,
          sourceType: (params.sourceType as any) ?? "scenario",
          contentBody: rawText,
          progressPercentage: progress,
          chunkIndex,
          totalChunks: chunks.length,
        });
        setLibraryId(item.id);
      } else if (libraryId) {
        await updateProgress(libraryId, progress, chunkIndex);
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Processing Failed", "Could not process your audio. Please try again.");
      setStage("idle");
    }
  };

  const playSound = async (uri: string, isOriginal: boolean) => {
    try {
      const ref = isOriginal ? originalSoundRef : proSoundRef;
      const setPlaying = isOriginal ? setPlayingOriginal : setPlayingPro;

      if (ref.current) {
        await ref.current.unloadAsync();
        ref.current = null;
      }

      const isDataUrl = uri.startsWith("data:");
      const { sound } = await Audio.Sound.createAsync(
        isDataUrl ? { uri } : { uri },
        { shouldPlay: true }
      );
      ref.current = sound;
      setPlaying(true);
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) setPlaying(false);
      });
    } catch {
      Alert.alert("Playback error", "Could not play audio.");
    }
  };

  const nextChunk = () => {
    if (isLastChunk) {
      router.back();
      return;
    }
    fadeAnim.setValue(0);
    setChunkIndex((i) => i + 1);
    setStage("idle");
    setOriginalUri(null);
    setProUri(null);
  };

  const retry = () => {
    setStage("idle");
    setOriginalUri(null);
    setProUri(null);
  };

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <ThemedText weight="semibold" numberOfLines={1} style={{ maxWidth: 200 }}>
            {title}
          </ThemedText>
          <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
            {chunkIndex + 1} / {chunks.length}
          </ThemedText>
        </View>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress bar */}
      <View style={[styles.progressBg, { backgroundColor: colors.secondary }]}>
        <Animated.View
          style={[styles.progressFill, { backgroundColor: colors.primary, width: `${progress}%` as any }]}
        />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Text block */}
        <Animated.View style={[styles.textCard, { opacity: fadeAnim, backgroundColor: colors.card, borderRadius: colors.radius + 4, borderColor: colors.border, borderWidth: 1 }]}>
          <ThemedText variant="caption" weight="medium" style={{ color: colors.primary, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 14 }}>
            Read This Aloud
          </ThemedText>
          <ThemedText
            style={{
              fontSize: 22,
              lineHeight: 36,
              fontFamily: "Inter_400Regular",
              color: colors.foreground,
            }}
          >
            {currentChunk}
          </ThemedText>
        </Animated.View>

        {/* Waveform */}
        <View style={styles.waveWrap}>
          <WaveformBar isActive={stage === "recording"} color={colors.primary} />
        </View>

        {/* Record button */}
        {(stage === "idle" || stage === "recording") && (
          <Animated.View style={{ transform: [{ scale: pulseAnim }], alignSelf: "center" }}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={stage === "idle" ? startRecording : stopAndProcess}
              style={[
                styles.micBtn,
                {
                  backgroundColor: stage === "recording" ? colors.destructive : colors.primary,
                  borderRadius: 50,
                },
              ]}
            >
              <ThemedText style={{ fontSize: 36 }}>
                {stage === "recording" ? "⏹" : "🎙️"}
              </ThemedText>
            </TouchableOpacity>
          </Animated.View>
        )}

        {stage === "recording" && (
          <ThemedText
            variant="caption"
            style={{ color: colors.destructive, textAlign: "center", marginTop: 14 }}
          >
            Recording… tap to stop
          </ThemedText>
        )}

        {stage === "idle" && (
          <ThemedText
            variant="caption"
            style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 14 }}
          >
            Tap the mic to start recording
          </ThemedText>
        )}

        {/* Processing */}
        {stage === "processing" && (
          <View style={styles.processingBox}>
            <ActivityIndicator color={colors.primary} size="large" />
            <ThemedText style={{ color: colors.primary, marginTop: 14 }} weight="semibold">
              ElevenLabs is perfecting your voice…
            </ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 6, textAlign: "center" }}>
              This usually takes a few seconds
            </ThemedText>
          </View>
        )}

        {/* Mirror Dashboard */}
        {stage === "done" && (
          <View style={styles.mirrorBox}>
            <ThemedText
              variant="caption"
              weight="medium"
              style={{ color: colors.mutedForeground, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 16, textAlign: "center" }}
            >
              The Mirror
            </ThemedText>

            <View style={styles.playRow}>
              {/* Original */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => originalUri && playSound(originalUri, true)}
                style={[
                  styles.playCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: playingOriginal ? colors.mutedForeground : colors.border,
                    borderWidth: 2,
                    borderRadius: colors.radius + 4,
                  },
                ]}
              >
                <WaveformBar isActive={playingOriginal} color={colors.mutedForeground} barCount={12} />
                <ThemedText weight="semibold" style={{ marginTop: 12, textAlign: "center" }}>
                  {playingOriginal ? "▶ Playing…" : "▶ Original"}
                </ThemedText>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 4 }}>
                  Your recording
                </ThemedText>
              </TouchableOpacity>

              {/* Pro */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => proUri && playSound(proUri, false)}
                style={[
                  styles.playCard,
                  {
                    backgroundColor: colors.primary + "15",
                    borderColor: playingPro ? colors.primary : colors.primary + "44",
                    borderWidth: 2,
                    borderRadius: colors.radius + 4,
                  },
                ]}
              >
                <WaveformBar isActive={playingPro} color={colors.primary} barCount={12} />
                <ThemedText weight="semibold" style={{ color: colors.primary, marginTop: 12, textAlign: "center" }}>
                  {playingPro ? "▶ Playing…" : "▶ Pro Version"}
                </ThemedText>
                <ThemedText variant="caption" style={{ color: colors.primary + "99", marginTop: 4 }}>
                  Native accent
                </ThemedText>
              </TouchableOpacity>
            </View>

            {/* Actions */}
            <View style={styles.actionRow}>
              <GlowButton label="Retry" icon="🔄" variant="ghost" onPress={retry} size="sm" />
              <GlowButton
                label={isLastChunk ? "Finish" : "Next Block"}
                icon={isLastChunk ? "✅" : "→"}
                variant="primary"
                onPress={nextChunk}
                size="md"
              />
            </View>
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerCenter: { alignItems: "center" },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  progressBg: { height: 3, marginHorizontal: 0 },
  progressFill: { height: 3 },
  scroll: { paddingHorizontal: 20, paddingTop: 20 },
  textCard: { padding: 24, marginBottom: 28 },
  waveWrap: { alignItems: "center", marginBottom: 28 },
  micBtn: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
  },
  processingBox: { alignItems: "center", paddingVertical: 32 },
  mirrorBox: { marginTop: 8 },
  playRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  playCard: { flex: 1, padding: 16, alignItems: "center" },
  actionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
