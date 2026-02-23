import { useSignUp } from "@clerk/clerk-expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Dimensions,
  Alert,
  ScrollView,
} from "react-native";
import  BookLogo  from "../components/BookLogo";

const { width } = Dimensions.get("window");

export default function SignUpPage() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  /* ---------------- SIGN UP ---------------- */
  const handleSignUp = async () => {
    if (!isLoaded) return;

    try {
      setLoading(true);

      await signUp.create({
        emailAddress: email,
        password,
      });

      await signUp.prepareEmailAddressVerification({
        strategy: "email_code",
      });

      setPendingVerification(true);
    } catch (err: any) {
      Alert.alert(
        "Sign up failed",
        err?.errors?.[0]?.message ?? "Try again"
      );
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- VERIFY ---------------- */
  const handleVerify = async () => {
    if (!isLoaded) return;

    try {
      const result = await signUp.attemptEmailAddressVerification({ code });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        router.replace("/");
      }
    } catch {
      Alert.alert("Invalid code", "Please try again");
    }
  };

  /* ---------------- VERIFICATION SCREEN ---------------- */
  if (pendingVerification) {
    return (
      <View style={styles.page}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Verify your email</Text>
          <Text style={styles.cardSubtitle}>
            Enter the verification code sent to your email
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Verification code"
            keyboardType="numeric"
            value={code}
            onChangeText={setCode}
          />

          <Pressable style={styles.button} onPress={handleVerify}>
            <Text style={styles.buttonText}>Verify</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  /* ---------------- SIGN UP SCREEN ---------------- */
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {/* HEADER */}
      <View style={styles.header}>
        <BookLogo />
        <Text style={styles.brand}>Vidyaspace</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Learning Management System</Text>
        </View>
      </View>

      {/* SIGNUP CARD */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Create your account</Text>
        <Text style={styles.cardSubtitle}>
          Welcome! Please fill in the details to get started.
        </Text>

        <Text style={styles.label}>Email address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email address"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Pressable
          style={[
            styles.button,
            (!email || !password || loading) && { opacity: 0.6 },
          ]}
          onPress={handleSignUp}
          disabled={!email || !password || loading}
        >
          <Text style={styles.buttonText}>
            {loading ? "Please wait..." : "Continue ▶"}
          </Text>
        </Pressable>

        <Text style={styles.footerText}>
          Already have an account?{" "}
          <Link href="/sign-in">
            <Text style={styles.link}>Sign in</Text>
          </Link>
        </Text>

        <Text style={styles.secured}>Secured by Clerk</Text>
        <Text style={styles.devMode}>Development mode</Text>
      </View>

      {/* ================= LEARNING PLATFORM SECTION ================= */}
      <View style={styles.platformSection}>
        <Text style={styles.platformTitle}>
          Sign in to your{"\n"}
          <Text style={styles.platformHighlight}>Learning Platform</Text>
        </Text>

        <Text style={styles.platformDesc}>
          Access your tests, track progress, and continue your learning journey
          using our secure and intelligent LMS platform.
        </Text>

        {/* FEATURES */}
        <View style={styles.featureList}>
          {[
            "Online assessments with instant feedback",
            "Personalized learning paths",
            "Detailed performance analytics",
            "Secure and reliable platform",
          ].map((item, i) => (
            <View key={i} style={styles.featureRow}>
              <View style={styles.blueDot} />
              <Text style={styles.featureText}>{item}</Text>
            </View>
          ))}
        </View>

        {/* STATS */}
        <View style={styles.stats}>
          {[
            { value: "50K+", label: "Active Users" },
            { value: "95%", label: "Success Rate" },
            { value: "4.9/5", label: "Avg Rating" },
          ].map((stat, i) => (
            <View key={i} style={styles.statCard}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#f5f3ff",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 60,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 30,
  },

  brand: {
    fontSize: 18,
    fontWeight: "700",
  },

  badge: {
    backgroundColor: "#e0e7ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  badgeText: {
    fontSize: 12,
    color: "#2563eb",
    fontWeight: "600",
  },

  card: {
    width: width > 420 ? 380 : "92%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 22,
    elevation: 10,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },

  cardSubtitle: {
    textAlign: "center",
    fontSize: 13,
    color: "#6b7280",
    marginTop: 6,
    marginBottom: 18,
  },

  label: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },

  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },

  button: {
    backgroundColor: "#000",
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },

  footerText: {
    textAlign: "center",
    marginTop: 14,
    fontSize: 13,
    color: "#6b7280",
  },

  link: {
    color: "#000",
    fontWeight: "600",
  },

  secured: {
    textAlign: "center",
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 16,
  },

  devMode: {
    textAlign: "center",
    fontSize: 11,
    color: "#f97316",
    marginTop: 4,
  },

  /* PLATFORM SECTION */
  platformSection: {
    width: "90%",
    marginTop: 50,
  },

  platformTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
    lineHeight: 36,
  },

  platformHighlight: {
    color: "#2563eb",
  },

  platformDesc: {
    marginTop: 12,
    fontSize: 15,
    color: "#4b5563",
    lineHeight: 22,
  },

  featureList: {
    marginTop: 24,
    gap: 14,
  },

  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  blueDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#2563eb",
  },

  featureText: {
    fontSize: 15,
    color: "#374151",
    flexShrink: 1,
  },

  stats: {
    marginTop: 28,
    gap: 14,
  },

  statCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },

  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
  },

  statLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },
});
