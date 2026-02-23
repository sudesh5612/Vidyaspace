import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import '@/global.css'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#2563eb",
        tabBarInactiveTintColor: "#6b7280",
        tabBarStyle: {
          height: 60,
          paddingBottom: 75,
        },
      }}
    >
      {/* Home */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" color={color} size={size} />
          ),
        }}
      />

      {/* Tests */}
      <Tabs.Screen
        name="tests/index"
        options={{
          title: "Tests",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="clipboard-outline" color={color} size={size} />
          ),
        }}
      />

      {/* Hide nested screens from tab bar */}
      <Tabs.Screen name="tests/[id]" options={{ href: null }} />
      <Tabs.Screen name="tests/attempt/[id]" options={{ href: null }} />
      <Tabs.Screen name="tests/result/[id]" options={{ href: null }} />
    </Tabs>
  );
}
