"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [step, setStep] = useState<"email" | "otp">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;

      setStep("otp");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send magic link"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleOtpChange(index: number, value: string) {
    if (value.length > 1) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }

    // Auto-submit when all fields are filled
    if (newOtp.every((digit) => digit !== "") && newOtp.join("").length === 6) {
      await verifyOtp(newOtp.join(""));
    }
  }

  async function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  }

  async function verifyOtp(otpCode?: string) {
    const code = otpCode || otp.join("");
    if (code.length !== 6) return;

    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "email",
      });

      if (error) throw error;

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid code. Please try again."
      );
      setOtp(["", "", "", "", "", ""]);
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    setLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;

      setOtp(["", "", "", "", "", ""]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend code");
    } finally {
      setLoading(false);
    }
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
              {step === "email"
                ? "Sign in to BetaLoop"
                : "Enter verification code"}
            </h1>
          </div>

          {/* Sign up link */}
          {step === "email" && (
            <div className="text-center text-sm text-gray-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-medium text-blue-600 hover:text-blue-700 transition-colors"
              >
                Get started →
              </Link>
            </div>
          )}

          {step === "otp" && (
            <div className="text-center text-sm text-gray-600">
              We sent a 6-digit code to{" "}
              <span className="font-medium">{email}</span>
            </div>
          )}
        </div>

        <div className="space-y-8">
          {step === "email" ? (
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
          ) : (
            <div className="space-y-6">
              {/* OTP Input */}
              <div className="flex justify-center gap-2">
                {otp.map((digit, index) => (
                  <Input
                    key={index}
                    id={`otp-${index}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(index, e)}
                    className="h-14 w-14 text-center text-2xl font-semibold rounded-xl"
                    disabled={loading}
                    autoFocus={index === 0}
                  />
                ))}
              </div>

              {error && (
                <div className="text-sm text-red-600 text-center">{error}</div>
              )}

              <div className="space-y-4">
                <Button
                  onClick={() => verifyOtp()}
                  className="w-full h-12 rounded-xl font-semibold transition-colors"
                  variant="accent"
                  disabled={loading || otp.some((d) => !d)}
                >
                  {loading ? "Verifying..." : "Verify Code"}
                </Button>

                <div className="text-center text-sm text-gray-600">
                  Didn&apos;t receive the code?{" "}
                  <button
                    type="button"
                    onClick={resendOtp}
                    className="font-medium text-blue-600 hover:text-blue-700 transition-colors"
                    disabled={loading}
                  >
                    Resend
                  </button>
                </div>

                <div className="text-center text-sm text-gray-600">
                  Or{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setStep("email");
                      setOtp(["", "", "", "", "", ""]);
                      setError(null);
                    }}
                    className="font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    use a different email
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Terms and Privacy */}
          <p className="text-center text-sm text-gray-600">
            By signing in, you agree to the{" "}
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
