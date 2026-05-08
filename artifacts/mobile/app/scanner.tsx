import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  ActivityIndicator,
  Image,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLibraryApi } from "@/hooks/useLibraryApi";
import { ThemedText } from "@/components/ui/ThemedText";
import { ThemedView } from "@/components/ui/ThemedView";
import { GlowButton } from "@/components/ui/GlowButton";

const API_BASE = `https://${process.env.EXPO_PUBLIC_DOMAIN}/api`;

export default function ScannerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { addItem } = useLibraryApi();

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>("image/jpeg");
  const [extractedText, setExtractedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const pickImage = async (fromCamera: boolean) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted) {
      Alert.alert("Permission required", "Please grant permission to continue.");
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          quality: 0.85,
          base64: false,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 0.85,
          base64: false,
        });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setImageUri(asset.uri);
    setImageMime(asset.mimeType || "image/jpeg");
    setExtractedText("");
  };

  const extractText = async () => {
    if (!imageUri) return;
    setLoading(true);
    try {
      const formData = new FormData();

      if (Platform.OS === "web") {
        // On web, imageUri is a blob: or data: URL — fetch it to get a real Blob
        const blobResp = await fetch(imageUri);
        const blob = await blobResp.blob();
        formData.append("image", blob, "scan.jpg");
      } else {
        // React Native native — use the { uri, type, name } pattern
        formData.append("image", { uri: imageUri, type: imageMime, name: "scan.jpg" } as any);
      }

      const resp = await fetch(`${API_BASE}/ocr/extract`, {
        method: "POST",
        body: formData,
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || "OCR failed");
      }
      const data = await resp.json();
      setExtractedText(data.text || "");
    } catch (err: any) {
      Alert.alert("Error", err.message || "Failed to extract text. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const saveAndTrain = async () => {
    if (!extractedText.trim()) return;
    setSaving(true);
    try {
      const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const item = await addItem({
        title: `Scanned Text — ${today}`,
        sourceType: "ocr",
        contentBody: extractedText.trim(),
      });
      router.replace({
        pathname: "/training",
        params: {
          text: item.contentBody,
          title: item.title,
          sourceType: "ocr",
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

  return (
    <ThemedView style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <ThemedText variant="heading" weight="bold">Vision Scanner</ThemedText>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Image pick area */}
        <View
          style={[
            styles.imageBox,
            {
              backgroundColor: colors.card,
              borderColor: imageUri ? "#A855F7" : colors.border,
              borderWidth: 2,
              borderStyle: imageUri ? "solid" : "dashed",
              borderRadius: colors.radius + 4,
            },
          ]}
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
          ) : (
            <View style={styles.placeholder}>
              <ThemedText style={{ fontSize: 52 }}>📷</ThemedText>
              <ThemedText variant="body" style={{ color: colors.mutedForeground, marginTop: 12, textAlign: "center" }}>
                Take a photo or upload from gallery
              </ThemedText>
            </View>
          )}
        </View>

        <View style={styles.btnRow}>
          <GlowButton
            label="Camera"
            icon="📷"
            variant="secondary"
            onPress={() => pickImage(true)}
            style={{ flex: 1 }}
            fullWidth
          />
          <GlowButton
            label="Gallery"
            icon="🖼️"
            variant="secondary"
            onPress={() => pickImage(false)}
            style={{ flex: 1 }}
            fullWidth
          />
        </View>

        {imageUri && !extractedText && (
          <GlowButton
            label="Extract Text"
            icon="✨"
            variant="primary"
            loading={loading}
            onPress={extractText}
            fullWidth
            size="lg"
            style={{ marginTop: 8 }}
          />
        )}

        {loading && (
          <View style={styles.processingRow}>
            <ActivityIndicator color="#A855F7" />
            <ThemedText variant="caption" style={{ color: "#A855F7", marginLeft: 10 }}>
              Gemini Vision is reading your image…
            </ThemedText>
          </View>
        )}

        {extractedText.length > 0 && (
          <View style={{ marginTop: 20 }}>
            <ThemedText
              variant="caption"
              weight="medium"
              style={{ color: colors.mutedForeground, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 10 }}
            >
              Extracted Text — review & edit
            </ThemedText>
            <TextInput
              value={extractedText}
              onChangeText={setExtractedText}
              multiline
              style={[
                styles.textEditor,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                  color: colors.foreground,
                  fontFamily: "Inter_400Regular",
                  fontSize: 15,
                  lineHeight: 24,
                },
              ]}
            />
            <GlowButton
              label="Save & Train"
              icon="🎙️"
              variant="accent"
              loading={saving}
              onPress={saveAndTrain}
              fullWidth
              size="lg"
              style={{ marginTop: 16 }}
            />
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
  imageBox: { height: 220, overflow: "hidden", marginBottom: 16 },
  preview: { width: "100%", height: "100%" },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  btnRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  processingRow: { flexDirection: "row", alignItems: "center", marginTop: 16, justifyContent: "center" },
  textEditor: {
    borderWidth: 1,
    padding: 16,
    minHeight: 180,
    textAlignVertical: "top",
  },
});
