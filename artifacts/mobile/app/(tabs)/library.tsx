import React, { useState } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLibraryApi, LibraryItem } from "@/hooks/useLibraryApi";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";

type SourceType = "scenario" | "ocr" | "manual" | "pdf";

const SOURCE_LABELS: Record<SourceType, { label: string; icon: string; color: string }> = {
  scenario: { label: "Scenario", icon: "📖", color: "#00D4FF" },
  ocr: { label: "Scanned", icon: "📷", color: "#A855F7" },
  manual: { label: "Manual", icon: "✍️", color: "#FFD700" },
  pdf: { label: "PDF", icon: "📄", color: "#00D4FF" },
};

type FilterType = "all" | SourceType;

export default function LibraryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { items, loading, removeItem, reload } = useLibraryApi();
  const [filter, setFilter] = useState<FilterType>("all");
  const [refreshing, setRefreshing] = useState(false);

  const filtered =
    filter === "all" ? items : items.filter((i) => i.sourceType === filter);

  const handleDelete = (id: string, title: string) => {
    Alert.alert("Remove Item", `Remove "${title}" from your library?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeItem(id) },
    ]);
  };

  const handleOpen = (item: LibraryItem) => {
    if (item.sourceType === "pdf") {
      const currentPage = item.lastPageRead ?? 1;
      const total = item.totalPages ?? 1;
      if (currentPage > total) {
        Alert.alert(
          "Book Complete",
          `You've finished all ${total} pages of "${item.title}". Would you like to restart from page 1?`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Restart",
              onPress: () =>
                router.push({
                  pathname: "/pdf-vault",
                  params: {
                    libraryId: item.id,
                    lastPageRead: "1",
                    totalPages: String(total),
                    pdfTitle: item.title,
                  },
                }),
            },
          ]
        );
        return;
      }
      router.push({
        pathname: "/pdf-vault",
        params: {
          libraryId: item.id,
          lastPageRead: String(currentPage),
          totalPages: String(total),
          pdfTitle: item.title,
        },
      });
      return;
    }
    router.push({
      pathname: "/training",
      params: {
        text: item.contentBody,
        title: item.title,
        sourceType: item.sourceType,
        libraryId: item.id,
        progress: String(item.progressPercentage),
      },
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const filters: FilterType[] = ["all", "scenario", "pdf", "ocr", "manual"];

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.headerRow}>
        <ThemedText variant="title" weight="bold">My Library</ThemedText>
        <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
          {items.length} item{items.length !== 1 ? "s" : ""}
        </ThemedText>
      </View>

      {/* Filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {filters.map((f) => {
          const active = f === filter;
          return (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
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
              <ThemedText
                variant="caption"
                weight="medium"
                style={{
                  color: active ? colors.primaryForeground : colors.mutedForeground,
                  textTransform: "capitalize",
                }}
              >
                {f === "all" ? "All" : SOURCE_LABELS[f as SourceType].label}
              </ThemedText>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {loading && !refreshing && (
          <ThemedText style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 40 }}>
            Loading…
          </ThemedText>
        )}

        {!loading && filtered.length === 0 && (
          <View style={styles.empty}>
            <ThemedText style={{ fontSize: 48 }}>📚</ThemedText>
            <ThemedText variant="heading" weight="semibold" style={{ marginTop: 16 }}>
              {filter === "all" ? "Library is empty" : `No ${filter} items yet`}
            </ThemedText>
            <ThemedText
              variant="body"
              style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}
            >
              Start training to save items here
            </ThemedText>
          </View>
        )}

        {filtered.map((item) => {
          const meta = SOURCE_LABELS[item.sourceType as SourceType] ?? SOURCE_LABELS.manual;
          const date = new Date(item.lastAccessedAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          const isPdf = item.sourceType === "pdf";
          const currentPage = item.lastPageRead ?? 1;
          const totalPages = item.totalPages ?? 1;
          const isBookDone = isPdf && currentPage > totalPages;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.8}
              onPress={() => handleOpen(item)}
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
              <View style={styles.cardTop}>
                <View style={[styles.iconDot, { backgroundColor: meta.color + "22", borderRadius: 8 }]}>
                  <ThemedText style={{ fontSize: 20 }}>{meta.icon}</ThemedText>
                </View>
                <View style={styles.cardMeta}>
                  <ThemedText
                    variant="caption"
                    weight="medium"
                    style={{ color: meta.color, textTransform: "uppercase", letterSpacing: 1 }}
                  >
                    {meta.label}
                    {isPdf && !isBookDone && ` · Page ${currentPage}/${totalPages}`}
                    {isPdf && isBookDone && " · Complete ✓"}
                  </ThemedText>
                  <ThemedText weight="semibold" numberOfLines={1} style={{ marginTop: 2 }}>
                    {item.title}
                  </ThemedText>
                </View>
                <TouchableOpacity onPress={() => handleDelete(item.id, item.title)} style={{ padding: 4 }}>
                  <Feather name="trash-2" size={16} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>

              {/* Progress bar */}
              <View style={[styles.progressBg, { backgroundColor: colors.secondary, borderRadius: 4 }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: isBookDone ? colors.primary : meta.color,
                      width: isPdf
                        ? `${Math.min(100, ((currentPage - 1) / Math.max(1, totalPages)) * 100)}%` as any
                        : `${item.progressPercentage}%` as any,
                      borderRadius: 4,
                    },
                  ]}
                />
              </View>

              <View style={styles.cardBottom}>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
                  {isPdf
                    ? isBookDone
                      ? "All pages done — tap to restart"
                      : `Tap to train page ${currentPage}`
                    : `${item.progressPercentage}% complete`}
                </ThemedText>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
                  {date}
                </ThemedText>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  filterRow: { paddingHorizontal: 20, gap: 8, paddingBottom: 16 },
  pill: { paddingHorizontal: 16, paddingVertical: 7 },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  empty: { alignItems: "center", marginTop: 80, paddingHorizontal: 40 },
  card: { padding: 16, marginBottom: 12, gap: 12 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconDot: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  cardMeta: { flex: 1 },
  progressBg: { height: 4 },
  progressFill: { height: 4 },
  cardBottom: { flexDirection: "row", justifyContent: "space-between" },
});
