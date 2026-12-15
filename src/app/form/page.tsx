import type { Metadata } from "next";
import { StudentForm } from "@/components/student-form";

export const metadata: Metadata = {
  title: "Form | Challange Controlling Panel",
  description:
    "Submit participant details for Odamala Date Challange.",
};

export default function FormPage() {
  return <StudentForm />;
}
