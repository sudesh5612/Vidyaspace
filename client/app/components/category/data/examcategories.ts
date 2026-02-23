import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";

/** Correct Ionicons name type */
export type IoniconName = ComponentProps<typeof Ionicons>["name"];

export type ExamCategory = {
  id: string;
  title: string;
  tags: string[];
  rating: number;
  ratingCount: number;
  icon: IoniconName;
  bgSoft: string;
  iconColor: string;
};

const examcategories: ExamCategory[] = [
  {
    id: "neet",
    title: "NEET",
    tags: ["Class 11", "Class 12", "Dropper", "Biology"],
    rating: 4.8,
    ratingCount: 128450,
    icon: "medkit-outline",
    bgSoft: "#FEF1F1",
    iconColor: "#EF4444",
  },
  {
    id: "jee",
    title: "IIT JEE",
    tags: ["Class 11", "Class 12", "Mains", "Advanced"],
    rating: 4.7,
    ratingCount: 112300,
    icon: "flask-outline",
    bgSoft: "#FFF6E5",
    iconColor: "#F59E0B",
  },
  {
    id: "upsc",
    title: "UPSC",
    tags: ["Prelims", "Mains", "Interview"],
    rating: 4.9,
    ratingCount: 98200,
    icon: "business-outline",
    bgSoft: "#F0FAF9",
    iconColor: "#14B8A6",
  },
  {
    id: "banking",
    title: "Banking Exams",
    tags: ["IBPS", "SBI", "RBI"],
    rating: 4.6,
    ratingCount: 83400,
    icon: "stats-chart-outline",
    bgSoft: "#EFF6FF",
    iconColor: "#2563EB",
  },
];

export default examcategories;
