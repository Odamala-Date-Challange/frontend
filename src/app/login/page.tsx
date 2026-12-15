import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Login | Challange Controlling Panel",
  description:
    "Sign in to the Challange Controlling Panel as Personal or Mahall.",
};

export default function LoginPage() {
  return <LoginForm />;
}
