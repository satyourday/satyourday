import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "./supabase/server";
import { isEmailAllowed, isSupabaseConfigured } from "./supabase/config";

export type AuthorizedContext =
  | { mode: "local"; userId: null; email: string }
  | { mode: "supabase"; userId: string; email: string };

export async function requireAuthorizedUser(): Promise<
  | { ok: true; ctx: AuthorizedContext }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      ctx: { mode: "local", userId: null, email: "local-preview@satyourday" },
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!isEmailAllowed(user.email)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Access restricted to vault owner." },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    ctx: { mode: "supabase", userId: user.id, email: user.email || "" },
  };
}
