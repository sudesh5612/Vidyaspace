import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import  BookLogo  from "@/app/components/BookLogo"; // or any vector icon library

export default function Footer({ currentRoute }: { currentRoute: string }) {
  // Dynamic styling based on route
  let bgColor = "#F1F5F9"; // default bg
  let textColor = "#4B5563"; // default text
  let borderColor = "#E5E7EB";

  if (currentRoute === "/") {
    bgColor = "#1E293B"; // dark gradient fallback
    textColor = "#E5E7EB";
    borderColor = "#334155";
  } else if (currentRoute.startsWith("/dashboard")) {
    bgColor = "#F3F4F6";
    textColor = "#374151";
    borderColor = "#E5E7EB";
  } else if (currentRoute === "/contact-us") {
    bgColor = "#DBEAFE";
    textColor = "#1E293B";
    borderColor = "#BFDBFE";
  }

  const linkPress = (label: string) => {
    console.log("Navigate to:", label);
    // Replace with react-navigation navigation.navigate('ScreenName')
  };

  return (
    <View style={[styles.section, { backgroundColor: bgColor }]}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Top Grid */}
        <View style={styles.grid}>
          {/* Brand */}
          <View style={styles.brand}>
            <View style={styles.brandRow}>
              <BookLogo/>
              <Text style={[styles.brandText, { color: textColor }]}>
                LMS Platform
              </Text>
            </View>
            <Text style={[styles.brandDesc, { color: textColor }]}>
              Scalable learning management system for institutions and educators.
            </Text>
          </View>

          {/* Product */}
          <View style={styles.column}>
            <Text style={[styles.heading, { color: textColor }]}>Product</Text>
            <Pressable onPress={() => linkPress("Courses")}>
              <Text style={[styles.link, { color: textColor }]}>Courses</Text>
            </Pressable>
            <Pressable onPress={() => linkPress("Tests")}>
              <Text style={[styles.link, { color: textColor }]}>Tests</Text>
            </Pressable>
            <Pressable onPress={() => linkPress("Dashboard")}>
              <Text style={[styles.link, { color: textColor }]}>Dashboard</Text>
            </Pressable>
          </View>

          {/* Platform */}
          <View style={styles.column}>
            <Text style={[styles.heading, { color: textColor }]}>Platform</Text>
            <Text style={[styles.text, { color: textColor }]}>Role-Based Access</Text>
            <Text style={[styles.text, { color: textColor }]}>Analytics & Reports</Text>
            <Text style={[styles.text, { color: textColor }]}>Video Learning</Text>
            <Text style={[styles.text, { color: textColor }]}>Secure Storage</Text>
          </View>

          {/* Support */}
          <View style={styles.column}>
            <Text style={[styles.heading, { color: textColor }]}>Support</Text>
            <Pressable onPress={() => linkPress("Documentation")}>
              <Text style={[styles.link, { color: textColor }]}>Documentation</Text>
            </Pressable>
            <Pressable onPress={() => linkPress("Help Center")}>
              <Text style={[styles.link, { color: textColor }]}>Help Center</Text>
            </Pressable>
            <Pressable onPress={() => linkPress("Contact Us")}>
              <Text style={[styles.link, { color: textColor }]}>Contact Us</Text>
            </Pressable>
            <Pressable onPress={() => linkPress("About Us")}>
              <Text style={[styles.link, { color: textColor }]}>About Us</Text>
            </Pressable>
          </View>
        </View>

        {/* Bottom Bar */}
        <View style={[styles.bottomBar, { borderTopColor: borderColor }]}>
          <Text style={[styles.bottomText, { color: textColor }]}>
            © 2025 LMS Platform. All rights reserved.
          </Text>
          <View style={styles.bottomLinks}>
            <Pressable onPress={() => linkPress("Privacy")}>
              <Text style={[styles.link, { color: textColor }]}>Privacy</Text>
            </Pressable>
            <Pressable onPress={() => linkPress("Terms")}>
              <Text style={[styles.link, { color: textColor }]}>Terms</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },

  container: {
    maxWidth: 1024,
    alignSelf: "center",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  brand: {
    width: "48%",
    marginBottom: 16,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },

  brandText: {
    fontWeight: "600",
    fontSize: 16,
  },

  brandDesc: {
    fontSize: 12,
    lineHeight: 18,
  },

  column: {
    width: "48%",
    marginBottom: 16,
  },

  heading: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 6,
  },

  text: {
    fontSize: 12,
    marginBottom: 4,
  },

  link: {
    fontSize: 12,
    marginBottom: 4,
    fontWeight: "600",
  },

  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    paddingTop: 12,
  },

  bottomText: {
    fontSize: 10,
  },

  bottomLinks: {
    flexDirection: "row",
    gap: 12,
  },
});
