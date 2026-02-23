import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from "react-native";
import  BookLogo  from "../components/BookLogo";
import SignInDialog from "../components/SignInDialog";

/* ------------------ DATA ------------------ */

const FEATURES = [
  {
    icon: "📝",
    title: "Smart Testing",
    desc: "Take comprehensive assessments with instant feedback.",
  },
  {
    icon: "📊",
    title: "Progress Tracking",
    desc: "Monitor your learning journey with detailed analytics.",
  },
  {
    icon: "🎯",
    title: "Personalized Learning",
    desc: "Get customized study paths based on your performance.",
  },
  {
    icon: "💬",
    title: "Q&A Forums",
    desc: "Connect with peers and instructors for doubt clearing.",
  },
];

/* ------------------ SCREEN ------------------ */

export default function SignInPage() {
  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* ---------------- HEADER ---------------- */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <BookLogo />
          <Text style={styles.brand}>Vidyaspace</Text>
          <Text style={styles.badgeText}>🎓 Learning Management</Text>
        </View>      
      </View>

      {/* ---------------- WELCOME ---------------- */}
      <View style={styles.welcome}>
        <View style={styles.welcomePill}>
          <Text style={styles.welcomePillText}>Welcome Back</Text>
        </View>

        <Text style={styles.title}>
          Continue your{"\n"}
          <Text style={styles.gradientText}>Learning Journey</Text>
        </Text>
      </View>

      {/* ---------------- SIGN IN CARD ---------------- */}
      <View style={styles.cardWrapper}>
        <SignInDialog />
      </View>

      {/* ---------------- WHAT AWAITS YOU ---------------- */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>WHAT AWAITS YOU</Text>

        <View style={styles.features}>
          {FEATURES.map((f, i) => (
            <View key={i} style={styles.featureCard}>
              <Text style={styles.featureIcon}>{f.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureDesc}>{f.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#f8fafc",
  },

  /* HEADER */
  header: {
    marginBottom: 24,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  brand: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0f172a",
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#e0e7ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#3730a3",
  },

  /* WELCOME */
  welcome: {
    alignItems: "center",
    marginBottom: 20,
  },
  welcomePill: {
    borderWidth: 1,
    borderColor: "#bfdbfe",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 12,
  },
  welcomePillText: {
    color: "#2563eb",
    fontWeight: "600",
    fontSize: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    textAlign: "center",
    color: "#0f172a",
  },
  gradientText: {
    color: "#4338ca",
  },

  /* SIGN IN CARD */
  cardWrapper: {
    marginVertical: 20,
    alignItems: "center",
  },

  /* SECTION */
  section: {
    marginTop: 30,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748b",
    marginBottom: 14,
  },

  /* FEATURES */
  features: {
    gap: 14,
  },
  featureCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  featureIcon: {
    fontSize: 22,
  },
  featureTitle: {
    fontWeight: "700",
    color: "#0f172a",
  },
  featureDesc: {
    marginTop: 4,
    fontSize: 13,
    color: "#64748b",
  },
});
