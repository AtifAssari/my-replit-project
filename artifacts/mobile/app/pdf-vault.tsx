import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { useLibraryApi } from "@/hooks/useLibraryApi";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

type Stage = "pick" | "uploading" | "auto-extracting" | "done-upload" | "extracting";

export default function PdfVaultScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const { reload, updateProgress } = useLibraryApi();

  // Params passed from library when opening an existing PDF item
  const params = useLocalSearchParams<{
    libraryId?: string;
    lastPageRead?: string;
    totalPages?: string;
    pdfTitle?: string;
  }>();

  const fromLibrary = !!params.libraryId;
  const libraryItemId = params.libraryId ?? null;
  const initialPage = parseInt(params.lastPageRead ?? "1", 10) || 1;
  const totalPagesFromLib = parseInt(params.totalPages ?? "1", 10) || 1;
  const titleFromLib = params.pdfTitle ?? "";

  const [stage, setStage] = useState<Stage>(fromLibrary ? "auto-extracting" : "pick");
  const [pdfName, setPdfName] = useState(titleFromLib);
  const [totalPages, setTotalPages] = useState(totalPagesFromLib);
  const [currentLibraryItemId, setCurrentLibraryItemId] = useState<string | null>(libraryItemId);

  // When opened from library: auto-extract immediately
  useEffect(() => {
    if (fromLibrary && libraryItemId) {
      autoExtractAndTrain(libraryItemId, initialPage, totalPagesFromLib, titleFromLib);
    }
  }, []);

  const autoExtractAndTrain = async (
    libId: string,
    page: number,
    total: number,
    title: string
  ) => {
    setStage("auto-extracting");
    try {
      const resp = await fetch(`${API_BASE}/pdf/${libId}/page/${page}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error("Failed to extract page");
      const data = await resp.json();
      const text = data.text || "";

      if (!text.trim()) {
        Alert.alert(
          "Empty Page",
          `Page ${page} appears to be empty (image-only or blank). Moving to next page.`,
          [
            {
              text: "OK",
              onPress: () => {
                if (page < total) {
                  // Advance and try next page
                  updateProgress(libId, Math.round((page / total) * 100), { lastPageRead: page + 1 });
                  autoExtractAndTrain(libId, page + 1, total, title);
                } else {
                  Alert.alert("Book Complete", "You've reached the last page of this book.");
                  router.back();
                }
              },
            },
          ]
        );
        return;
      }

      // Advance lastPageRead to next page before navigating
      const nextPage = page + 1;
      const progressPct = Math.min(100, Math.round((page / total) * 100));
      await updateProgress(libId, progressPct, { lastPageRead: nextPage });
      reload();

      router.replace({
        pathname: "/training",
        params: {
          text,
          title: `${title} — Page ${page}`,
          sourceType: "pdf",
          libraryId: libId,
          progress: String(progressPct),
        },
      });
    } catch (err: any) {
      Alert.alert("Error", err.message || "Could not extract page.");
      router.back();
    }
  };

  const pickAndUpload = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const name = asset.name.replace(/\.pdf$/i, "");
    setPdfName(name);
    setStage("uploading");

    try {
      const formData = new FormData();
      formData.append("pdf", { uri: asset.uri, type: "application/pdf", name: asset.name } as any);
      formData.append("title", name);

      const resp = await fetch(`${API_BASE}/pdf/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || "Upload failed");
      }

      const data = await resp.json();
      const libId = data.id as string;
      const total = (data.totalPages as number) || 1;

      setCurrentLibraryItemId(libId);
      setTotalPages(total);
      reload();

      // Immediately extract page 1 and go to training
      setStage("extracting");
      await autoExtractAndTrain(libId, 1, total, name);
    } catch (err: any) {
      Alert.alert("Upload Failed", err.message);
      setStage("pick");
    }
  };

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <ThemedText variant="heading" weight="bold">PDF Vault</ThemedText>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Auto-extracting (from library) */}
        {(stage === "auto-extracting" || stage === "extracting") && (
          <View style={styles.centerBox}>
            <ActivityIndicator color={colors.primary} size="large" />
            <ThemedText
              variant="heading"
              weight="semibold"
              style={{ marginTop: 24, textAlign: "center" }}
            >
              {stage === "auto-extracting"
                ? `Opening page ${initialPage}…`
                : "Extracting first page…"}
            </ThemedText>
            <ThemedText
              variant="caption"
              style={{ color: colors.mutedForeground, marginTop: 8, textAlign: "center" }}
            >
              {pdfName ? `"${pdfName}"` : "Preparing your training session"}
            </ThemedText>
          </View>
        )}

        {/* Uploading */}
        {stage === "uploading" && (
          <View style={styles.centerBox}>
            <ActivityIndicator color={colors.accent as string} size="large" />
            <ThemedText
              variant="heading"
              weight="semibold"
              style={{ color: colors.accent as string, marginTop: 24 }}
            >
              Uploading "{pdfName}"…
            </ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 8 }}>
              Counting pages & saving to your library
            </ThemedText>
          </View>
        )}

        {/* Pick stage (fresh upload) */}
        {stage === "pick" && (
          <View style={styles.pickArea}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={pickAndUpload}
              style={[
                styles.dropZone,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.accent as string,
                  borderRadius: colors.radius + 4,
                },
              ]}
            >
              <ThemedText style={{ fontSize: 52 }}>📄</ThemedText>
              <ThemedText variant="heading" weight="semibold" style={{ marginTop: 16 }}>
                Select a PDF
              </ThemedText>
              <ThemedText
                variant="body"
                style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}
              >
                Tap to browse your files.{"\n"}We train one page at a time —{"\n"}your progress is saved automatically.
              </ThemedText>
            </TouchableOpacity>

            <View style={[styles.howBox, { backgroundColor: colors.card, borderRadius: colors.radius, borderColor: colors.border, borderWidth: 1 }]}>
              <ThemedText weight="semibold" style={{ marginBottom: 10 }}>How PDF training works</ThemedText>
              {[
                { icon: "📤", text: "Upload your PDF — stored in your library" },
                { icon: "📖", text: "Each session = one page, extracted automatically" },
                { icon: "🎙️", text: "Record your reading, get AI accent correction" },
                { icon: "➡️", text: "Next session continues from the next page" },
              ].map((item, i) => (
                <View key={i} style={styles.howRow}>
                  <ThemedText style={{ fontSize: 18 }}>{item.icon}</ThemedText>
                  <ThemedText style={{ color: colors.mutedForeground, flex: 1, lineHeight: 20 }}>{item.text}</ThemedText>
                </View>
              ))}
            </View>
          </View>
        )}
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
  centerBox: { alignItems: "center", paddingVertical: 80 },
  pickArea: { paddingTop: 24, gap: 24 },
  dropZone: {
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    minHeight: 240,
  },
  howBox: { padding: 18, gap: 12 },
  howRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
});
