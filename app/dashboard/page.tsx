import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  async function signOut() {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="BetaLoop Logo"
              width={40}
              height={40}
              className="rounded-xl"
            />
            <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="outline">
              Sign Out
            </Button>
          </form>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-gray-900">
              Welcome to BetaLoop!
            </h2>
            <p className="text-gray-600">
              You&apos;re successfully signed in as{" "}
              <span className="font-medium text-gray-900">{user.email}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

