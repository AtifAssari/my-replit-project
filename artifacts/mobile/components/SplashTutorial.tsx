import React, { useRef, useState } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useColors } from "@/hooks/useColors";
import { ThemedText } from "@/components/ui/ThemedText";

const SLIDES = [
  {
    icon: "🎙️",
    title: "Welcome to ProNounce",
    body: "Your personal American accent coach, powered by AI. Speak — and hear yourself transformed.",
    accent: "#00D4FF",
  },
  {
    icon: "📖",
    title: "Daily Tutor",
    body: "150 real-life scenarios across 10 categories — restaurants, medical, travel, work, and more.",
    accent: "#00D4FF",
  },
  {
    icon: "📄",
    title: "PDF Vault",
    body: "Upload any PDF book or document. Train one page at a time and advance naturally through the content.",
    accent: "#FFD700",
  },
  {
    icon: "📷",
    title: "Vision Scanner",
    body: "Point your camera at any printed text — a menu, a sign, a flyer — and train from it instantly.",
    accent: "#A855F7",
  },
  {
    icon: "✍️",
    title: "Personal Vault",
    body: "Paste or type any text you want to practice. Your words, your pace, your accent goals.",
    accent: "#FFD700",
  },
  {
    icon: "🎤",
    title: "Your Voice, Perfected",
    body: "Next you'll record a voice sample. This lets the AI sound like you — not a stranger — when it corrects your accent.",
    accent: "#00D4FF",
    isLast: true,
  },
];

interface Props {
  onDone: () => void;
}

export function SplashTutorial({ onDone }: Props) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatRef = useRef<FlatList<typeof SLIDES[number]>>(null);

  const goNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      flatRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
      setActiveIndex(activeIndex + 1);
    } else {
      onDone();
    }
  };

  const isLast = activeIndex === SLIDES.length - 1;
  const slide = SLIDES[activeIndex];

  return (
    <LinearGradient
      colors={["#0A0A0A", "#121212", "#0D1A1F"]}
      style={styles.root}
    >
      <FlatList
        ref={flatRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={false}
        keyExtractor={(_, i) => String(i)}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / width);
          setActiveIndex(idx);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: item.accent + "1A", borderColor: item.accent + "44" },
              ]}
            >
              <ThemedText style={{ fontSize: 56 }}>{item.icon}</ThemedText>
            </View>
            <ThemedText
              variant="title"
              weight="bold"
              style={[styles.title, { color: item.accent }]}
            >
              {item.title}
            </ThemedText>
            <ThemedText
              variant="body"
              style={[styles.body, { color: "#CCCCCC" }]}
            >
              {item.body}
            </ThemedText>
          </View>
        )}
      />

      {/* Dot indicators */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor:
                  i === activeIndex ? slide.accent : "#444444",
                width: i === activeIndex ? 20 : 6,
              },
            ]}
          />
        ))}
      </View>

      {/* CTA Button */}
      <TouchableOpacity
        onPress={goNext}
        activeOpacity={0.85}
        style={styles.btnWrap}
      >
        <LinearGradient
          colors={[slide.accent, slide.accent + "BB"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.btn}
        >
          <ThemedText weight="bold" style={{ color: "#000", fontSize: 16 }}>
            {isLast ? "Set Up My Voice →" : "Next →"}
          </ThemedText>
        </LinearGradient>
      </TouchableOpacity>

      {/* Skip */}
      {!isLast && (
        <TouchableOpacity onPress={onDone} style={styles.skip}>
          <ThemedText variant="caption" style={{ color: "#666" }}>
            Skip intro
          </ThemedText>
        </TouchableOpacity>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center" },
  slide: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 36,
    gap: 20,
  },
  iconWrap: {
    width: 120,
    height: 120,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: { textAlign: "center", fontSize: 26 },
  body: { textAlign: "center", lineHeight: 26, fontSize: 16 },
  dots: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    marginTop: 40,
    marginBottom: 24,
  },
  dot: { height: 6, borderRadius: 3 },
  btnWrap: { width: "75%", marginBottom: 16 },
  btn: {
    paddingVertical: 18,
    borderRadius: 50,
    alignItems: "center",
  },
  skip: { paddingVertical: 12, paddingHorizontal: 20 },
});
