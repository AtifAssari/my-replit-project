import React, { useState, useRef, useCallback, useEffect } from "react";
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
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

const MIN_SAMPLES = 1;
const MAX_SAMPLES = 5;

interface Sample {
  uri: string;
  durationSec: number;
}

type Phase = "intro" | "recording" | "review" | "creating" | "done";

const SAMPLE_PROMPTS = [
  "Read this aloud naturally:\n\n\"The weather today is surprisingly pleasant. I decided to take a walk in the park and enjoy the fresh air.\"",
  "Read this aloud naturally:\n\n\"Technology has transformed the way we communicate, making it easier to connect with people around the world in real time.\"",
  "Read this aloud naturally:\n\n\"She opened the letter carefully, her hands trembling with anticipation. The words on the page changed everything she thought she knew.\"",
  "Read this aloud naturally:\n\n\"Good morning! Could you please tell me where the nearest coffee shop is? I'm looking for something cozy with good Wi-Fi.\"",
  "Read this aloud naturally:\n\n\"The quarterly report shows significant growth in our key metrics. We should discuss the implications during our next team meeting.\"",
];

export default function VoiceCloneScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token, user, updateProfile } = useAuth();

  const [phase, setPhase] = useState<Phase>("intro");
  const [samples, setSamples] = useState<Sample[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [hasClone, setHasClone] = useState(!!user?.elevenLabsVoiceId);
  const [statusLoading, setStatusLoading] = useState(true);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);

  // Fetch live status
  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch(`${API_BASE}/voice-clone/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.ok) {
          const data = await resp.json();
          setHasClone(data.hasClone);
        }
      } catch {}
      finally { setStatusLoading(false); }
    })();
  }, [token]);

  const startPulse = useCallback(() => {
    pulseLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.25, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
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
        Alert.alert("Permission Required", "Microphone access is needed to record samples.");
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordingDuration(0);
      setPhase("recording");
      startPulse();

      timerRef.current = setInterval(() => {
        setRecordingDuration((d) => d + 1);
      }, 1000);
    } catch (err) {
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
        Alert.alert("Too Short", "Please record at least 5 seconds.");
        setPhase(samples.length > 0 ? "review" : "intro");
      }
    } catch {
      setPhase(samples.length > 0 ? "review" : "intro");
    }
  };

  const removeSample = (index: number) => {
    setSamples((prev) => prev.filter((_, i) => i !== index));
    if (samples.length <= 1) setPhase("intro");
  };

  const createClone = async () => {
    if (samples.length < MIN_SAMPLES) {
      Alert.alert("Not Enough Samples", `Record at least ${MIN_SAMPLES} sample.`);
      return;
    }
    setPhase("creating");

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
      setHasClone(true);
      setSamples([]);
      setPhase("done");
    } catch (err: any) {
      Alert.alert("Clone Failed", err.message || "Could not create voice clone.");
      setPhase("review");
    }
  };

  const deleteClone = () => {
    Alert.alert(
      "Delete Voice Clone",
      "Your personal voice clone will be deleted. The app will use the default voice until you create a new one.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await fetch(`${API_BASE}/voice-clone`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
              });
              await updateProfile({ elevenLabsVoiceId: undefined });
              setHasClone(false);
              setPhase("intro");
            } catch {
              Alert.alert("Error", "Could not delete clone.");
            }
          },
        },
      ]
    );
  };

  const currentPromptIndex = Math.min(samples.length, SAMPLE_PROMPTS.length - 1);
  const totalSec = samples.reduce((sum, s) => sum + s.durationSec, 0);

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <ThemedText weight="semibold" style={{ fontSize: 17 }}>
          Voice Clone
        </ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Card */}
        {!statusLoading && (
          <LinearGradient
            colors={
              hasClone
                ? [colors.primary + "33", colors.primary + "11"]
                : ["#333333", "#222222"]
            }
            style={[styles.statusCard, { borderRadius: colors.radius + 4, borderColor: hasClone ? colors.primary + "55" : colors.border, borderWidth: 1 }]}
          >
            <ThemedText style={{ fontSize: 36 }}>{hasClone ? "🎤" : "🎙️"}</ThemedText>
            <View style={{ flex: 1 }}>
              <ThemedText weight="semibold" style={{ fontSize: 16 }}>
                {hasClone ? "Personal Voice Active" : "No Clone Yet"}
              </ThemedText>
              <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 3 }}>
                {hasClone
                  ? "Your training sessions use your cloned voice"
                  : "Using default Rachel voice — create your clone below"}
              </ThemedText>
            </View>
            {hasClone && (
              <TouchableOpacity onPress={deleteClone}>
                <Feather name="trash-2" size={18} color="#FF4444" />
              </TouchableOpacity>
            )}
          </LinearGradient>
        )}

        {/* Done state */}
        {phase === "done" && (
          <LinearGradient
            colors={[colors.primary + "22", "transparent"]}
            style={[styles.doneCard, { borderRadius: colors.radius + 4, borderColor: colors.primary + "44", borderWidth: 1 }]}
          >
            <ThemedText style={{ fontSize: 48, textAlign: "center" }}>✅</ThemedText>
            <ThemedText variant="title" weight="bold" style={{ textAlign: "center", marginTop: 12 }}>
              Clone Created!
            </ThemedText>
            <ThemedText style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
              Your voice clone is now active. All future training sessions will use your personal AI voice.
            </ThemedText>
            <GlowButton
              label="Back to Home"
              variant="primary"
              onPress={() => router.back()}
              fullWidth
              style={{ marginTop: 24 }}
            />
          </LinearGradient>
        )}

        {/* Creating state */}
        {phase === "creating" && (
          <View style={styles.creatingContainer}>
            <ThemedText style={{ fontSize: 48, textAlign: "center" }}>⚙️</ThemedText>
            <ThemedText variant="title" weight="bold" style={{ textAlign: "center", marginTop: 16 }}>
              Creating Your Clone...
            </ThemedText>
            <ThemedText style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
              ElevenLabs is analyzing your voice samples. This takes 10–30 seconds.
            </ThemedText>
          </View>
        )}

        {/* Intro / Review */}
        {(phase === "intro" || phase === "review" || phase === "recording") && (
          <>
            {/* How it works */}
            {phase === "intro" && (
              <View style={[styles.infoBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText weight="semibold" style={{ marginBottom: 10, fontSize: 15 }}>
                  How Voice Cloning Works
                </ThemedText>
                {[
                  "Record 1–5 natural speech samples",
                  "ElevenLabs creates your personal AI voice",
                  "All training sessions use your voice",
                  "Delete and recreate anytime",
                ].map((step, i) => (
                  <View key={i} style={styles.stepRow}>
                    <View style={[styles.stepNum, { backgroundColor: colors.primary + "33" }]}>
                      <ThemedText style={{ color: colors.primary, fontSize: 12, fontWeight: "600" }}>
                        {i + 1}
                      </ThemedText>
                    </View>
                    <ThemedText style={{ color: colors.mutedForeground, flex: 1 }}>{step}</ThemedText>
                  </View>
                ))}
              </View>
            )}

            {/* Recorded samples */}
            {samples.length > 0 && (
              <View style={[styles.samplesBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText weight="semibold" style={{ marginBottom: 12 }}>
                  Recorded Samples ({samples.length}/{MAX_SAMPLES})
                </ThemedText>
                {samples.map((s, i) => (
                  <View key={i} style={[styles.sampleRow, { borderBottomColor: colors.border, borderBottomWidth: i < samples.length - 1 ? 1 : 0 }]}>
                    <View style={[styles.sampleIcon, { backgroundColor: colors.primary + "22" }]}>
                      <ThemedText style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>
                        {i + 1}
                      </ThemedText>
                    </View>
                    <View style={{ flex: 1 }}>
                      <ThemedText weight="medium">Sample {i + 1}</ThemedText>
                      <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
                        {s.durationSec}s recorded
                      </ThemedText>
                    </View>
                    <TouchableOpacity onPress={() => removeSample(i)} style={styles.removeBtn}>
                      <Feather name="x" size={16} color={colors.mutedForeground} />
                    </TouchableOpacity>
                  </View>
                ))}
                <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 10 }}>
                  Total: {totalSec}s · {samples.length >= MIN_SAMPLES ? "✓ Ready to clone" : `Need ${MIN_SAMPLES - samples.length} more`}
                </ThemedText>
              </View>
            )}

            {/* Prompt Card */}
            {phase !== "recording" && samples.length < MAX_SAMPLES && (
              <View style={[styles.promptBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}>
                <ThemedText variant="caption" weight="medium" style={{ color: colors.primary, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 10 }}>
                  Sample {samples.length + 1} of {MAX_SAMPLES}
                </ThemedText>
                <ThemedText style={{ lineHeight: 24, color: colors.foreground }}>
                  {SAMPLE_PROMPTS[currentPromptIndex]}
                </ThemedText>
              </View>
            )}

            {/* Recording state */}
            {phase === "recording" && (
              <View style={[styles.recordingBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: "#FF4444" + "55", borderWidth: 1 }]}>
                <ThemedText style={{ color: "#FF4444", fontWeight: "700", letterSpacing: 1 }}>
                  ● REC {String(Math.floor(recordingDuration / 60)).padStart(2, "0")}:{String(recordingDuration % 60).padStart(2, "0")}
                </ThemedText>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 6 }}>
                  Speak clearly and naturally. Aim for 20–60 seconds.
                </ThemedText>
              </View>
            )}

            {/* Record / Stop button */}
            <View style={styles.micContainer}>
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <TouchableOpacity
                  onPress={isRecording ? stopRecording : startRecording}
                  activeOpacity={0.85}
                  disabled={false}
                >
                  <LinearGradient
                    colors={isRecording ? ["#FF4444", "#CC2222"] : [colors.primary, colors.primary + "BB"]}
                    style={[styles.micBtn, { borderRadius: 48 }]}
                  >
                    <Feather
                      name={isRecording ? "square" : "mic"}
                      size={32}
                      color="#000"
                    />
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
              <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 12, textAlign: "center" }}>
                {isRecording ? "Tap to stop recording" : samples.length > 0 ? "Record another sample (optional)" : "Tap to start recording"}
              </ThemedText>
            </View>

            {/* Action buttons */}
            {samples.length >= MIN_SAMPLES && !isRecording && (
              <View style={styles.actions}>
                <GlowButton
                  label={`Create My Voice Clone (${samples.length} sample${samples.length > 1 ? "s" : ""})`}
                  variant="primary"
                  onPress={createClone}
                  fullWidth
                  size="lg"
                />
                {samples.length < MAX_SAMPLES && (
                  <ThemedText variant="caption" style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>
                    More samples = better quality
                  </ThemedText>
                )}
              </View>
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
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  statusCard: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  doneCard: { padding: 32, alignItems: "center" },
  creatingContainer: { alignItems: "center", paddingVertical: 40 },
  infoBox: { padding: 18, gap: 10 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  samplesBox: { padding: 18 },
  sampleRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  sampleIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  removeBtn: { padding: 6 },
  promptBox: { padding: 20 },
  recordingBox: { padding: 18, alignItems: "center" },
  micContainer: { alignItems: "center", paddingVertical: 12 },
  micBtn: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D4FF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  actions: { gap: 4 },
});
