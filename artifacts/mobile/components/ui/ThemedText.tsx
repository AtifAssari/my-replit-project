import React from "react";
import { Text, TextProps, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";

interface ThemedTextProps extends TextProps {
  variant?: "title" | "heading" | "body" | "caption" | "muted" | "accent" | "primary";
  weight?: "regular" | "medium" | "semibold" | "bold";
}

export function ThemedText({
  style,
  variant = "body",
  weight = "regular",
  ...props
}: ThemedTextProps) {
  const colors = useColors();

  const color =
    variant === "muted"
      ? colors.mutedForeground
      : variant === "accent"
        ? colors.accent
        : variant === "primary"
          ? colors.primary
          : colors.foreground;

  const fontSize =
    variant === "title"
      ? 28
      : variant === "heading"
        ? 20
        : variant === "caption"
          ? 12
          : 15;

  const fontFamily =
    weight === "bold"
      ? "Inter_700Bold"
      : weight === "semibold"
        ? "Inter_600SemiBold"
        : weight === "medium"
          ? "Inter_500Medium"
          : "Inter_400Regular";

  return (
    <Text
      style={[
        { color, fontSize, fontFamily, lineHeight: fontSize * 1.5 },
        style,
      ]}
      {...props}
    />
  );
}
