import { redirect } from "next/navigation";
import { getUser } from "@/lib/dal";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const user = await getUser();
  if (user) {
    redirect("/files");
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-canvas px-4 py-16">
      <LoginForm />
    </div>
  );
}
