import React from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { useLibraryApi } from "@/hooks/useLibraryApi";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { PillarCard } from "@/components/ui/PillarCard";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { getLastAccessed } = useLibraryApi();
  const lastItem = getLastAccessed();

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <ThemedText
              variant="caption"
              weight="medium"
              style={{ color: colors.primary, letterSpacing: 2, textTransform: "uppercase" }}
            >
              ProNounce
            </ThemedText>
            <ThemedText variant="title" weight="bold" style={{ marginTop: 4 }}>
              {user?.displayName ? `Hey, ${user.displayName.split(" ")[0]}` : "Your Voice."}
              {"\n"}
              <ThemedText variant="title" weight="bold" style={{ color: colors.primary }}>
                Perfected.
              </ThemedText>
            </ThemedText>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/voice-clone")}
            style={[styles.badge, { backgroundColor: user?.elevenLabsVoiceId ? colors.primary + "33" : colors.card, borderRadius: 20, borderWidth: 1, borderColor: user?.elevenLabsVoiceId ? colors.primary + "66" : colors.border }]}
            onLongPress={logout}
          >
            <ThemedText style={{ fontSize: 26 }}>
              {user?.elevenLabsVoiceId ? "🎤" : "🎙️"}
            </ThemedText>
          </TouchableOpacity>
        </View>

        {/* Continue Learning Banner */}
        {lastItem && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              router.push({
                pathname: "/training",
                params: {
                  text: lastItem.contentBody,
                  title: lastItem.title,
                  sourceType: lastItem.sourceType,
                  libraryId: lastItem.id,
                  progress: String(lastItem.progressPercentage),
                },
              })
            }
          >
            <LinearGradient
              colors={[colors.primary + "33", colors.primary + "11"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.continueBanner,
                { borderRadius: colors.radius + 4, borderColor: colors.primary + "44", borderWidth: 1 },
              ]}
            >
              <View style={styles.continueLeft}>
                <ThemedText variant="caption" style={{ color: colors.primary, letterSpacing: 1, textTransform: "uppercase" }}>
                  Continue Learning
                </ThemedText>
                <ThemedText weight="semibold" style={{ marginTop: 4 }} numberOfLines={1}>
                  {lastItem.title}
                </ThemedText>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 4 }}>
                  {lastItem.progressPercentage}% complete
                </ThemedText>
              </View>
              <ThemedText style={{ fontSize: 24 }}>▶</ThemedText>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Section Title */}
        <ThemedText
          variant="caption"
          weight="medium"
          style={[styles.sectionLabel, { color: colors.mutedForeground, letterSpacing: 1.5, textTransform: "uppercase" }]}
        >
          Training Sources
        </ThemedText>

        {/* 4 Pillars */}
        <PillarCard
          icon="📖"
          title="Daily Tutor"
          subtitle="150 real-life scenarios across 10 categories"
          accentColor={colors.primary}
          onPress={() => router.push("/scenarios")}
        />
        <PillarCard
          icon="📄"
          title="PDF Vault"
          subtitle="Upload a PDF and train page by page"
          accentColor={colors.accent as string}
          onPress={() => router.push("/pdf-vault")}
        />
        <PillarCard
          icon="📷"
          title="Vision Scanner"
          subtitle="Photograph any text and train from it"
          accentColor="#A855F7"
          onPress={() => router.push("/scanner")}
        />
        <PillarCard
          icon="✍️"
          title="Personal Vault"
          subtitle="Paste text or enter manually"
          accentColor="#FFD700"
          onPress={() => router.push("/vault")}
        />

        {/* Stats row */}
        <View style={[styles.statsRow, { marginTop: 8 }]}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push("/scenarios")}
            style={[styles.statCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}
          >
            <ThemedText variant="title" weight="bold" style={{ color: colors.primary }}>150</ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>Scenarios</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push("/voice-clone")}
            style={[styles.statCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}
          >
            <ThemedText variant="title" weight="bold" style={{ color: colors.accent as string }}>S2S</ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>ElevenLabs AI</ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push("/pdf-vault")}
            style={[styles.statCard, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}
          >
            <ThemedText variant="title" weight="bold" style={{ color: "#A855F7" }}>PDF</ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>Page Picker</ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
  },
  badge: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  continueBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    marginBottom: 24,
    gap: 12,
  },
  continueLeft: { flex: 1 },
  sectionLabel: { marginBottom: 14 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    gap: 4,
  },
});
