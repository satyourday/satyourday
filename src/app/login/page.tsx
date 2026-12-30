"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Lock, ArrowUpRight } from "lucide-react";

function LoginContent() {
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    errorParam === "unauthorized"
      ? "This Google account is not authorized to access this private vault."
      : errorParam === "auth_failed"
      ? "Google sign-in failed. Please try again."
      : null
  );

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setErrorMessage(error.message);
        setLoading(false);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Supabase Auth is not configured yet."
      );
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#FAFAFA] px-6 py-16">
      {/* Subtle architectural 1px grid background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.45]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #D8D7D0 1px, transparent 1px), linear-gradient(to bottom, #D8D7D0 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <div className="relative z-10 w-full max-w-md border border-[#D8D7D0] bg-[#FAFAFA] p-10 animate-modal-enter">
        <div className="mb-8 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 border border-[#D8D7D0] bg-[#F3F2EC] px-2.5 py-1">
            <Lock className="h-3 w-3 text-[#181818]" />
            <span className="font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#181818]">
              Private Access
            </span>
          </div>
          <span className="font-mono-editorial text-[10px] uppercase tracking-[0.12em] text-[#6B6B68]">
            01 / ARCHIVE
          </span>
        </div>

        <h1 className="text-4xl font-bold tracking-[-0.04em] text-[#181818]">
          Vault{" "}
          <span className="font-serif-editorial text-[2.65rem] font-normal italic tracking-normal text-[#6B6B68]">
            by Satyourday
          </span>
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#6B6B68]">
          A personal archive for curated photography, video, motion, and graphic
          design references.
        </p>

        {errorMessage && (
          <div className="mt-6 border border-[#181818] bg-[#F3F2EC] px-4 py-3 text-xs leading-relaxed text-[#181818]">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-full bg-[#181818] px-6 py-3.5 text-sm font-medium text-[#F5F5F2] transition-all duration-200 hover:bg-[#0B0B0D] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span>{loading ? "Connecting to Google..." : "Continue with Google"}</span>
          {!loading && <ArrowUpRight className="h-4 w-4" />}
        </button>

        <p className="mt-6 border-t border-[#D8D7D0] pt-5 font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
          Restricted to the owner&apos;s Google account.
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] font-mono-editorial text-xs uppercase tracking-[0.12em] text-[#6B6B68]">
          Loading Vault...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
