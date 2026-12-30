import { redirect } from "next/navigation";
import { isDatabaseConfigured } from "@/db";
import { getOptionalOrgSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const dbConfigured = isDatabaseConfigured();
  if (dbConfigured) {
    const session = await getOptionalOrgSession();
    if (session) {
      redirect("/");
    }
  }
  const params = await searchParams;
  return <LoginForm dbConfigured={dbConfigured} errorCode={params.error} />;
}
