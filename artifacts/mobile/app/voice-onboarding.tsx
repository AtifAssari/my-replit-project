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
  TextInput,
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

  const [mode, setMode] = useState<"record" | "paste">("record");
  const [voiceIdInput, setVoiceIdInput] = useState("");
  const [isSavingId, setIsSavingId] = useState(false);

  const [samples, setSamples] = useState<Sample[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [autoStarting, setAutoStarting] = useState(false);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoop = useRef<Animated.CompositeAnimation | null>(null);
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const creatingPulse = useRef(new Animated.Value(0.3)).current;
  const creatingLoop = useRef<Animated.CompositeAnimation | null>(null);

  const allRecorded = samples.length >= SAMPLE_PROMPTS.length;
  const currentPromptIndex = Math.min(samples.length, SAMPLE_PROMPTS.length - 1);
  const totalSec = samples.reduce((s, x) => s + x.durationSec, 0);

  // Auto-trigger clone creation 1.5s after all samples recorded
  useEffect(() => {
    if (allRecorded && !isCreating && !isDone) {
      setAutoStarting(true);
      const timer = setTimeout(() => {
        setAutoStarting(false);
        createClone();
      }, 1500);
      return () => {
        clearTimeout(timer);
        setAutoStarting(false);
      };
    }
  }, [allRecorded]);

  // Countdown timer on success screen
  useEffect(() => {
    if (!isDone) return;
    // Animate success elements in
    Animated.parallel([
      Animated.spring(successScale, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          router.replace("/(tabs)");
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isDone]);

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

  const startCreatingAnimation = useCallback(() => {
    creatingLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(creatingPulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(creatingPulse, {
          toValue: 0.3,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    creatingLoop.current.start();
  }, [creatingPulse]);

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
    await stopSound();
    setIsCreating(true);
    startCreatingAnimation();
    try {
      const formData = new FormData();
      const currentSamples = samples;
      for (let i = 0; i < currentSamples.length; i++) {
        const uri = currentSamples[i].uri;
        if (Platform.OS === "web") {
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
      creatingLoop.current?.stop();
      setIsCreating(false);
      setIsDone(true);
    } catch (err: any) {
      creatingLoop.current?.stop();
      setIsCreating(false);
      Alert.alert(
        "Clone Failed",
        err.message || "Could not create voice clone. Please try again.",
        [{ text: "Try Again" }]
      );
    }
  };

  const saveVoiceId = async () => {
    const id = voiceIdInput.trim();
    if (!id) {
      Alert.alert("Enter Voice ID", "Please paste your ElevenLabs voice ID.");
      return;
    }
    setIsSavingId(true);
    try {
      await updateProfile({ elevenLabsVoiceId: id });
      setIsDone(true);
    } catch (err: any) {
      Alert.alert("Failed", err.message || "Could not save voice ID.");
    } finally {
      setIsSavingId(false);
    }
  };

  const mm = String(Math.floor(recordingDuration / 60)).padStart(2, "0");
  const ss = String(recordingDuration % 60).padStart(2, "0");

  // ── Success screen ─────────────────────────────────────────────────────────
  if (isDone) {
    return (
      <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.centerFull}>
          {/* Animated checkmark ring */}
          <Animated.View
            style={[
              styles.successRing,
              {
                borderColor: colors.primary,
                transform: [{ scale: successScale }],
                opacity: successOpacity,
              },
            ]}
          >
            <LinearGradient
              colors={[colors.primary + "33", colors.primary + "11"]}
              style={styles.successRingInner}
            >
              <ThemedText style={{ fontSize: 56 }}>✓</ThemedText>
            </LinearGradient>
          </Animated.View>

          <Animated.View style={{ opacity: successOpacity, alignItems: "center" }}>
            <ThemedText
              variant="title"
              weight="bold"
              style={{
                textAlign: "center",
                marginTop: 28,
                color: colors.primary,
                fontSize: 26,
              }}
            >
              Voice Clone Ready!
            </ThemedText>

            <ThemedText
              style={{
                color: colors.mutedForeground,
                textAlign: "center",
                marginTop: 10,
                lineHeight: 24,
                fontSize: 15,
              }}
            >
              Your AI coach will now sound exactly like you.{"\n"}
              Accent corrections will preserve your natural voice.
            </ThemedText>

            {/* Sample summary */}
            <View
              style={[
                styles.summaryBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.summaryRow}>
                <ThemedText style={{ fontSize: 20 }}>🎤</ThemedText>
                <View style={{ flex: 1 }}>
                  <ThemedText weight="semibold">Samples analyzed</ThemedText>
                  <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
                    {samples.length} recordings · {totalSec}s total audio
                  </ThemedText>
                </View>
                <View style={[styles.badge, { backgroundColor: colors.primary + "22" }]}>
                  <ThemedText style={{ color: colors.primary, fontWeight: "700", fontSize: 12 }}>
                    ✓ DONE
                  </ThemedText>
                </View>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              {samples.map((s, i) => (
                <View key={i} style={styles.samplePreviewRow}>
                  <View style={[styles.sampleNum, { backgroundColor: colors.primary + "22" }]}>
                    <ThemedText style={{ color: colors.primary, fontSize: 11, fontWeight: "700" }}>
                      {i + 1}
                    </ThemedText>
                  </View>
                  <ThemedText weight="medium" style={{ flex: 1, fontSize: 14 }}>
                    Sample {i + 1}
                  </ThemedText>
                  <ThemedText variant="caption" style={{ color: colors.primary }}>
                    {s.durationSec}s recorded
                  </ThemedText>
                </View>
              ))}
            </View>

            {/* Countdown */}
            <View style={styles.countdownWrap}>
              <View
                style={[
                  styles.countdownCircle,
                  { borderColor: colors.primary + "55" },
                ]}
              >
                <ThemedText
                  weight="bold"
                  style={{ fontSize: 24, color: colors.primary }}
                >
                  {countdown}
                </ThemedText>
              </View>
              <ThemedText
                variant="caption"
                style={{ color: colors.mutedForeground, marginTop: 8 }}
              >
                Taking you to training in {countdown}s…
              </ThemedText>
            </View>

            <GlowButton
              label="Start Training Now →"
              variant="primary"
              onPress={() => router.replace("/(tabs)")}
              fullWidth
              size="lg"
            />
          </Animated.View>
        </View>
      </ThemedView>
    );
  }

  // ── Creating screen ────────────────────────────────────────────────────────
  if (isCreating) {
    return (
      <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
        <View style={styles.centerFull}>
          <View style={styles.creatingRing}>
            {[0, 1, 2].map((i) => (
              <Animated.View
                key={i}
                style={[
                  styles.creatingOrb,
                  {
                    backgroundColor: colors.primary,
                    opacity: Animated.add(
                      Animated.multiply(creatingPulse, 0.7),
                      new Animated.Value(0.3)
                    ),
                    transform: [
                      {
                        scale: Animated.add(
                          Animated.multiply(creatingPulse, 0.3),
                          new Animated.Value(0.85)
                        ),
                      },
                    ],
                  },
                ]}
              />
            ))}
          </View>

          <ThemedText
            variant="title"
            weight="bold"
            style={{ textAlign: "center", marginTop: 32, fontSize: 22 }}
          >
            Creating Your Voice Clone…
          </ThemedText>
          <ThemedText
            style={{
              color: colors.mutedForeground,
              textAlign: "center",
              marginTop: 12,
              lineHeight: 24,
            }}
          >
            ElevenLabs AI is analyzing your voice patterns.{"\n"}
            This takes about 15–30 seconds.
          </ThemedText>

          <View
            style={[
              styles.creatingSteps,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            {[
              "Uploading voice samples",
              "Analyzing vocal patterns",
              "Building your voice model",
            ].map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <Animated.View
                  style={[
                    styles.stepDot,
                    {
                      backgroundColor: colors.primary,
                      opacity: Animated.add(
                        Animated.multiply(creatingPulse, 0.7),
                        new Animated.Value(0.3)
                      ),
                    },
                  ]}
                />
                <ThemedText
                  style={{ color: colors.mutedForeground, fontSize: 14 }}
                >
                  {step}
                </ThemedText>
              </View>
            ))}
          </View>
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
            Required — takes about 60 seconds
          </ThemedText>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Mode tabs */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
        {(["record", "paste"] as const).map((m) => (
          <TouchableOpacity
            key={m}
            onPress={() => setMode(m)}
            style={[
              styles.tab,
              mode === m && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
            ]}
          >
            <ThemedText
              weight={mode === m ? "semibold" : "regular"}
              style={{
                fontSize: 13,
                color: mode === m ? colors.primary : colors.mutedForeground,
              }}
            >
              {m === "record" ? "🎤  Record Samples" : "🔗  Paste Voice ID"}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Paste Voice ID mode ─────────────────────────────────────────────── */}
      {mode === "paste" && (
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 48 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.pasteBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ThemedText weight="semibold" style={{ marginBottom: 6 }}>
              Use an existing ElevenLabs voice
            </ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground, lineHeight: 20, marginBottom: 16 }}>
              Go to{" "}
              <ThemedText variant="caption" style={{ color: colors.primary }}>elevenlabs.io</ThemedText>
              {" → Voices → Add Voice → Instant Voice Cloning"} (web UI works on all plans). After creating, copy the Voice ID and paste it below.
            </ThemedText>
            <TextInput
              value={voiceIdInput}
              onChangeText={setVoiceIdInput}
              placeholder="Paste voice ID (e.g. abc123...)"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.voiceIdInput,
                {
                  backgroundColor: colors.background,
                  borderColor: voiceIdInput ? colors.primary : colors.border,
                  color: colors.foreground,
                },
              ]}
            />
            <GlowButton
              label={isSavingId ? "Saving…" : "Use This Voice →"}
              variant="primary"
              onPress={saveVoiceId}
              fullWidth
              size="lg"
              disabled={isSavingId || !voiceIdInput.trim()}
            />
          </View>

          <View style={[styles.infoBox, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: colors.radius }]}>
            <ThemedText weight="semibold" style={{ marginBottom: 10 }}>How to find your Voice ID</ThemedText>
            {[
              "1. Go to elevenlabs.io and log in",
              "2. Click Voices in the left sidebar",
              "3. Click Add Voice → Instant Voice Cloning",
              "4. Upload 1–3 audio samples and save",
              '5. Click the voice → copy the "Voice ID"',
            ].map((step, i) => (
              <ThemedText key={i} variant="caption" style={{ color: colors.mutedForeground, lineHeight: 20 }}>
                {step}
              </ThemedText>
            ))}
          </View>
        </ScrollView>
      )}

      {/* ── Record mode ─────────────────────────────────────────────────────── */}
      {mode === "record" && <ScrollView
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
                borderColor: allRecorded ? colors.primary + "66" : colors.primary + "33",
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
                {/* Play/stop */}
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
                {/* Delete — only if not all done yet */}
                {!allRecorded && (
                  <TouchableOpacity
                    onPress={() => deleteSample(i)}
                    style={[styles.playBtn, { backgroundColor: "#FF444422" }]}
                  >
                    <Feather name="trash-2" size={14} color="#FF4444" />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        )}

        {/* All samples done — banner + create button */}
        {allRecorded && (
          <>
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
                {autoStarting
                  ? "Starting voice clone creation…"
                  : "Tap the button below to create your AI voice clone."}
              </ThemedText>
            </LinearGradient>

            <GlowButton
              label="Create My Voice Clone →"
              variant="primary"
              onPress={createClone}
              fullWidth
              size="lg"
            />
          </>
        )}

        {/* Current prompt card */}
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

            <View
              style={[
                styles.divider,
                { backgroundColor: isRecording ? "#FF444433" : colors.border },
              ]}
            />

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

        {/* Mic button */}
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

        {/* Why this matters */}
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
      </ScrollView>}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centerFull: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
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
  // Success screen
  successRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    overflow: "hidden",
  },
  successRingInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryBox: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginTop: 24,
    gap: 0,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  samplePreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  countdownWrap: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 16,
  },
  countdownCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  // Creating screen
  creatingRing: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },
  creatingOrb: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  creatingSteps: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginTop: 28,
    gap: 14,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 3,
  },
  // Tabs
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  // Paste mode
  pasteBox: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    gap: 0,
  },
  voiceIdInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "monospace",
    marginBottom: 14,
  },
});
