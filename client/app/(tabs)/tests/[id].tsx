import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

/* ---------- ALL TEST DETAILS ---------- */
const TESTS = [
  {
    id: "test-1",
    title: "NEET Mock Test 1",
    description: "Full syllabus mock test",
    duration: "180 mins",
    questions: 180,
    totalMarks: 720,
    negativeMarking: "Yes (-1)",
    syllabus: ["Botany", "Zoology", "Human Physiology", "Genetics"],
    instructions: [
      "Single correct answer",
      "Do not skip",
      "Timer enabled",
      "Auto submit",
    ],
  },
  {
    id: "test-2",
    title: "JEE Practice Test",
    description: "Physics + Maths",
    duration: "120 mins",
    questions: 90,
    totalMarks: 360,
    negativeMarking: "Yes (-1)",
    syllabus: ["Mechanics", "Electrostatics", "Algebra", "Calculus"],
    instructions: [
      "Single correct answer",
      "No skipping",
      "Timer enabled",
      "Negative marking applies",
    ],
  },
  {
    id: "test-3",
    title: "NEET Biology Test",
    description: "Botany + Zoology",
    duration: "90 mins",
    questions: 90,
    totalMarks: 360,
    negativeMarking: "Yes (-1)",
    syllabus: ["Botany", "Zoology", "Human Physiology"],
    instructions: ["Single correct answer", "No skipping", "Timer enabled"],
  },
  {
    id: "test-4",
    title: "JEE Physics Test",
    description: "Mechanics & Thermodynamics",
    duration: "60 mins",
    questions: 45,
    totalMarks: 180,
    negativeMarking: "Yes (-1)",
    syllabus: ["Mechanics", "Thermodynamics"],
    instructions: ["Single correct answer", "No skipping", "Timer enabled"],
  },
  {
    id: "test-5",
    title: "Chemistry Mock Test",
    description: "Organic + Inorganic",
    duration: "90 mins",
    questions: 75,
    totalMarks: 300,
    negativeMarking: "Yes (-1)",
    syllabus: [
      "Organic Chemistry",
      "Inorganic Chemistry",
      "Physical Chemistry",
    ],
    instructions: ["Single correct answer", "No skipping", "Timer enabled"],
  },
  {
    id: "test-6",
    title: "NEET Mini Test",
    description: "Quick revision test",
    duration: "45 mins",
    questions: 40,
    totalMarks: 160,
    negativeMarking: "No",
    syllabus: ["Botany", "Zoology", "Chemistry"],
    instructions: [
      "Answer all questions",
      "No negative marking",
      "Timer enabled",
    ],
  },
];

/* ---------- COMPONENT ---------- */
export default function TestDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const test = TESTS.find((t) => t.id === id);

  if (!test) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Test not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Test Details</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={styles.title}>{test.title}</Text>
      <Text style={styles.desc}>{test.description}</Text>

      <View style={styles.metaCard}>
        <Info label="Duration" value={test.duration} />
        <Info label="Questions" value={`${test.questions}`} />
        <Info label="Total Marks" value={`${test.totalMarks}`} />
        <Info label="Negative Marking" value={test.negativeMarking} />
      </View>

      <Section title="Syllabus">
        {test.syllabus.map((item) => (
          <Bullet key={item} text={item} />
        ))}
      </Section>

      <Section title="Instructions">
        {test.instructions.map((item, index) => (
          <Bullet key={index} text={item} />
        ))}
      </Section>

      <Pressable
        style={styles.startBtn}
        onPress={() =>
          router.push({ pathname: "/tests/attempt/[id]", params: { id } })
        }
      >
        <Text style={styles.startText}>Start Test</Text>
      </Pressable>
    </ScrollView>
  );
}

/* ---------- SMALL COMPONENTS ---------- */
function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoBox}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bullet}>
      <Text style={styles.dot}>•</Text>
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
}

/* ---------- STYLES ---------- */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9fafb", padding: 16,marginTop:20 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  error: { fontSize: 16, fontWeight: "600", color: "#dc2626" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
  title: { fontSize: 20, fontWeight: "800", color: "#111827" },
  desc: { fontSize: 14, color: "#4b5563", marginVertical: 8 },
  metaCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
  },
  infoBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  infoLabel: { fontSize: 13, color: "#6b7280" },
  infoValue: { fontSize: 13, fontWeight: "600", color: "#111827" },
  section: { marginTop: 20 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 8 },
  bullet: { flexDirection: "row", alignItems: "flex-start", marginBottom: 6 },
  dot: { fontSize: 16, marginRight: 6 },
  bulletText: { fontSize: 13, color: "#374151", flex: 1 },
  startBtn: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 30,
    alignItems: "center",
  },
  startText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
