import { View, Text, StyleSheet, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";

export default function TestResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* ===== TITLE ===== */}
      <Text style={styles.title}>Test Result</Text>
      <Text style={styles.subTitle}>Test ID: {id}</Text>

      {/* ===== RESULT CARD ===== */}
      <View style={styles.card}>
        <Text style={styles.row}>✅ Correct: 120</Text>
        <Text style={styles.row}>❌ Wrong: 40</Text>
        <Text style={styles.row}>⏭ Skipped: 20</Text>
        <Text style={styles.score}>🎯 Score: 480 / 720</Text>
      </View>

      {/* ===== BACK BUTTON ===== */}
      <Pressable
        style={styles.primaryBtn}
        onPress={() => router.replace("/(tabs)")} 
      >
        <Text style={styles.btnText}>Back to Tests</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f9fafb",
    paddingTop: 60, // <-- adds space from top of screen
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 14,
    marginBottom: 30,
    elevation: 3,
  },
  row: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: "600",
  },
  score: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: "800",
  },
  primaryBtn: {
    backgroundColor: "#16a34a",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
});