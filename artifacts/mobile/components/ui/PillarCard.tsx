import React from "react";
import {
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { ThemedText } from "./ThemedText";

interface PillarCardProps {
  icon: string;
  title: string;
  subtitle: string;
  accentColor?: string;
  onPress: () => void;
}

export function PillarCard({
  icon,
  title,
  subtitle,
  accentColor,
  onPress,
}: PillarCardProps) {
  const colors = useColors();
  const accent = accentColor ?? colors.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderRadius: colors.radius + 4,
          borderWidth: 1,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.iconBg,
          { backgroundColor: accent + "22", borderRadius: colors.radius },
        ]}
      >
        <ThemedText style={{ fontSize: 32 }}>{icon}</ThemedText>
      </View>
      <View style={styles.textWrap}>
        <ThemedText
          variant="heading"
          weight="semibold"
          style={{ color: colors.foreground }}
        >
          {title}
        </ThemedText>
        <ThemedText variant="body" style={{ color: colors.mutedForeground, marginTop: 2 }}>
          {subtitle}
        </ThemedText>
      </View>
      <ThemedText style={{ color: colors.mutedForeground, fontSize: 20 }}>
        ›
      </ThemedText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 16,
    marginBottom: 12,
  },
  iconBg: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  textWrap: {
    flex: 1,
  },
});
