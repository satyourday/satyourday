"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Lock, ArrowUpRight, Loader2 } from "lucide-react";

function LoginContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const errorParam = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    errorParam === "unauthorized"
      ? "Akun ini tidak diizinkan mengakses mode edit Vault."
      : errorParam === "auth_failed"
      ? "Login gagal. Silakan coba lagi."
      : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMessage(
          error.message === "Invalid login credentials"
            ? "Email atau password salah."
            : error.message
        );
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Supabase Auth belum dikonfigurasi."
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
              Owner Access
            </span>
          </div>
          <a
            href="/"
            className="font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68] hover:text-[#181818]"
          >
            ← Back
          </a>
        </div>

        <h1 className="text-4xl font-bold tracking-[-0.04em] text-[#181818]">
          Vault{" "}
          <span className="font-serif-editorial text-[2.65rem] font-normal italic tracking-normal text-[#6B6B68]">
            by Satyourday
          </span>
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[#6B6B68]">
          Masuk sebagai owner untuk menambah, mengedit, atau menghapus
          referensi dan karya portofolio dari perangkat mana pun.
        </p>

        {errorMessage && (
          <div className="mt-6 border border-[#181818] bg-[#F3F2EC] px-4 py-3 text-xs leading-relaxed text-[#181818]">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="vault-email"
              className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]"
            >
              Email
            </label>
            <input
              id="vault-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="satyourdaywork@gmail.com"
              className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3.5 py-2.5 text-sm text-[#181818] placeholder-[#6B6B68]/60 outline-none transition-colors focus:border-[#181818]"
            />
          </div>

          <div>
            <label
              htmlFor="vault-password"
              className="mb-1.5 block font-mono-editorial text-[10px] uppercase tracking-[0.1em] text-[#6B6B68]"
            >
              Password
            </label>
            <input
              id="vault-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[6px] border border-[#D8D7D0] bg-white px-3.5 py-2.5 text-sm text-[#181818] placeholder-[#6B6B68]/60 outline-none transition-colors focus:border-[#181818]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#181818] px-6 py-3.5 text-sm font-medium text-[#F5F5F2] transition-all duration-200 hover:bg-[#0B0B0D] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign in as Owner</span>
                <ArrowUpRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 border-t border-[#D8D7D0] pt-5 font-mono-editorial text-[10px] uppercase tracking-[0.08em] text-[#6B6B68]">
          Pengunjung umum tetap dapat melihat tanpa login.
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
