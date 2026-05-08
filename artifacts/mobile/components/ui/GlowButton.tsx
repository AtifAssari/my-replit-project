import React, { useRef } from "react";
import {
  TouchableOpacity,
  TouchableOpacityProps,
  StyleSheet,
  ActivityIndicator,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { ThemedText } from "./ThemedText";

interface GlowButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: "primary" | "secondary" | "accent" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  icon?: string;
  fullWidth?: boolean;
}

export function GlowButton({
  label,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  fullWidth = false,
  onPress,
  style,
  disabled,
  ...props
}: GlowButtonProps) {
  const colors = useColors();

  const bg =
    variant === "primary"
      ? colors.primary
      : variant === "accent"
        ? colors.accent
        : variant === "danger"
          ? colors.destructive
          : variant === "ghost"
            ? "transparent"
            : colors.secondary;

  const fg =
    variant === "primary"
      ? colors.primaryForeground
      : variant === "accent"
        ? colors.accentForeground
        : variant === "ghost"
          ? colors.primary
          : colors.foreground;

  const height = size === "lg" ? 56 : size === "sm" ? 36 : 46;
  const px = size === "lg" ? 28 : size === "sm" ? 14 : 20;
  const fontSize = size === "lg" ? 16 : size === "sm" ? 13 : 15;

  const handlePress = (e: any) => {
    if (disabled || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.(e);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        {
          backgroundColor: bg,
          borderRadius: colors.radius,
          height,
          paddingHorizontal: px,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.5 : 1,
          ...(variant === "ghost"
            ? { borderWidth: 1, borderColor: colors.primary }
            : {}),
          ...(fullWidth ? { width: "100%" } : { alignSelf: "flex-start" }),
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon && (
            <ThemedText style={{ fontSize: fontSize + 2, color: fg }}>
              {icon}
            </ThemedText>
          )}
          <ThemedText
            style={{
              color: fg,
              fontSize,
              fontFamily: "Inter_600SemiBold",
            }}
          >
            {label}
          </ThemedText>
        </>
      )}
    </TouchableOpacity>
  );
}
