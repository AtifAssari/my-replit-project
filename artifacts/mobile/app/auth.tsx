import React, { useState } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

type Mode = "login" | "register";

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing fields", "Please fill in all fields.");
      return;
    }
    if (mode === "register" && !displayName.trim()) {
      Alert.alert("Missing name", "Please enter your name.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, displayName.trim());
      }
      router.replace("/(tabs)");
    } catch (err: any) {
      Alert.alert("Error", err.message || "Something went wrong.");
      setLoading(false);
    }
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: colors.radius,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
    },
  ];

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={styles.logoArea}>
            <LinearGradient
              colors={[colors.primary + "44", colors.primary + "11"]}
              style={[styles.logoBg, { borderRadius: 32 }]}
            >
              <ThemedText style={{ fontSize: 52 }}>🎙️</ThemedText>
            </LinearGradient>
            <ThemedText
              variant="caption"
              weight="medium"
              style={{ color: colors.primary, letterSpacing: 3, textTransform: "uppercase", marginTop: 16 }}
            >
              ProNounce
            </ThemedText>
            <ThemedText variant="title" weight="bold" style={{ marginTop: 8, textAlign: "center" }}>
              Your Voice.{" "}
              <ThemedText variant="title" weight="bold" style={{ color: colors.primary }}>
                Perfected.
              </ThemedText>
            </ThemedText>
            <ThemedText
              variant="body"
              style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}
            >
              {mode === "login" ? "Welcome back" : "Start your accent journey"}
            </ThemedText>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {mode === "register" && (
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your name"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="words"
                style={inputStyle}
              />
            )}
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email address"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={inputStyle}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry
              style={inputStyle}
            />

            <GlowButton
              label={mode === "login" ? "Sign In" : "Create Account"}
              variant="primary"
              loading={loading}
              onPress={handleSubmit}
              fullWidth
              size="lg"
              style={{ marginTop: 8 }}
            />

            <TouchableOpacity
              onPress={() => setMode(mode === "login" ? "register" : "login")}
              style={styles.switchRow}
            >
              <ThemedText style={{ color: colors.mutedForeground }}>
                {mode === "login" ? "Don't have an account? " : "Already have an account? "}
              </ThemedText>
              <ThemedText style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
                {mode === "login" ? "Sign Up" : "Sign In"}
              </ThemedText>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 28, paddingTop: 24 },
  logoArea: { alignItems: "center", marginBottom: 40 },
  logoBg: { width: 96, height: 96, alignItems: "center", justifyContent: "center" },
  form: { gap: 14 },
  input: { borderWidth: 1, padding: 16, fontSize: 15, height: 52 },
  switchRow: { flexDirection: "row", justifyContent: "center", paddingTop: 12 },
});
