import React, { useState } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import {
  SCENARIOS,
  CATEGORIES,
  CATEGORY_ICONS,
  ScenarioCategory,
} from "@/constants/scenarios";

const SCREEN_WIDTH = Dimensions.get("window").width;
const CARD_GAP = 10;
const CARD_PADDING = 20;
const CARD_WIDTH = (SCREEN_WIDTH - CARD_PADDING * 2 - CARD_GAP) / 2;

type Scenario = (typeof SCENARIOS)[0];

function ScenarioGridCard({
  item,
  accentColor,
  onPress,
}: {
  item: Scenario;
  accentColor: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={[
        styles.gridCard,
        {
          width: CARD_WIDTH,
          backgroundColor: colors.card,
          borderRadius: colors.radius + 4,
          borderColor: colors.border,
          borderWidth: 1,
        },
      ]}
    >
      <LinearGradient
        colors={[accentColor + "22", "transparent"]}
        style={[styles.gridCardGradient, { borderRadius: colors.radius + 4 }]}
      >
        <ThemedText style={{ fontSize: 32, marginBottom: 8 }}>
          {CATEGORY_ICONS[item.category]}
        </ThemedText>
        <ThemedText
          variant="caption"
          weight="medium"
          style={{ color: accentColor, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 6 }}
          numberOfLines={1}
        >
          {item.category}
        </ThemedText>
        <ThemedText
          weight="semibold"
          numberOfLines={2}
          style={{ fontSize: 13, lineHeight: 18, color: colors.foreground }}
        >
          {item.title}
        </ThemedText>
        <View style={styles.gridCardFooter}>
          <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
            {item.text.split(/\s+/).length} words
          </ThemedText>
          <Feather name="play-circle" size={14} color={accentColor} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

export default function ScenariosScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState<ScenarioCategory | "All">("All");

  const filtered =
    activeCategory === "All"
      ? SCENARIOS
      : SCENARIOS.filter((s) => s.category === activeCategory);

  const categoryColors: Record<string, string> = {
    All: colors.primary,
    "Job Interview": colors.primary,
    "Customer Service": "#10B981",
    "Medical Appointment": "#F59E0B",
    "Airport / Travel": "#3B82F6",
    "Phone Call": "#A855F7",
    "Social Situation": "#EC4899",
    Restaurant: "#F97316",
    Education: "#06B6D4",
    Business: "#8B5CF6",
    Shopping: "#14B8A6",
  };

  const getAccentColor = (category: string) =>
    categoryColors[category] ?? colors.primary;

  const handleStart = (item: Scenario) => {
    router.push({
      pathname: "/training",
      params: {
        text: item.text,
        title: item.title,
        sourceType: "scenario",
        progress: "0",
      },
    });
  };

  const renderItem = ({ item, index }: { item: Scenario; index: number }) => (
    <View style={index % 2 === 0 ? { marginRight: CARD_GAP / 2 } : { marginLeft: CARD_GAP / 2 }}>
      <ScenarioGridCard
        item={item}
        accentColor={getAccentColor(item.category)}
        onPress={() => handleStart(item)}
      />
    </View>
  );

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View>
          <ThemedText variant="heading" weight="bold">Daily Tutor</ThemedText>
          <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
            {filtered.length} scenario{filtered.length !== 1 ? "s" : ""}
          </ThemedText>
        </View>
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
          const accentColor = getAccentColor(cat);
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setActiveCategory(cat)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? accentColor : colors.card,
                  borderColor: active ? accentColor : colors.border,
                  borderWidth: 1,
                  borderRadius: 20,
                },
              ]}
            >
              <ThemedText style={{ fontSize: 14, marginRight: 5 }}>{icon}</ThemedText>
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

      {/* Grid */}
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      />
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
  filterRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 14 },
  pill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 7 },
  grid: { paddingHorizontal: CARD_PADDING, paddingTop: 8 },
  gridCard: { marginBottom: CARD_GAP },
  gridCardGradient: { padding: 14, minHeight: 150 },
  gridCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
});
