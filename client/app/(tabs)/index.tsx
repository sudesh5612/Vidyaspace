import { FlatList, View, StyleSheet } from "react-native";
import Footer from "@/app/components/Footer";
import ConditionalAppHeader from "@/app/components/ConditionalAppHeader";
import ExamCategories from "@/app/components/category/ExamCategories";
import HeroBgCarousel from "@/app/components/HeroBgCarousel";

export default function Home() {
  return (
    <FlatList
      data={[{ id: "home" }]} // dummy data
      keyExtractor={(item) => item.id}
      renderItem={() => (
        <>
          {/* ================= HERO ================= */}
          <HeroBgCarousel />

          {/* ================= EXAM CATEGORIES ================= */}
          <View style={styles.examSection}>
            <ExamCategories />
          </View>

          {/* ================= FOOTER ================= */}
          <Footer currentRoute="" />
        </>
      )}
      ListHeaderComponent={<ConditionalAppHeader />}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.container}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
    marginTop: 32,
  },
  scrollContent: {
    paddingBottom: 80,
  },
  examSection: {
    marginTop: -32,
    zIndex: 10,
  },
});
