import type { Metadata } from "next";
import { LoginForm } from "@/components/ui/LoginForm";

export const metadata: Metadata = { title: "Sign in | HostelNet" };

export default function LoginPage() {
  return <LoginForm />;
}
