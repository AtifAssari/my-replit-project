import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";
import { useColors } from "@/hooks/useColors";

interface WaveformBarProps {
  isActive?: boolean;
  color?: string;
  barCount?: number;
}

export function WaveformBar({
  isActive = false,
  color,
  barCount = 20,
}: WaveformBarProps) {
  const colors = useColors();
  const barColor = color ?? colors.primary;
  const animations = useRef(
    Array.from({ length: barCount }, () => new Animated.Value(0.15))
  ).current;

  useEffect(() => {
    if (!isActive) {
      animations.forEach((anim) => {
        Animated.spring(anim, { toValue: 0.15, useNativeDriver: false }).start();
      });
      return;
    }

    const loops = animations.map((anim, i) => {
      const delay = (i * 80) % 400;
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.spring(anim, {
            toValue: 0.2 + Math.random() * 0.8,
            useNativeDriver: false,
            speed: 6 + Math.random() * 8,
          }),
          Animated.spring(anim, {
            toValue: 0.1 + Math.random() * 0.3,
            useNativeDriver: false,
            speed: 8,
          }),
        ])
      );
    });
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [isActive]);

  return (
    <View style={styles.container}>
      {animations.map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              backgroundColor: barColor,
              height: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [4, 48],
              }),
              opacity: isActive ? 0.9 : 0.3,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    height: 56,
  },
  bar: {
    width: 3,
    borderRadius: 2,
  },
});
