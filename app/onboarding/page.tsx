"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Plus, Loader2, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

type Tester = {
  name: string;
  email: string;
};

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Profile
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  // Step 2: Project
  const [projectUrl, setProjectUrl] = useState("");
  const [projectName, setProjectName] = useState("");
  const [launchDate, setLaunchDate] = useState("");
  const [faviconUrl, setFaviconUrl] = useState<string | null>(null);
  const [fetchingMetadata, setFetchingMetadata] = useState(false);

  // Step 3: Testers
  const [testers, setTesters] = useState<Tester[]>([{ name: "", email: "" }]);

  function addTester() {
    if (testers.length < 3) {
      setTesters([...testers, { name: "", email: "" }]);
    }
  }

  function removeTester(index: number) {
    setTesters(testers.filter((_, i) => i !== index));
  }

  function updateTester(index: number, field: keyof Tester, value: string) {
    const updated = [...testers];
    updated[index][field] = value;
    setTesters(updated);
  }

  function canProceedStep1() {
    return firstName.trim() !== "" && lastName.trim() !== "";
  }

  function canProceedStep2() {
    return (
      projectUrl.trim() !== "" && projectName.trim() !== "" && launchDate !== ""
    );
  }

  async function fetchMetadata(url: string) {
    if (!url || url.trim() === "") {
      setFaviconUrl(null);
      return;
    }

    setFetchingMetadata(true);
    try {
      const response = await fetch("/api/metadata", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch metadata");
      }

      const data = await response.json();

      if (data.favicon) {
        setFaviconUrl(data.favicon);
      } else {
        setFaviconUrl(null);
      }

      setProjectName((prev) => {
        if (!prev && data.title) {
          // Truncate to 20 characters if longer
          const title = data.title.trim();
          return title.length > 20 ? title.substring(0, 20) : title;
        }
        return prev;
      });
    } catch (error) {
      console.error("Error fetching metadata:", error);
      toast.error("Failed to fetch website metadata");
      setFaviconUrl(null);
    } finally {
      setFetchingMetadata(false);
    }
  }

  function handleUrlChange(url: string) {
    setProjectUrl(url);
  }

  // Debounce metadata fetching when URL changes
  useEffect(() => {
    if (projectUrl.trim() === "") {
      setFaviconUrl(null);
      return;
    }

    const timeoutId = setTimeout(() => {
      fetchMetadata(projectUrl);
    }, 800);

    return () => clearTimeout(timeoutId);
  }, [projectUrl]);

  function canProceedStep3() {
    return testers.every(
      (tester) =>
        (tester.name === "" && tester.email === "") ||
        (tester.name.trim() !== "" && tester.email.trim() !== "")
    );
  }

  async function handleNext() {
    if (currentStep === 1 && canProceedStep1()) {
      setCurrentStep(2);
    } else if (currentStep === 2 && canProceedStep2()) {
      setCurrentStep(3);
    } else if (currentStep === 3 && canProceedStep3()) {
      await handleComplete();
    }
  }

  async function handleComplete() {
    setLoading(true);
    const supabase = createClient();

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("User not authenticated");
      }

      // Update profile (step 1)
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          first_name: firstName,
          last_name: lastName,
        })
        .eq("id", user.id);

      if (profileError) {
        throw profileError;
      }

      // Create project (step 2)
      const { error: projectError } = await supabase.from("projects").insert({
        user_id: user.id,
        name: projectName,
        url: projectUrl,
        launch_date: launchDate || null,
      });

      if (projectError) {
        throw projectError;
      }

      toast.success("Onboarding completed!");
      router.push("/dashboard");
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save onboarding data"
      );
      setLoading(false);
    }
  }

  function handleSkip() {
    if (currentStep === 3) {
      handleComplete();
    }
  }

  function getMinDate() {
    const today = new Date();
    return today.toISOString().split("T")[0];
  }

  function isTesterInvalid(tester: Tester) {
    const hasName = tester.name.trim() !== "";
    const hasEmail = tester.email.trim() !== "";
    return (hasName && !hasEmail) || (!hasName && hasEmail);
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Main Content */}
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Large Logo/Icon */}
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div className="flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="BetaLoop"
                  width={48}
                  height={48}
                  className="rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Step 1: Profile */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="text-center">
                <h1 className="text-2xl font-semibold text-gray-900 mb-2">
                  Welcome to BetaLoop
                </h1>
                <p className="text-gray-600">
                  Set up your profile to get started
                </p>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="John"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="h-11 rounded-lg"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Doe"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="h-11 rounded-lg"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Project */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="text-center">
                <h1 className="text-2xl font-semibold text-gray-900 mb-2">
                  Create your first project
                </h1>
                <p className="text-gray-600">
                  Set up your project details to start collecting feedback
                </p>
              </div>

              <div className="space-y-4">
                {/* URL Field */}
                <div className="space-y-2">
                  <Label htmlFor="projectUrl">Website</Label>
                  <div className="relative">
                    <Input
                      id="projectUrl"
                      type="url"
                      placeholder="https://your-saas.com"
                      value={projectUrl}
                      onChange={(e) => handleUrlChange(e.target.value)}
                      className="h-11 rounded-lg"
                      style={{
                        paddingLeft:
                          faviconUrl || fetchingMetadata ? "3rem" : "0.75rem",
                      }}
                      required
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center">
                      {fetchingMetadata ? (
                        <Loader2
                          className="w-3 h-3 animate-spin text-gray-900"
                          strokeWidth={1.5}
                        />
                      ) : faviconUrl ? (
                        <img
                          src={faviconUrl}
                          alt="Favicon"
                          width={16}
                          height={16}
                          className="rounded"
                          onError={() => setFaviconUrl(null)}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Project Name Field */}
                <div className="space-y-2">
                  <Label htmlFor="projectName">Project Name</Label>
                  <Input
                    id="projectName"
                    type="text"
                    placeholder="My Awesome App"
                    value={projectName}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Truncate to 20 characters
                      setProjectName(
                        value.length > 20 ? value.substring(0, 20) : value
                      );
                    }}
                    maxLength={20}
                    className="h-11 rounded-lg"
                    required
                  />
                </div>

                {/* Launch Date Field */}
                <div className="space-y-2">
                  <Label htmlFor="launchDate">Goal Launch Date</Label>
                  <Input
                    id="launchDate"
                    type="date"
                    value={launchDate}
                    onChange={(e) => setLaunchDate(e.target.value)}
                    min={getMinDate()}
                    className="h-11 rounded-lg"
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Testers */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="text-center">
                <h1 className="text-2xl font-semibold text-gray-900 mb-2">
                  Invite your testers
                </h1>
                <p className="text-gray-600">
                  Add up to 3 testers to get early feedback (optional)
                </p>
              </div>

              <div className="space-y-4">
                {testers.map((tester, index) => {
                  const invalid = isTesterInvalid(tester);
                  return (
                    <div
                      key={index}
                      className={`p-4 border rounded-lg space-y-3 ${
                        invalid
                          ? "border-red-300 bg-red-50"
                          : "border-gray-200 bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-700">
                          Tester {index + 1}
                        </span>
                        {testers.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeTester(index)}
                            className="text-red-600 hover:text-red-700 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label
                            htmlFor={`tester-name-${index}`}
                            className="text-xs"
                          >
                            Name
                          </Label>
                          <Input
                            id={`tester-name-${index}`}
                            type="text"
                            placeholder="Jane Smith"
                            value={tester.name}
                            onChange={(e) =>
                              updateTester(index, "name", e.target.value)
                            }
                            className={`h-10 rounded-lg text-sm ${
                              invalid && tester.name.trim() === ""
                                ? "border-red-300"
                                : ""
                            }`}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label
                            htmlFor={`tester-email-${index}`}
                            className="text-xs"
                          >
                            Email
                          </Label>
                          <Input
                            id={`tester-email-${index}`}
                            type="email"
                            placeholder="jane@example.com"
                            value={tester.email}
                            onChange={(e) =>
                              updateTester(index, "email", e.target.value)
                            }
                            className={`h-10 rounded-lg text-sm ${
                              invalid && tester.email.trim() === ""
                                ? "border-red-300"
                                : ""
                            }`}
                          />
                        </div>
                      </div>
                      {invalid && (
                        <p className="text-xs text-red-600">
                          Please fill in both name and email, or leave both
                          empty
                        </p>
                      )}
                    </div>
                  );
                })}

                {testers.length < 3 && (
                  <button
                    type="button"
                    onClick={addTester}
                    className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:text-gray-700 transition-colors flex items-center justify-center gap-2 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Add Another Tester
                  </button>
                )}
              </div>
            </div>
          )}

          {/* CTA Button */}
          <div className="mt-8 flex flex-col gap-2">
            <Button
              variant="accent"
              onClick={handleNext}
              className="w-full h-12 rounded-xl font-semibold flex items-center justify-center gap-2"
              disabled={
                loading ||
                (currentStep === 1 && !canProceedStep1()) ||
                (currentStep === 2 && !canProceedStep2()) ||
                (currentStep === 3 && !canProceedStep3())
              }
            >
              {loading ? "Saving..." : "Get Started"}
              {!loading && currentStep !== 3 && (
                <ArrowRight className="w-4 h-4" />
              )}
            </Button>
            {currentStep === 3 && (
              <Button
                variant="link"
                onClick={handleSkip}
                className="text-center"
                disabled={loading}
              >
                Skip
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
