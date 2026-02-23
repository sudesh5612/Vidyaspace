import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  TouchableOpacity,
} from "react-native";
import { useUser, useAuth, SignedIn, SignedOut } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import type { Href } from "expo-router";
import BookLogo from "@/app/components/BookLogo";

/* ================= TYPES ================= */
type NavItem = {
  label: string;
  href?: Href;
};

/* ================= COMPONENT ================= */
export default function ConditionalAppHeader() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  /* NAV ITEMS */
  const navItems: NavItem[] = [
    { label: "Home", href: "/" }, // enabled
    { label: "Courses" }, // disabled
    { label: "Tests" ,href:"/(tabs)/tests"}, // enabled
    { label: "Dashboard" }, // disabled
    { label: "Contact" }, // disabled
  ];

  return (
    <>
      {/* ================= TOP APP BAR ================= */}
      <View style={styles.header}>
        {/* LEFT – MENU ICON */}
        <Pressable onPress={() => setMenuOpen(true)}>
          <Ionicons name="menu" size={26} color="#111827" />
        </Pressable>

        {/* CENTER – LOGO */}
        <View style={styles.logoWrap}>
          <BookLogo />
          <Text style={styles.logoText}>Vidyaspace</Text>
        </View>

        {/* RIGHT – AUTH */}
        {user ? (
          <TouchableOpacity>
            <Ionicons name="person-circle" size={32} color="#2563eb" />
          </TouchableOpacity>
        ) : (
          <Link href="/(auth)/sign-in">
            <Text style={styles.signIn}>Sign in</Text>
          </Link>
        )}
      </View>

      {/* ================= DRAWER ================= */}
      <Modal transparent visible={menuOpen} animationType="slide">
        <Pressable style={styles.overlay} onPress={() => setMenuOpen(false)} />

        <View style={styles.drawer}>
          <View style={styles.drawerHeader}>
            <BookLogo />
            <Text style={styles.drawerBrand}>Vidyaspace</Text>
          </View>

          {/* NAV ITEMS */}
          {navItems.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                onPress={() => setMenuOpen(false)}
              >
                <Text style={styles.drawerItem}>{item.label}</Text>
              </Link>
            ) : (
              <View key={item.label} style={{ opacity: 0.5 }}>
                <Text style={styles.drawerItem}>{item.label}</Text>
              </View>
            )
          )}

          {/* ===== SIGNED IN USER ===== */}
          <SignedIn>
            <Text style={styles.userName}>
              {user?.firstName} {user?.lastName}
            </Text>

            <Pressable
              style={styles.drawerSignOut}
              onPress={async () => {
                await signOut();
                setMenuOpen(false); // close drawer
              }}
            >
              <Text style={styles.drawerSignOutText}>Sign Out</Text>
            </Pressable>
          </SignedIn>

          {/* ===== SIGNED OUT USER ===== */}
          <SignedOut>
            <Link href="/(auth)/sign-in">
              <Text style={styles.drawerSignIn}>Sign In</Text>
            </Link>
          </SignedOut>
        </View>
      </Modal>
    </>
  );
}

/* ================= STYLES ================= */
const styles = StyleSheet.create({
  header: {
    height: 56,
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
    elevation: 3,
  },

  logoWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  logoText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },

  signIn: {
    color: "#2563eb",
    fontWeight: "600",
  },

  /* OVERLAY */
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
  },

  /* DRAWER */
  drawer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 260,
    backgroundColor: "#0f172a",
    paddingTop: 50,
    paddingHorizontal: 20,
  },

  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },

  drawerBrand: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },

  userName: {
    color: "#c7d2fe",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 12,
  },

  drawerItem: {
    color: "#e5e7eb",
    fontSize: 15,
    paddingVertical: 12,
    fontWeight: "500",
  },

  drawerSignIn: {
    marginTop: 20,
    color: "#ffffff",
    backgroundColor: "#2563eb",
    textAlign: "center",
    paddingVertical: 10,
    borderRadius: 8,
    fontWeight: "600",
  },

  drawerSignOut: {
    marginTop: 10,
    backgroundColor: "#dc2626",
    paddingVertical: 10,
    borderRadius: 8,
  },

  drawerSignOutText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
  },
});