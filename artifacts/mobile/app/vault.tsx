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
import { useLibraryApi } from "@/hooks/useLibraryApi";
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
  const { addItem } = useLibraryApi();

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
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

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
        <ThemedText variant="body" style={{ color: colors.mutedForeground, marginBottom: 20 }}>
          Paste any text — a speech, article, email, or script — and transform your pronunciation word by word.
        </ThemedText>

        {/* Title */}
        <ThemedText
          variant="caption"
          weight="medium"
          style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 8 }}
        >
          Session title
        </ThemedText>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Auto-generated from your text…"
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.titleInput,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
              color: colors.foreground,
              fontFamily: "Inter_400Regular",
            },
          ]}
        />

        {/* Body */}
        <ThemedText
          variant="caption"
          weight="medium"
          style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 8, marginTop: 20 }}
        >
          Your text
        </ThemedText>
        <TextInput
          value={text}
          onChangeText={handleTextChange}
          placeholder="Paste or type here…"
          placeholderTextColor={colors.mutedForeground}
          multiline
          textAlignVertical="top"
          style={[
            styles.bodyInput,
            {
              backgroundColor: colors.card,
              borderColor: text.length > 0 ? colors.primary + "66" : colors.border,
              borderRadius: colors.radius,
              color: colors.foreground,
              fontFamily: "Inter_400Regular",
            },
          ]}
        />

        <View style={styles.hint}>
          <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
            {text.split(/\s+/).filter(Boolean).length} words
          </ThemedText>
          {text.length > 0 && (
            <TouchableOpacity onPress={() => { setText(""); setTitle(""); }}>
              <ThemedText variant="caption" style={{ color: colors.destructive }}>Clear</ThemedText>
            </TouchableOpacity>
          )}
        </View>

        <GlowButton
          label={saving ? "Saving…" : "Save & Train"}
          icon="🎙️"
          variant="primary"
          onPress={saveAndTrain}
          fullWidth
          size="lg"
          loading={saving}
          style={{ marginTop: 24 }}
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
  titleInput: { borderWidth: 1, padding: 14, fontSize: 15, height: 48 },
  bodyInput: { borderWidth: 1, padding: 16, fontSize: 15, minHeight: 220, lineHeight: 24 },
  hint: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
});
