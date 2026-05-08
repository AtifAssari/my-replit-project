import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLibrary } from "@/hooks/useLibrary";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

function suggestTitle(text: string): string {
  const words = text.trim().split(/\s+/).slice(0, 6).join(" ");
  return words.length > 0 ? words + (text.trim().split(/\s+/).length > 6 ? "…" : "") : "My Text";
}

export default function VaultScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addItem } = useLibrary();

  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const handleTextChange = (val: string) => {
    setText(val);
    if (!title || title === suggestTitle(text)) {
      setTitle(suggestTitle(val));
    }
  };

  const saveAndTrain = async () => {
    if (!text.trim()) {
      Alert.alert("Empty", "Please enter some text first.");
      return;
    }
    setSaving(true);
    try {
      const finalTitle = title.trim() || suggestTitle(text);
      const item = await addItem({
        title: finalTitle,
        sourceType: "manual",
        contentBody: text.trim(),
        progressPercentage: 0,
      });
      router.replace({
        pathname: "/training",
        params: {
          text: item.contentBody,
          title: item.title,
          sourceType: "manual",
          libraryId: item.id,
          progress: "0",
        },
      });
    } catch {
      Alert.alert("Error", "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <ThemedText variant="heading" weight="bold">Personal Vault</ThemedText>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ThemedText
          variant="caption"
          style={{ color: colors.mutedForeground, marginBottom: 20, lineHeight: 20 }}
        >
          Paste any text from the web, a book, or type your own. It will be saved to your library as a permanent training asset.
        </ThemedText>

        {/* Title field */}
        <ThemedText
          variant="caption"
          weight="medium"
          style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 8 }}
        >
          Title
        </ThemedText>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Auto-suggested from text…"
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.titleInput,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
              color: colors.foreground,
              fontFamily: "Inter_500Medium",
              fontSize: 15,
            },
          ]}
        />

        {/* Text area */}
        <View style={styles.textLabelRow}>
          <ThemedText
            variant="caption"
            weight="medium"
            style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase" }}
          >
            Text
          </ThemedText>
          <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
            {wordCount} word{wordCount !== 1 ? "s" : ""}
          </ThemedText>
        </View>

        <TextInput
          value={text}
          onChangeText={handleTextChange}
          multiline
          placeholder="Paste or type your training text here…"
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.textArea,
            {
              backgroundColor: colors.card,
              borderColor: text.length > 0 ? colors.accent as string : colors.border,
              borderRadius: colors.radius,
              color: colors.foreground,
              fontFamily: "Inter_400Regular",
              fontSize: 15,
              lineHeight: 24,
            },
          ]}
          textAlignVertical="top"
        />

        {wordCount > 0 && (
          <View
            style={[
              styles.infoBox,
              { backgroundColor: colors.primary + "11", borderColor: colors.primary + "33", borderRadius: colors.radius },
            ]}
          >
            <ThemedText variant="caption" style={{ color: colors.primary }}>
              ✦ {Math.ceil(wordCount / 40)} training block{Math.ceil(wordCount / 40) !== 1 ? "s" : ""} · approximately {Math.ceil(wordCount / 40)} recording session{Math.ceil(wordCount / 40) !== 1 ? "s" : ""}
            </ThemedText>
          </View>
        )}

        <GlowButton
          label="Save & Train"
          icon="🎙️"
          variant="accent"
          loading={saving}
          onPress={saveAndTrain}
          fullWidth
          size="lg"
          style={{ marginTop: 20 }}
        />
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
  scroll: { paddingHorizontal: 20 },
  titleInput: { borderWidth: 1, padding: 14, marginBottom: 20, height: 48 },
  textLabelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  textArea: { borderWidth: 1, padding: 16, minHeight: 200 },
  infoBox: { borderWidth: 1, padding: 12, marginTop: 12 },
});
