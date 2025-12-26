"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "confirmation">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;

      setStep("confirmation");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send confirmation email"
      );
    } finally {
      setLoading(false);
    }
  }

  async function resendEmail() {
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend email");
    } finally {
      setLoading(false);
    }
  }

  if (step === "confirmation") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4">
        <div className="w-full max-w-md">
          <div className="space-y-8 text-center">
            {/* Logo */}
            <div className="flex justify-center mb-4">
              <Image
                src="/logo.png"
                alt="BetaLoop Logo"
                width={48}
                height={48}
                className="rounded-xl"
              />
            </div>

            {/* Confirmation Message */}
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold text-gray-900">
                Check your email
              </h1>
              <p className="text-gray-600">
                We sent a confirmation link to{" "}
                <span className="font-medium text-gray-900">{email}</span>
              </p>
            </div>

            {/* Resend Section */}
            <div className="space-y-4 pt-4">
              <p className="text-sm text-gray-600">
                Didn&apos;t get it?{" "}
                <button
                  type="button"
                  onClick={resendEmail}
                  className="font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  disabled={loading}
                >
                  Resend confirmation email
                </button>
              </p>

              {error && <div className="text-sm text-red-600">{error}</div>}

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setEmail("");
                    setError(null);
                  }}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                >
                  ← Use a different email
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="w-full max-w-md">
        <div className="space-y-2 pb-8">
          {/* Logo */}
          <div className="flex justify-center mb-4">
            <Image
              src="/logo.png"
              alt="BetaLoop Logo"
              width={48}
              height={48}
              className="rounded-xl"
            />
          </div>

          {/* Heading */}
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-gray-900">
              Get started with BetaLoop
            </h1>
          </div>

          {/* Sign in link */}
          <div className="text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-blue-600 hover:text-blue-700 transition-colors"
            >
              Sign in →
            </Link>
          </div>
        </div>

        <div className="space-y-8">
          {/* Email form */}
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div className="space-y-2">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-12 rounded-xl"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            {error && (
              <div className="text-sm text-red-600 text-center">{error}</div>
            )}

            <Button
              type="submit"
              className="w-full h-12 rounded-xl font-semibold transition-colors"
              variant="accent"
              disabled={loading || !email}
            >
              {loading ? "Sending..." : "Continue"}
            </Button>
          </form>

          {/* Terms and Privacy */}
          <p className="text-center text-sm text-gray-600">
            By signing up, you agree to the{" "}
            <Link
              href="/terms"
              className="underline hover:text-gray-900 transition-colors"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="underline hover:text-gray-900 transition-colors"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
