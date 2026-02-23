import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";

/* ---------- MOCK QUESTIONS PER TEST ---------- */
const QUESTIONS_BY_TEST: Record<string, any[]> = {
  "test-1": [
    {
      id: "t1-q1",
      question: "Which is the powerhouse of the cell?",
      options: ["Nucleus", "Ribosome", "Mitochondria", "Golgi body"],
      correct: 2,
    },
    {
      id: "t1-q2",
      question: "DNA is located in which part of the cell?",
      options: ["Cytoplasm", "Nucleus", "Mitochondria", "Ribosome"],
      correct: 1,
    },
  ],
  "test-2": [
    {
      id: "t2-q1",
      question: "SI unit of force is?",
      options: ["Newton", "Joule", "Pascal", "Watt"],
      correct: 0,
    },
    {
      id: "t2-q2",
      question: "Derivative of sin(x) is?",
      options: ["cos(x)", "-cos(x)", "sin(x)", "-sin(x)"],
      correct: 0,
    },
  ],
  "test-3": [
    {
      id: "t3-q1",
      question: "Which organelle does photosynthesis?",
      options: ["Chloroplast", "Mitochondria", "Nucleus", "Ribosome"],
      correct: 0,
    },
    {
      id: "t3-q2",
      question: "Universal donor blood group?",
      options: ["A+", "B+", "O-", "AB+"],
      correct: 2,
    },
  ],
  "test-4": [
    {
      id: "t4-q1",
      question: "Newton's second law formula?",
      options: ["F=ma", "E=mc²", "V=IR", "P=mv"],
      correct: 0,
    },
    {
      id: "t4-q2",
      question: "Unit of pressure?",
      options: ["Pascal", "Joule", "Newton", "Watt"],
      correct: 0,
    },
  ],
  "test-5": [
    {
      id: "t5-q1",
      question: "Which is an organic compound?",
      options: ["Methane", "NaCl", "H2O", "CO2"],
      correct: 0,
    },
    {
      id: "t5-q2",
      question: "Inorganic acid example?",
      options: ["HCl", "CH3COOH", "C2H5OH", "Glucose"],
      correct: 0,
    },
  ],
  "test-6": [
    {
      id: "t6-q1",
      question: "Quick revision: H2O is?",
      options: ["Water", "Hydrogen peroxide", "Oxygen", "Hydrogen"],
      correct: 0,
    },
    {
      id: "t6-q2",
      question: "NEET mini test: Nucleus contains?",
      options: ["RNA", "DNA", "Protein", "Lipids"],
      correct: 1,
    },
  ],
};

export default function TestAttempt() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const QUESTIONS = QUESTIONS_BY_TEST[id || ""] || [];

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(60 * 30); // 30 mins

  /* ---------- TIMER ---------- */
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleSelect = (optionIndex: number) => {
    const updated = [...answers];
    updated[current] = optionIndex;
    setAnswers(updated);
  };

  const handleSubmit = () => {
    router.replace({
      pathname: "/(tabs)/tests/result/[id]",
      params: { id },
    });
  };

  if (QUESTIONS.length === 0) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>No questions available for this test</Text>
      </View>
    );
  }

  const question = QUESTIONS[current];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* ===== HEADER ===== */}
      <View style={styles.header}>
        <Text style={styles.timer}>
          ⏱ {Math.floor(timeLeft / 60)}:
          {(timeLeft % 60).toString().padStart(2, "0")}
        </Text>
        <Pressable onPress={handleSubmit}>
          <Text style={styles.submit}>Submit</Text>
        </Pressable>
      </View>

      {/* ===== QUESTION ===== */}
      <Text style={styles.qCount}>
        Question {current + 1} / {QUESTIONS.length}
      </Text>
      <Text style={styles.question}>{question.question}</Text>

      {/* ===== OPTIONS ===== */}
      {question.options.map((opt:string, index:number) => {
        const selected = answers[current] === index;
        return (
          <Pressable
            key={index}
            style={[styles.option, selected && styles.optionSelected]}
            onPress={() => handleSelect(index)}
          >
            <Text
              style={[styles.optionText, selected && styles.optionTextSelected]}
            >
              {opt}
            </Text>
          </Pressable>
        );
      })}

      {/* ===== NAVIGATION ===== */}
      <View style={styles.nav}>
        <Pressable
          disabled={current === 0}
          style={[styles.navBtn, current === 0 && styles.disabled]}
          onPress={() => setCurrent((c) => c - 1)}
        >
          <Text style={styles.navText}>Previous</Text>
        </Pressable>

        {current === QUESTIONS.length - 1 ? (
          <Pressable style={styles.finishBtn} onPress={handleSubmit}>
            <Text style={styles.finishText}>Finish</Text>
          </Pressable>
        ) : (
          <Pressable
            style={styles.navBtn}
            onPress={() => setCurrent((c) => c + 1)}
          >
            <Text style={styles.navText}>Next</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

/* ---------- STYLES ---------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
    paddingHorizontal: 16,
    paddingTop: 32, // space from top
  },

  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  error: { fontSize: 16, fontWeight: "600", color: "#dc2626" },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  timer: { fontSize: 14, fontWeight: "700", color: "#dc2626" },
  submit: { fontSize: 14, fontWeight: "700", color: "#2563eb" },

  qCount: { fontSize: 13, color: "#6b7280", marginBottom: 8 },
  question: { fontSize: 16, fontWeight: "700", marginBottom: 12 },

  option: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 10,
    backgroundColor: "#fff",
  },
  optionSelected: { borderColor: "#2563eb", backgroundColor: "#eff6ff" },
  optionText: { fontSize: 14, color: "#111827" },
  optionTextSelected: { fontWeight: "700", color: "#2563eb" },

  nav: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  navBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: "#e5e7eb",
  },
  navText: { fontWeight: "700", color: "#111827" },

  finishBtn: {
    backgroundColor: "#2563eb",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  finishText: { color: "#fff", fontWeight: "700" },
  disabled: { opacity: 0.5 },
});
