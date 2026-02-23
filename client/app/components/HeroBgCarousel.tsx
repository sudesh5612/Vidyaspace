import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Pressable,
} from "react-native";
import { SignedIn, SignedOut } from "@clerk/clerk-expo";

const images = [
  require("@/assets/images/hero1.jpg"),
  require("@/assets/images/hero2.jpg"),
  require("@/assets/images/hero3.jpg"),
];

export default function HeroBgCarousel() {
  const [current, setCurrent] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 5000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return (
    <View style={styles.container}>
      <ImageBackground
        source={images[current]}
        resizeMode="cover"
        style={styles.image}
      >
        {/* OVERLAYS */}
        <View style={styles.darkOverlay} />
        <View style={styles.bottomFade} />

        {/* HERO CONTENT */}
        <View style={styles.content}>
          <Text style={styles.title}>Your Learning Space</Text>
          <Text style={styles.subtitle}>Built for Institutions</Text>

          <Text style={styles.description}>
            A powerful LMS with video learning, live exams, proctoring, and
            secure multi-tenant support for institutions.
          </Text>

          {/* SEARCH BAR (UI ONLY) */}
          <View style={styles.searchBox}>
            <Text style={styles.searchPlaceholder}>🔍 Search for tests...</Text>
          </View>

          {/* CTA BUTTONS */}
          <View style={styles.actions}>
            <SignedOut>
              <Pressable style={styles.primaryBtn}>
                <Text style={styles.primaryText}>Get Started →</Text>
              </Pressable>
            </SignedOut>

            <SignedIn>
              <Pressable style={styles.primaryBtn}>
                <Text style={styles.primaryText}>Go to Dashboard →</Text>
              </Pressable>
            </SignedIn>

            <Pressable style={styles.secondaryBtn}>
              <Text style={styles.secondaryText}>Browse Courses</Text>
            </Pressable>
          </View>
        </View>

        {/* DOT INDICATORS */}
        <View style={styles.dots}>
          {images.map((_, index) => (
            <Pressable
              key={index}
              onPress={() => setCurrent(index)}
              style={[styles.dot, current === index && styles.activeDot]}
            />
          ))}
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 520,
    backgroundColor: "#000",
  },

  image: {
    flex: 1,
    justifyContent: "center",
  },

  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  bottomFade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 160,
    backgroundColor: "rgba(255,255,255,0.9)",
  },

  content: {
    paddingHorizontal: 20,
    alignItems: "center",
    zIndex: 10,
  },

  title: {
    fontSize: 34,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
  },

  subtitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#e5e7eb",
    marginTop: 6,
  },

  description: {
    marginTop: 12,
    fontSize: 14,
    lineHeight: 20,
    color: "#f1f5f9",
    textAlign: "center",
    maxWidth: 340,
  },

  searchBox: {
    marginTop: 18,
    width: "100%",
    maxWidth: 320,
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },

  searchPlaceholder: {
    color: "#64748b",
    fontSize: 14,
  },

  actions: {
    marginTop: 20,
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
    justifyContent: "center",
  },

  primaryBtn: {
    backgroundColor: "#f5f7f9",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },

  primaryText: {
    fontWeight: "700",
    color: "#111827",
  },

  secondaryBtn: {
    backgroundColor: "#f5f7f9",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },

  secondaryText: {
    fontWeight: "700",
    color: "#111827",
  },

  dots: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.5)",
  },

  activeDot: {
    width: 22,
    backgroundColor: "#fff",
  },
});
