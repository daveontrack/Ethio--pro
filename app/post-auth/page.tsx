import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth-utils";

export default async function PostAuthPage() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/sign-in");
  }

  redirect("/dashboard");
}