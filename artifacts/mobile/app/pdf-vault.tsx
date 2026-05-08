import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/hooks/useAuth";
import { useLibraryApi } from "@/hooks/useLibraryApi";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

type Stage = "pick" | "uploading" | "page-picker" | "extracting";

export default function PdfVaultScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const { reload } = useLibraryApi();

  const [stage, setStage] = useState<Stage>("pick");
  const [pdfName, setPdfName] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [libraryItemId, setLibraryItemId] = useState<string | null>(null);
  const [lastPageRead, setLastPageRead] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [extractedText, setExtractedText] = useState("");

  const pickAndUpload = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPdfName(asset.name.replace(/\.pdf$/i, ""));
    setStage("uploading");

    try {
      const formData = new FormData();
      formData.append("pdf", {
        uri: asset.uri,
        type: "application/pdf",
        name: asset.name,
      } as any);
      formData.append("title", asset.name.replace(/\.pdf$/i, ""));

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
      setLibraryItemId(data.id);
      setTotalPages(data.totalPages || 1);
      setLastPageRead(data.lastPageRead || 1);
      setPageInput(String(data.lastPageRead || 1));
      setStage("page-picker");
      reload();
    } catch (err: any) {
      Alert.alert("Upload Failed", err.message);
      setStage("pick");
    }
  };

  const extractPage = async () => {
    if (!libraryItemId) return;
    const page = Math.max(1, Math.min(totalPages, parseInt(pageInput, 10) || 1));
    setStage("extracting");
    try {
      const resp = await fetch(`${API_BASE}/pdf/${libraryItemId}/page/${page}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error("Failed to extract page");
      const data = await resp.json();
      setExtractedText(data.text || "");
      setLastPageRead(page);
      setStage("page-picker");
    } catch (err: any) {
      Alert.alert("Error", err.message);
      setStage("page-picker");
    }
  };

  const trainFromPage = () => {
    if (!extractedText.trim()) {
      Alert.alert("Empty page", "No text was extracted from this page.");
      return;
    }
    router.replace({
      pathname: "/training",
      params: {
        text: extractedText,
        title: `${pdfName} — Page ${lastPageRead}`,
        sourceType: "pdf",
        libraryId: libraryItemId ?? undefined,
        progress: "0",
      },
    });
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
        {/* Stage: Pick */}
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
                Tap to browse your files.{"\n"}We'll extract one page at a time.
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Stage: Uploading */}
        {stage === "uploading" && (
          <View style={styles.centerBox}>
            <ActivityIndicator color={colors.accent as string} size="large" />
            <ThemedText style={{ color: colors.accent as string, marginTop: 20 }} weight="semibold">
              Uploading "{pdfName}"…
            </ThemedText>
            <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 8 }}>
              Counting pages & saving to your library
            </ThemedText>
          </View>
        )}

        {/* Stage: Page Picker */}
        {stage === "page-picker" && (
          <View>
            <View
              style={[
                styles.pdfInfoCard,
                { backgroundColor: colors.card, borderRadius: colors.radius + 4, borderColor: colors.accent as string, borderWidth: 1 },
              ]}
            >
              <ThemedText style={{ fontSize: 36 }}>📄</ThemedText>
              <View style={{ flex: 1 }}>
                <ThemedText weight="semibold" numberOfLines={2}>{pdfName}</ThemedText>
                <ThemedText variant="caption" style={{ color: colors.mutedForeground, marginTop: 4 }}>
                  {totalPages} page{totalPages !== 1 ? "s" : ""} · last read: page {lastPageRead}
                </ThemedText>
              </View>
            </View>

            <ThemedText
              variant="caption"
              weight="medium"
              style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase", marginTop: 24, marginBottom: 12 }}
            >
              Choose a page to train
            </ThemedText>

            {/* Page picker controls */}
            <View style={styles.pageRow}>
              <TouchableOpacity
                onPress={() => setPageInput(String(Math.max(1, parseInt(pageInput || "1", 10) - 1)))}
                style={[styles.pageArrow, { backgroundColor: colors.card, borderRadius: colors.radius }]}
              >
                <ThemedText style={{ fontSize: 22 }}>‹</ThemedText>
              </TouchableOpacity>

              <View style={[styles.pageInputWrap, { backgroundColor: colors.card, borderColor: colors.accent as string, borderRadius: colors.radius }]}>
                <TextInput
                  value={pageInput}
                  onChangeText={(v) => setPageInput(v.replace(/[^0-9]/g, ""))}
                  keyboardType="numeric"
                  style={{
                    color: colors.foreground,
                    fontFamily: "Inter_700Bold",
                    fontSize: 28,
                    textAlign: "center",
                    width: 80,
                  }}
                />
                <ThemedText variant="caption" style={{ color: colors.mutedForeground }}>
                  of {totalPages}
                </ThemedText>
              </View>

              <TouchableOpacity
                onPress={() => setPageInput(String(Math.min(totalPages, parseInt(pageInput || "1", 10) + 1)))}
                style={[styles.pageArrow, { backgroundColor: colors.card, borderRadius: colors.radius }]}
              >
                <ThemedText style={{ fontSize: 22 }}>›</ThemedText>
              </TouchableOpacity>
            </View>

            {/* Page scrubber */}
            <View style={[styles.scrubBar, { backgroundColor: colors.secondary, borderRadius: 4 }]}>
              <View
                style={[
                  styles.scrubFill,
                  {
                    backgroundColor: colors.accent as string,
                    width: `${((parseInt(pageInput || "1", 10) - 1) / Math.max(1, totalPages - 1)) * 100}%` as any,
                    borderRadius: 4,
                  },
                ]}
              />
            </View>

            <GlowButton
              label="Extract This Page"
              icon="📖"
              variant="accent"
              onPress={extractPage}
              fullWidth
              size="lg"
              style={{ marginTop: 24 }}
            />

            {extractedText.length > 0 && (
              <View style={{ marginTop: 24 }}>
                <ThemedText
                  variant="caption"
                  weight="medium"
                  style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 10 }}
                >
                  Extracted text — page {lastPageRead}
                </ThemedText>
                <View
                  style={[
                    styles.textPreview,
                    { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
                  ]}
                >
                  <ThemedText
                    style={{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 }}
                    numberOfLines={8}
                  >
                    {extractedText}
                  </ThemedText>
                </View>
                <GlowButton
                  label="Train From This Page"
                  icon="🎙️"
                  variant="primary"
                  onPress={trainFromPage}
                  fullWidth
                  size="lg"
                  style={{ marginTop: 14 }}
                />
              </View>
            )}
          </View>
        )}

        {/* Stage: Extracting */}
        {stage === "extracting" && (
          <View style={styles.centerBox}>
            <ActivityIndicator color={colors.primary} size="large" />
            <ThemedText style={{ color: colors.primary, marginTop: 20 }} weight="semibold">
              Extracting page {pageInput}…
            </ThemedText>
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
  pickArea: { paddingTop: 24 },
  dropZone: {
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    minHeight: 240,
  },
  centerBox: { alignItems: "center", paddingVertical: 80 },
  pdfInfoCard: { flexDirection: "row", alignItems: "center", padding: 18, gap: 16 },
  pageRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 },
  pageArrow: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  pageInputWrap: {
    alignItems: "center",
    padding: 12,
    borderWidth: 2,
    minWidth: 110,
  },
  scrubBar: { height: 6, marginTop: 20 },
  scrubFill: { height: 6 },
  textPreview: { padding: 16, borderWidth: 1, minHeight: 120 },
});
