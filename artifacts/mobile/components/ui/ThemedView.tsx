import React from "react";
import { View, ViewProps } from "react-native";
import { useColors } from "@/hooks/useColors";

interface ThemedViewProps extends ViewProps {
  variant?: "background" | "card" | "surface" | "surfaceElevated";
}

export function ThemedView({
  style,
  variant = "background",
  ...props
}: ThemedViewProps) {
  const colors = useColors();
  const bg =
    variant === "card"
      ? colors.card
      : variant === "surface"
        ? (colors as any).surface ?? colors.card
        : variant === "surfaceElevated"
          ? (colors as any).surfaceElevated ?? colors.secondary
          : colors.background;

  return <View style={[{ backgroundColor: bg }, style]} {...props} />;
}
