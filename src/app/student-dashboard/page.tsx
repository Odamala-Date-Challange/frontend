import type { Metadata } from "next";
import { StudentDashboardView } from "@/components/student-dashboard-view";

export const metadata: Metadata = {
  title: "Participant Dashboard | Date Challenge",
  description: "Participant details and assigned challenge types.",
};

export default function StudentDashboardPage() {
  return <StudentDashboardView />;
}
