import React, { useState, useCallback } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

type Mode = "login" | "register";

interface FieldErrors {
  displayName?: string;
  email?: string;
  password?: string;
  form?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateFields(mode: Mode, displayName: string, email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};

  if (mode === "register") {
    const name = displayName.trim();
    if (!name) {
      errors.displayName = "Name is required.";
    } else if (name.length < 2) {
      errors.displayName = "Name must be at least 2 characters.";
    } else if (name.length > 50) {
      errors.displayName = "Name must be 50 characters or fewer.";
    } else if (!/^[\p{L}\s'-]+$/u.test(name)) {
      errors.displayName = "Name can only contain letters, spaces, hyphens, and apostrophes.";
    }
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = "Email is required.";
  } else if (!EMAIL_RE.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  } else if (trimmedEmail.length > 254) {
    errors.email = "Email address is too long.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (mode === "register") {
    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    } else if (password.length > 128) {
      errors.password = "Password must be 128 characters or fewer.";
    } else if (!/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.password = "Include at least one number or special character.";
    }
  }

  return errors;
}

function PasswordStrength({ password }: { password: string }) {
  const colors = useColors();
  if (!password) return null;

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score++;

  const label = score <= 1 ? "Weak" : score <= 3 ? "Fair" : "Strong";
  const barColor = score <= 1 ? "#FF4444" : score <= 3 ? "#FFD700" : "#00D4FF";
  const filledBars = Math.max(1, Math.round((score / 5) * 3));

  return (
    <View style={pwStyles.row}>
      <View style={pwStyles.bars}>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={[pwStyles.bar, { backgroundColor: i < filledBars ? barColor : colors.border }]}
          />
        ))}
      </View>
      <ThemedText style={[pwStyles.label, { color: barColor }]}>{label}</ThemedText>
    </View>
  );
}

const pwStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: -6 },
  bars: { flexDirection: "row", gap: 4, flex: 1 },
  bar: { flex: 1, height: 3, borderRadius: 2 },
  label: { fontSize: 11, fontWeight: "600", width: 40, textAlign: "right" },
});

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const clearError = useCallback((field: keyof FieldErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      delete next.form;
      return next;
    });
  }, []);

  const handleBlur = useCallback(
    (field: "displayName" | "email" | "password") => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      const fieldErrors = validateFields(mode, displayName, email, password);
      if (fieldErrors[field]) {
        setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }));
      }
    },
    [mode, displayName, email, password]
  );

  const switchMode = useCallback((next: Mode) => {
    setMode(next);
    setErrors({});
    setTouched({});
  }, []);

  const handleSubmit = async () => {
    setTouched({ displayName: true, email: true, password: true });
    const fieldErrors = validateFields(mode, displayName, email, password);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), password, displayName.trim());
      }
      router.replace("/(tabs)");
    } catch (err: any) {
      const msg: string = err.message || "Something went wrong.";
      if (msg.toLowerCase().includes("email already")) {
        setErrors({
          email: "This email is already registered.",
          form: "Already have an account? Switch to Sign In.",
        });
      } else if (msg.toLowerCase().includes("invalid email") || msg.toLowerCase().includes("password")) {
        setErrors({ form: msg });
      } else {
        setErrors({ form: msg });
      }
      setLoading(false);
    }
  };

  const inputStyle = (field: keyof FieldErrors) => [
    styles.inputBase,
    {
      backgroundColor: colors.card,
      borderColor: touched[field] && errors[field] ? "#FF4444" : colors.border,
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

          {/* Form error banner */}
          {errors.form && (
            <View style={[styles.formError, { backgroundColor: "#FF444422", borderColor: "#FF444444", borderRadius: colors.radius }]}>
              <Feather name="alert-circle" size={14} color="#FF4444" />
              <ThemedText style={{ color: "#FF4444", fontSize: 13, flex: 1 }}>{errors.form}</ThemedText>
            </View>
          )}

          {/* Form */}
          <View style={styles.form}>
            {/* Display Name */}
            {mode === "register" && (
              <View style={styles.fieldWrap}>
                <TextInput
                  value={displayName}
                  onChangeText={(v) => { setDisplayName(v); clearError("displayName"); }}
                  onBlur={() => handleBlur("displayName")}
                  placeholder="Your full name"
                  placeholderTextColor={colors.mutedForeground}
                  autoCapitalize="words"
                  autoCorrect={false}
                  maxLength={51}
                  style={inputStyle("displayName")}
                />
                {touched.displayName && errors.displayName && (
                  <ThemedText style={styles.fieldError}>{errors.displayName}</ThemedText>
                )}
              </View>
            )}

            {/* Email */}
            <View style={styles.fieldWrap}>
              <TextInput
                value={email}
                onChangeText={(v) => { setEmail(v); clearError("email"); }}
                onBlur={() => handleBlur("email")}
                placeholder="Email address"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={255}
                style={inputStyle("email")}
              />
              {touched.email && errors.email && (
                <ThemedText style={styles.fieldError}>{errors.email}</ThemedText>
              )}
            </View>

            {/* Password */}
            <View style={styles.fieldWrap}>
              <View>
                <TextInput
                  value={password}
                  onChangeText={(v) => { setPassword(v); clearError("password"); }}
                  onBlur={() => handleBlur("password")}
                  placeholder={mode === "register" ? "Password (8+ chars, 1 number/symbol)" : "Password"}
                  placeholderTextColor={colors.mutedForeground}
                  secureTextEntry={!showPassword}
                  maxLength={129}
                  style={[inputStyle("password"), { paddingRight: 48 }]}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather
                    name={showPassword ? "eye-off" : "eye"}
                    size={18}
                    color={colors.mutedForeground}
                  />
                </TouchableOpacity>
              </View>
              {mode === "register" && <PasswordStrength password={password} />}
              {touched.password && errors.password && (
                <ThemedText style={styles.fieldError}>{errors.password}</ThemedText>
              )}
            </View>

            <GlowButton
              label={mode === "login" ? "Sign In" : "Create Account"}
              variant="primary"
              loading={loading}
              onPress={handleSubmit}
              fullWidth
              size="lg"
              style={{ marginTop: 4 }}
            />

            <TouchableOpacity
              onPress={() => switchMode(mode === "login" ? "register" : "login")}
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
  logoArea: { alignItems: "center", marginBottom: 32 },
  logoBg: { width: 96, height: 96, alignItems: "center", justifyContent: "center" },
  form: { gap: 14 },
  fieldWrap: { gap: 5 },
  inputBase: { borderWidth: 1, padding: 16, fontSize: 15, height: 52 },
  fieldError: { color: "#FF4444", fontSize: 12, marginTop: 2, paddingLeft: 4 },
  formError: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    marginBottom: 4,
    borderWidth: 1,
  },
  eyeBtn: {
    position: "absolute",
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  switchRow: { flexDirection: "row", justifyContent: "center", paddingTop: 8 },
});
