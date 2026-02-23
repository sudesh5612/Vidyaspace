import { useState } from "react";
import { View, Text, StyleSheet, Pressable, FlatList } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import examcategories from "@/app/components/category/data/examcategories";

const DEFAULT_VISIBLE = 6;

export default function ExamCategories() {
  const [showAll, setShowAll] = useState(false);

  const visibleCategories = showAll
    ? examcategories
    : examcategories.slice(0, DEFAULT_VISIBLE);

  return (
    <View style={styles.section}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.title}>Exam Categories</Text>
        <Text style={styles.subtitle}>
          Vidyaspace prepares students for 35+ exam categories
        </Text>
      </View>

      {/* GRID (2-column for mobile) */}
      <FlatList
        data={visibleCategories}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const visibleTags = item.tags.slice(0, 3);

          return (
            <Pressable style={styles.card}>
              {/* Accent bar */}
              <View
                style={[styles.accent, { backgroundColor: item.iconColor }]}
              />

              {/* Header */}
              <View style={styles.cardHeader}>
                <View
                  style={[styles.iconWrap, { backgroundColor: item.bgSoft }]}
                >
                  <Ionicons name={item.icon} size={18} color={item.iconColor} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.title}</Text>

                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={12} color="#facc15" />
                    <Text style={styles.ratingText}>{item.rating}</Text>
                    <Text style={styles.ratingCount}>
                      ({item.ratingCount.toLocaleString()})
                    </Text>
                  </View>
                </View>
              </View>

              {/* Tags */}
              <View style={styles.tagRow}>
                {visibleTags.map((tag) => (
                  <View key={tag} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}

                {item.tags.length > 3 && (
                  <View style={styles.moreTag}>
                    <Text style={styles.moreTagText}>
                      +{item.tags.length - 3} more
                    </Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        }}
      />

      {/* VIEW ALL / LESS */}
      <Pressable onPress={() => setShowAll((p) => !p)}>
        <Text style={styles.toggle}>
          {showAll
            ? "View Less Categories"
            : `View All Categories (${examcategories.length})`}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: "#F5F7F9",
    paddingVertical: 24,
    paddingHorizontal: 16,
  },

  header: {
    alignItems: "center",
    marginBottom: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0A1529",
  },

  subtitle: {
    fontSize: 13,
    color: "#6b7280",
    marginTop: 4,
  },

  list: {
    paddingBottom: 12,
  },

  row: {
    gap: 12,
  },

  card: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    overflow: "hidden",
    elevation: 3,
  },

  accent: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },

  cardHeader: {
    flexDirection: "row",
    gap: 10,
  },

  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0A1529",
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },

  ratingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },

  ratingCount: {
    fontSize: 11,
    color: "#9ca3af",
  },

  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },

  tag: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },

  tagText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#374151",
  },

  moreTag: {
    backgroundColor: "#f3f4f6",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },

  moreTagText: {
    fontSize: 10,
    color: "#6b7280",
  },

  toggle: {
    textAlign: "center",
    marginTop: 16,
    fontSize: 13,
    fontWeight: "600",
    color: "#4f46e5",
  },
});
