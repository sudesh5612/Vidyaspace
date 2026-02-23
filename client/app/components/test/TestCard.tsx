import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter } from "expo-router";

/* ---------- TYPES ---------- */
type Test = {
  id: string;
  title: string;
  description: string;
  duration: string;
  questions: number;
};

type Props = {
  test: Test;
};

/* ---------- COMPONENT ---------- */
export default function TestCard({ test }: Props) {
  const router = useRouter();

  if (!test) return null;

  return (
    <Pressable
      style={styles.card}
      onPress={() =>
        router.push({
          pathname: "/(tabs)/tests/[id]", 
          params: { id: test.id },
        })
      }
    >
      <Text style={styles.title}>{test.title}</Text>
      <Text style={styles.desc}>{test.description}</Text>

      <View style={styles.row}>
        <Text style={styles.meta}>⏱ {test.duration}</Text>
        <Text style={styles.meta}>❓ {test.questions} Qs</Text>
      </View>
    </Pressable>
  );
}

/* ---------- STYLES ---------- */
const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 14,
    marginBottom: 16,
    elevation: 3,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
  },
  desc: {
    fontSize: 13,
    color: "#6b7280",
    marginVertical: 6,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  meta: {
    fontSize: 12,
    fontWeight: "600",
  },
});