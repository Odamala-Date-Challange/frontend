import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard | Challange Controlling Panel",
  description:
    "Project details and control panel for Sheikh Fareed Auliya Da'wa College, Odamala.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
