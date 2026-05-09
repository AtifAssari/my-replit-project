import React, { useState, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Audio } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

export const VOICE_SKIP_KEY = "@pronounce:voiceSkipped";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

const SAMPLE_PROMPTS = [
  "The weather today is surprisingly pleasant. I decided to take a walk in the park and enjoy the fresh air while thinking about my plans for the week ahead.",
  "Technology has transformed the way we communicate, making it easier to connect with people around the world instantly and share ideas across borders in real time.",
  "Good morning! Could you please tell me where the nearest coffee shop is? I'm looking for somewhere cozy with good Wi-Fi where I can work for a few hours.",
];

interface Sample {
  uri: string;
  durationSec: number;
  playing: boolean;
}

export default function VoiceOnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token, updateProfile } = useAuth();

  const [samples, setSamples] = useState<Sample[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  const allRecorded = samples.length >= SAMPLE_PROMPTS.length;
  const currentPromptIndex = Math.min(samples.length, SAMPLE_PROMPTS.length - 1);
  const totalSec = samples.reduce((s, x) => s + x.durationSec, 0);

  const startPulse = useCallback(() => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.22,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.current.start();
  }, [pulseAnim]);

  const stopPulse = useCallback(() => {
    pulseLoop.current?.stop();
    pulseAnim.setValue(1);
  }, [pulseAnim]);

  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Microphone access is needed to record your voice sample."
        );
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordingDuration(0);
      startPulse();
      timerRef.current = setInterval(
        () => setRecordingDuration((d) => d + 1),
        1000
      );
    } catch {
      Alert.alert("Error", "Could not start recording. Please try again.");
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    stopPulse();
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRecording(false);
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      const status = await recordingRef.current.getStatusAsync();
      const duration = Math.round((status as any).durationMillis / 1000);
      recordingRef.current = null;
      if (uri && duration >= 3) {
        setSamples((prev) => [...prev, { uri, durationSec: duration, playing: false }]);
      } else {
        Alert.alert(
          "Too Short",
          "Please record at least a few seconds. Read the full sentence aloud."
        );
      }
    } catch {
      Alert.alert("Error", "Recording failed. Please try again.");
    }
  };

  const stopSound = async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
    }
    setSamples((prev) => prev.map((s) => ({ ...s, playing: false })));
  };

  const playSample = async (index: number) => {
    await stopSound();
    const sample = samples[index];
    if (!sample) return;
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri: sample.uri },
        { shouldPlay: true }
      );
      soundRef.current = sound;
      setSamples((prev) =>
        prev.map((s, i) => ({ ...s, playing: i === index }))
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if ((status as any).didJustFinish) {
          setSamples((prev) => prev.map((s) => ({ ...s, playing: false })));
          soundRef.current = null;
        }
      });
    } catch {
      Alert.alert("Playback Error", "Could not play the recording.");
    }
  };

  const deleteSample = async (index: number) => {
    await stopSound();
    setSamples((prev) => prev.filter((_, i) => i !== index));
  };

  const createClone = async () => {
    if (samples.length === 0) return;
    await stopSound();
    setIsCreating(true);
    try {
      const formData = new FormData();
      for (let i = 0; i < samples.length; i++) {
        const uri = samples[i].uri;
        if (Platform.OS === "web") {
          // On web, Audio.Recording returns a blob URL — fetch the actual Blob
          const blobResp = await fetch(uri);
          const blob = await blobResp.blob();
          formData.append("samples", blob, `sample_${i}.webm`);
        } else {
          formData.append("samples", {
            uri,
            name: `sample_${i}.m4a`,
            type: "audio/m4a",
          } as any);
        }
      }
      const resp = await fetch(`${API_BASE}/voice-clone/create`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Clone creation failed");
      }
      const data = await resp.json();
      await updateProfile({ elevenLabsVoiceId: data.voiceId });
      setIsDone(true);
      setTimeout(() => router.replace("/(tabs)"), 2000);
    } catch (err: any) {
      setIsCreating(false);
      Alert.alert(
        "Clone Failed",
        err.message || "Could not create voice clone. Please try again.",
        [{ text: "Try Again" }]
      );
    }
  };

  const mm = String(Math.floor(recordingDuration / 60)).padStart(2, "0");
  const ss = String(recordingDuration % 60).padStart(2, "0");

  // ── Done screen ──────────────────────────────────────────────────────────
  if (isDone) {
    return (
      <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.centerFull}>
          <ThemedText style={{ fontSize: 72 }}>✅</ThemedText>
          <ThemedText
            variant="title"
            weight="bold"
            style={{ textAlign: "center", marginTop: 20, color: colors.primary }}
          >
            Voice Clone Ready!
          </ThemedText>
          <ThemedText
            style={{
              color: colors.mutedForeground,
              textAlign: "center",
              marginTop: 10,
              lineHeight: 24,
            }}
          >
            Your AI accent coach will sound exactly like you. Opening your app…
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  // ── Creating screen ──────────────────────────────────────────────────────
  if (isCreating) {
    return (
      <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.centerFull}>
          <ThemedText style={{ fontSize: 56 }}>⚙️</ThemedText>
          <ThemedText
            variant="title"
            weight="bold"
            style={{ textAlign: "center", marginTop: 20 }}
          >
            Creating Your Clone…
          </ThemedText>
          <ThemedText
            style={{
              color: colors.mutedForeground,
              textAlign: "center",
              marginTop: 10,
            }}
          >
            ElevenLabs is analyzing your voice.{"\n"}This takes about 15–30 seconds.
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={{ width: 40 }} />
        <View style={{ alignItems: "center" }}>
          <ThemedText weight="bold" style={{ fontSize: 17 }}>
            Set Up Your Voice
          </ThemedText>
          <ThemedText
            variant="caption"
            style={{ color: colors.mutedForeground, marginTop: 2 }}
          >
            Takes about 60 seconds
          </ThemedText>
        </View>
        <TouchableOpacity
          onPress={() => {
            Alert.alert(
              "Skip Voice Setup?",
              "You can still use the app, but AI coaching will use a default voice instead of yours. You can set this up anytime in Settings.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Skip for now",
                  onPress: async () => {
                    await AsyncStorage.setItem(VOICE_SKIP_KEY, "1");
                    router.replace("/(tabs)");
                  },
                },
              ]
            );
          }}
          style={{ width: 40, alignItems: "flex-end" }}
        >
          <ThemedText
            variant="caption"
            style={{ color: colors.mutedForeground }}
          >
            Skip
          </ThemedText>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 48 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Recorded samples list */}
        {samples.length > 0 && (
          <View
            style={[
              styles.samplesBox,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius,
                borderColor: colors.primary + "44",
                borderWidth: 1,
              },
            ]}
          >
            <ThemedText weight="semibold" style={{ marginBottom: 12 }}>
              Recorded ({samples.length}/{SAMPLE_PROMPTS.length} · {totalSec}s total)
            </ThemedText>
            {samples.map((s, i) => (
              <View
                key={i}
                style={[
                  styles.sampleRow,
                  {
                    borderBottomColor: colors.border,
                    borderBottomWidth: i < samples.length - 1 ? 1 : 0,
                  },
                ]}
              >
                <View
                  style={[
                    styles.sampleNum,
                    { backgroundColor: colors.primary + "22" },
                  ]}
                >
                  <ThemedText
                    style={{ color: colors.primary, fontSize: 12, fontWeight: "700" }}
                  >
                    {i + 1}
                  </ThemedText>
                </View>
                <ThemedText weight="medium" style={{ flex: 1 }}>
                  Sample {i + 1} — {s.durationSec}s
                </ThemedText>
                {/* Play/stop button */}
                <TouchableOpacity
                  onPress={() => (s.playing ? stopSound() : playSample(i))}
                  style={[
                    styles.playBtn,
                    {
                      backgroundColor: s.playing
                        ? colors.primary + "33"
                        : colors.secondary,
                    },
                  ]}
                >
                  <Feather
                    name={s.playing ? "square" : "play"}
                    size={14}
                    color={s.playing ? colors.primary : colors.mutedForeground}
                  />
                </TouchableOpacity>
                {/* Delete button */}
                <TouchableOpacity
                  onPress={() => deleteSample(i)}
                  style={[styles.playBtn, { backgroundColor: "#FF444422" }]}
                >
                  <Feather name="trash-2" size={14} color="#FF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* ── All samples done → show CTA ─────────────────────────────── */}
        {allRecorded && (
          <LinearGradient
            colors={[colors.primary + "22", colors.primary + "08"]}
            style={[
              styles.allDoneBox,
              {
                borderRadius: colors.radius + 4,
                borderColor: colors.primary + "55",
                borderWidth: 1,
              },
            ]}
          >
            <ThemedText style={{ fontSize: 40, textAlign: "center" }}>🎉</ThemedText>
            <ThemedText
              variant="heading"
              weight="bold"
              style={{ textAlign: "center", marginTop: 10, color: colors.primary }}
            >
              All 3 samples recorded!
            </ThemedText>
            <ThemedText
              style={{
                color: colors.mutedForeground,
                textAlign: "center",
                marginTop: 6,
                lineHeight: 22,
              }}
            >
              Tap the button below to create your AI voice clone and start training.
            </ThemedText>
          </LinearGradient>
        )}

        {/* ── Current prompt card (visible always, even during recording) ── */}
        {!allRecorded && (
          <View
            style={[
              styles.promptBox,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius + 2,
                borderColor: isRecording ? "#FF4444" : colors.border,
                borderWidth: isRecording ? 2 : 1,
              },
            ]}
          >
            {/* Prompt header */}
            <View style={styles.promptHeader}>
              <ThemedText
                variant="caption"
                weight="medium"
                style={{
                  color: isRecording ? "#FF4444" : colors.primary,
                  letterSpacing: 1.5,
                  textTransform: "uppercase",
                  flex: 1,
                }}
              >
                {isRecording
                  ? `● REC ${mm}:${ss}  ·  Sample ${samples.length + 1} of ${SAMPLE_PROMPTS.length}`
                  : `Sample ${samples.length + 1} of ${SAMPLE_PROMPTS.length}`}
              </ThemedText>
            </View>

            {/* Divider */}
            <View
              style={[
                styles.divider,
                { backgroundColor: isRecording ? "#FF444433" : colors.border },
              ]}
            />

            {/* The text to read */}
            <ThemedText
              style={{ lineHeight: 28, color: colors.foreground, fontSize: 17 }}
            >
              {SAMPLE_PROMPTS[currentPromptIndex]}
            </ThemedText>

            {isRecording && (
              <ThemedText
                variant="caption"
                style={{
                  color: colors.mutedForeground,
                  marginTop: 12,
                  fontStyle: "italic",
                }}
              >
                Read the text above aloud naturally — tap the red button to stop
              </ThemedText>
            )}
          </View>
        )}

        {/* ── Mic button ─────────────────────────────────────────────────── */}
        {!allRecorded && (
          <View style={styles.micWrap}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <TouchableOpacity
                onPress={isRecording ? stopRecording : startRecording}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={
                    isRecording
                      ? ["#FF4444", "#CC2222"]
                      : [colors.primary, colors.primary + "CC"]
                  }
                  style={styles.micBtn}
                >
                  <ThemedText style={{ fontSize: 36 }}>
                    {isRecording ? "⏹" : "🎤"}
                  </ThemedText>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
            <ThemedText
              variant="caption"
              style={{
                color: isRecording ? "#FF4444" : colors.mutedForeground,
                marginTop: 12,
                textAlign: "center",
                fontWeight: isRecording ? "700" : "400",
              }}
            >
              {isRecording ? "Tap to stop recording" : "Tap to start recording"}
            </ThemedText>
          </View>
        )}

        {/* ── Create clone CTA ────────────────────────────────────────────── */}
        {samples.length >= 1 && (
          <GlowButton
            label={
              allRecorded
                ? "Create My Voice Clone →"
                : `Create Clone Now (${samples.length}/${SAMPLE_PROMPTS.length} samples)`
            }
            variant="primary"
            onPress={createClone}
            fullWidth
            size="lg"
          />
        )}

        {/* Why this matters (first visit, no samples yet) */}
        {samples.length === 0 && !isRecording && (
          <View
            style={[
              styles.infoBox,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius,
                borderColor: colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <ThemedText weight="semibold" style={{ marginBottom: 10 }}>
              Why we need your voice
            </ThemedText>
            {[
              { icon: "🎯", text: "Your AI coach corrects your accent while keeping your unique voice" },
              { icon: "🔒", text: "Stored securely — only used for your training sessions" },
              { icon: "🔄", text: "You can re-record anytime in Settings" },
            ].map((item, i) => (
              <View key={i} style={styles.stepRow}>
                <ThemedText style={{ fontSize: 18 }}>{item.icon}</ThemedText>
                <ThemedText
                  style={{
                    color: colors.mutedForeground,
                    flex: 1,
                    lineHeight: 20,
                  }}
                >
                  {item.text}
                </ThemedText>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centerFull: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  samplesBox: { padding: 18 },
  sampleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  sampleNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  allDoneBox: { padding: 28, alignItems: "center", gap: 0 },
  promptBox: { padding: 20, gap: 0 },
  promptHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  divider: { height: 1, marginBottom: 16 },
  micWrap: { alignItems: "center", paddingVertical: 8 },
  micBtn: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  infoBox: { padding: 18, gap: 12 },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
});
