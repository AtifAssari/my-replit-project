import React, { useState, useRef, useCallback } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Animated,
  Easing,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Audio } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

const SAMPLE_PROMPTS = [
  "Read this aloud naturally:\n\n\"The weather today is surprisingly pleasant. I decided to take a walk in the park and enjoy the fresh air while thinking about my plans for the week.\"",
  "Read this aloud naturally:\n\n\"Technology has transformed the way we communicate, making it easier to connect with people around the world instantly and share ideas in real time.\"",
  "Read this aloud naturally:\n\n\"Good morning! Could you please tell me where the nearest coffee shop is? I'm looking for somewhere cozy with good Wi-Fi where I can work for a few hours.\"",
];

interface Sample { uri: string; durationSec: number }
type Phase = "intro" | "recording" | "review" | "creating" | "done";

export default function VoiceOnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token, updateProfile } = useAuth();

  const [phase, setPhase] = useState<Phase>("intro");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  const startPulse = useCallback(() => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.22, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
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
        Alert.alert("Permission Required", "Microphone access is needed to record your voice sample.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordingDuration(0);
      setPhase("recording");
      startPulse();
      timerRef.current = setInterval(() => setRecordingDuration((d) => d + 1), 1000);
    } catch {
      Alert.alert("Error", "Could not start recording.");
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
      if (uri && duration >= 5) {
        setSamples((prev) => [...prev, { uri, durationSec: duration }]);
        setPhase("review");
      } else {
        Alert.alert("Too Short", "Please record at least 5 seconds of natural speech.");
        setPhase(samples.length > 0 ? "review" : "intro");
      }
    } catch {
      setPhase(samples.length > 0 ? "review" : "intro");
    }
  };

  const createClone = async () => {
    if (samples.length === 0) return;
    setPhase("creating");
    try {
      const formData = new FormData();
      for (let i = 0; i < samples.length; i++) {
        formData.append("samples", { uri: samples[i].uri, name: `sample_${i}.m4a`, type: "audio/m4a" } as any);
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
      setPhase("done");
      setTimeout(() => router.replace("/(tabs)"), 1800);
    } catch (err: any) {
      Alert.alert("Clone Failed", err.message || "Could not create voice clone. Please try again.");
      setPhase("review");
    }
  };

  const promptIndex = Math.min(samples.length, SAMPLE_PROMPTS.length - 1);
  const totalSec = samples.reduce((s, x) => s + x.durationSec, 0);

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header — no back button */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={{ width: 40 }} />
        <View style={{ alignItems: "center" }}>
          <ThemedText weight="bold" style={{ fontSize: 17 }}>Set Up Your Voice</ThemedText>
          <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 2 }}>
            Required once — takes less than a minute
          </ThemedText>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Done */}
        {phase === "done" && (
          <LinearGradient
            colors={[colors.primary + "22", "transparent"]}
            style={[styles.doneCard, { borderRadius: colors.radius + 4, borderColor: colors.primary + "44", borderWidth: 1 }]}
          >
            <ThemedText style={{ fontSize: 56, textAlign: "center" }}>✅</ThemedText>
            <ThemedText variant="title" weight="bold" style={{ textAlign: "center", marginTop: 12 }}>
              Voice Cloned!
            </ThemedText>
            <ThemedText style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
              Your AI voice is ready. All accent coaching will now sound like you.
            </ThemedText>
          </LinearGradient>
        )}

        {/* Creating */}
        {phase === "creating" && (
          <View style={styles.centerBox}>
            <ThemedText style={{ fontSize: 48, textAlign: "center" }}>⚙️</ThemedText>
            <ThemedText variant="title" weight="bold" style={{ textAlign: "center", marginTop: 16 }}>
              Creating Your Voice Clone…
            </ThemedText>
            <ThemedText style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
              ElevenLabs is analyzing your voice. This takes 10–30 seconds.
            </ThemedText>
          </View>
        )}

        {/* Intro / Review / Recording */}
        {(phase === "intro" || phase === "review" || phase === "recording") && (
          <>
            {/* Why this matters */}
            {phase === "intro" && (
              <View style={[styles.infoBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText weight="semibold" style={{ fontSize: 15, marginBottom: 10 }}>
                  Why we need your voice
                </ThemedText>
                {[
                  { icon: "🎯", text: "Your AI coach corrects your accent while keeping your identity" },
                  { icon: "🔒", text: "Stored securely — only used for your training sessions" },
                  { icon: "⏱️", text: "Record 1–3 short samples (20–60 sec each)" },
                  { icon: "🔄", text: "You can re-record or update your voice anytime in Settings" },
                ].map((item, i) => (
                  <View key={i} style={styles.stepRow}>
                    <ThemedText style={{ fontSize: 18 }}>{item.icon}</ThemedText>
                    <ThemedText style={{ color: colors.mutedForeground, flex: 1, lineHeight: 20 }}>{item.text}</ThemedText>
                  </View>
                ))}
              </View>
            )}

            {/* Recorded samples list */}
            {samples.length > 0 && (
              <View style={[styles.samplesBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.primary + "44", borderWidth: 1 }]}>
                <ThemedText weight="semibold" style={{ marginBottom: 10 }}>
                  Recorded ({samples.length} sample{samples.length > 1 ? "s" : ""} · {totalSec}s total)
                </ThemedText>
                {samples.map((s, i) => (
                  <View key={i} style={[styles.sampleRow, { borderBottomColor: colors.border, borderBottomWidth: i < samples.length - 1 ? 1 : 0 }]}>
                    <View style={[styles.sampleNum, { backgroundColor: colors.primary + "22" }]}>
                      <ThemedText style={{ color: colors.primary, fontSize: 12, fontWeight: "600" }}>{i + 1}</ThemedText>
                    </View>
                    <ThemedText weight="medium" style={{ flex: 1 }}>Sample {i + 1} — {s.durationSec}s</ThemedText>
                    <ThemedText style={{ color: colors.primary }}>✓</ThemedText>
                  </View>
                ))}
              </View>
            )}

            {/* Prompt card */}
            {phase !== "recording" && samples.length < SAMPLE_PROMPTS.length && (
              <View style={[styles.promptBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText variant="caption" weight="medium" style={{ color: colors.primary, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 }}>
                  Sample {samples.length + 1} of {SAMPLE_PROMPTS.length}
                </ThemedText>
                <ThemedText style={{ lineHeight: 24, color: colors.foreground }}>{SAMPLE_PROMPTS[promptIndex]}</ThemedText>
              </View>
            )}

            {/* Recording indicator */}
            {phase === "recording" && (
              <View style={[styles.recBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: "#FF444455", borderWidth: 1 }]}>
                <ThemedText style={{ color: "#FF4444", fontWeight: "700", letterSpacing: 1 }}>
                  ● REC {String(Math.floor(recordingDuration / 60)).padStart(2, "0")}:{String(recordingDuration % 60).padStart(2, "0")}
                </ThemedText>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 6 }}>
                  Speak clearly and naturally — aim for 20–60 seconds
                </ThemedText>
              </View>
            )}

            {/* Mic button */}
            <View style={styles.micWrap}>
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <TouchableOpacity onPress={isRecording ? stopRecording : startRecording} activeOpacity={0.85}>
                  <LinearGradient
                    colors={isRecording ? ["#FF4444", "#CC2222"] : [colors.primary, colors.primary + "CC"]}
                    style={[styles.micBtn, { borderRadius: 50 }]}
                  >
                    <ThemedText style={{ fontSize: 34 }}>{isRecording ? "⏹" : "🎤"}</ThemedText>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
              <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 12, textAlign: "center" }}>
                {isRecording
                  ? "Tap to stop"
                  : samples.length > 0
                  ? "Record another sample (optional)"
                  : "Tap to start recording"}
              </ThemedText>
            </View>

            {/* Create clone CTA */}
            {samples.length >= 1 && !isRecording && (
              <GlowButton
                label={`Create My Voice Clone (${samples.length} sample${samples.length > 1 ? "s" : ""})`}
                variant="primary"
                onPress={createClone}
                fullWidth
                size="lg"
              />
            )}
          </>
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
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  doneCard: { padding: 36, alignItems: "center", marginTop: 40 },
  centerBox: { alignItems: "center", paddingVertical: 60 },
  infoBox: { padding: 18, gap: 12 },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  samplesBox: { padding: 18 },
  sampleRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  sampleNum: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  promptBox: { padding: 20 },
  recBox: { padding: 18, alignItems: "center" },
  micWrap: { alignItems: "center", paddingVertical: 12 },
  micBtn: {
    width: 100,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
});
