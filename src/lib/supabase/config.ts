export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getAllowedEmail(): string | null {
  const value = process.env.ALLOWED_USER_EMAIL?.trim().toLowerCase();
  return value || null;
}

export function getStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "vault-media";
}

export function isEmailAllowed(email?: string | null): boolean {
  const allowed = getAllowedEmail();
  if (!allowed) return true;
  if (!email) return false;
  return email.trim().toLowerCase() === allowed;
}
