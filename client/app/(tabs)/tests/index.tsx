import { FlatList, StyleSheet } from "react-native";
import TestCard from "@/app/components/test/TestCard";

const TESTS = [
  {
    id: "test-1",
    title: "NEET Mock Test 1",
    description: "Full syllabus mock test",
    duration: "180 mins",
    questions: 180,
  },
  {
    id: "test-2",
    title: "JEE Practice Test",
    description: "Physics + Maths",
    duration: "120 mins",
    questions: 90,
  },
  {
    id: "test-3",
    title: "NEET Biology Test",
    description: "Botany + Zoology",
    duration: "90 mins",
    questions: 90,
  },
  {
    id: "test-4",
    title: "JEE Physics Test",
    description: "Mechanics & Thermodynamics",
    duration: "60 mins",
    questions: 45,
  },
  {
    id: "test-5",
    title: "Chemistry Mock Test",
    description: "Organic + Inorganic",
    duration: "90 mins",
    questions: 75,
  },
  {
    id: "test-6",
    title: "NEET Mini Test",
    description: "Quick revision test",
    duration: "45 mins",
    questions: 40,
  },
];

export default function TestsIndex() {
  return (
    <FlatList
      data={TESTS}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <TestCard test={item} />}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 32, // 👈 space from top of mobile screen
    backgroundColor: "#f9fafb",
  },
});