import React, { useState } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import {
  SCENARIOS,
  CATEGORIES,
  CATEGORY_ICONS,
  ScenarioCategory,
} from "@/constants/scenarios";

export default function ScenariosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState<ScenarioCategory | "All">("All");

  const filtered =
    activeCategory === "All"
      ? SCENARIOS
      : SCENARIOS.filter((s) => s.category === activeCategory);

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <ThemedText variant="heading" weight="bold">
          Daily Tutor
        </ThemedText>
        <View style={{ width: 36 }} />
      </View>

      {/* Category pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {(["All", ...CATEGORIES] as (ScenarioCategory | "All")[]).map((cat) => {
          const active = cat === activeCategory;
          const icon = cat === "All" ? "🌐" : CATEGORY_ICONS[cat as ScenarioCategory];
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setActiveCategory(cat)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? colors.primary : colors.card,
                  borderColor: active ? colors.primary : colors.border,
                  borderWidth: 1,
                  borderRadius: 20,
                },
              ]}
            >
              <ThemedText style={{ fontSize: 14 }}>{icon}</ThemedText>
              <ThemedText
                variant="caption"
                weight="medium"
                style={{ color: active ? colors.primaryForeground : colors.mutedForeground }}
              >
                {cat}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <ThemedText
          variant="caption"
          style={{ color: colors.mutedForeground, marginBottom: 12 }}
        >
          {filtered.length} scenario{filtered.length !== 1 ? "s" : ""}
        </ThemedText>

        {filtered.map((scenario) => (
          <TouchableOpacity
            key={scenario.id}
            activeOpacity={0.8}
            onPress={() =>
              router.push({
                pathname: "/training",
                params: {
                  text: scenario.text,
                  title: scenario.title,
                  sourceType: "scenario",
                  scenarioId: scenario.id,
                },
              })
            }
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderRadius: colors.radius + 4,
                borderColor: colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <View style={styles.cardRow}>
              <View
                style={[
                  styles.iconBg,
                  { backgroundColor: colors.primary + "22", borderRadius: 10 },
                ]}
              >
                <ThemedText style={{ fontSize: 24 }}>{scenario.icon}</ThemedText>
              </View>
              <View style={styles.cardText}>
                <ThemedText
                  variant="caption"
                  weight="medium"
                  style={{ color: colors.primary, textTransform: "uppercase", letterSpacing: 1 }}
                >
                  {scenario.category}
                </ThemedText>
                <ThemedText weight="semibold" style={{ marginTop: 2 }}>
                  {scenario.title}
                </ThemedText>
                <ThemedText
                  variant="caption"
                  style={{ color: colors.mutedForeground, marginTop: 4 }}
                  numberOfLines={2}
                >
                  {scenario.text}
                </ThemedText>
              </View>
              <Feather name="chevron-right" size={20} color={colors.mutedForeground} />
            </View>
          </TouchableOpacity>
        ))}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  filterRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 16 },
  pill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 7, gap: 6 },
  scroll: { paddingHorizontal: 20 },
  card: { padding: 16, marginBottom: 10 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  iconBg: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  cardText: { flex: 1 },
});
