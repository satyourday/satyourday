import { VaultClient } from "@/components/VaultClient";
import { localListBoards, localListReferences } from "@/lib/local-store";
import {
  getAllowedEmail,
  isEmailAllowed,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AuthState, Board, VaultReference } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const sp = await searchParams;
  const forceReadOnly = sp?.view === "readonly";

  if (!isSupabaseConfigured()) {
    let items: VaultReference[] = [];
    let boards: Board[] = [];
    try {
      [items, boards] = await Promise.all([
        localListReferences(),
        localListBoards(),
      ]);
    } catch {
      // Read-only serverless filesystem fallback (e.g. Vercel before env vars are set)
      items = [];
      boards = [];
    }
    const auth: AuthState = {
      mode: "local",
      authenticated: !forceReadOnly,
      canEdit: !forceReadOnly,
      email: forceReadOnly ? null : "local-preview@satyourday",
      allowedEmail: null,
    };
    return (
      <VaultClient
        initialItems={items}
        initialBoards={boards}
        auth={auth}
      />
    );
  }

  let items: VaultReference[] = [];
  let boards: Board[] = [];
  let userEmail: string | null = null;
  let hasUser = false;

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    hasUser = Boolean(user);
    userEmail = user?.email || null;

    const [{ data: refs }, { data: boardRows }] = await Promise.all([
      supabase
        .from("references")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("boards").select("*").order("name", { ascending: true }),
    ]);

    items = (refs as VaultReference[]) || [];
    boards = (boardRows as Board[]) || [];
  } catch (err) {
    console.error("[Vault] Supabase load failed:", err);
  }

  const canEdit = Boolean(hasUser && isEmailAllowed(userEmail)) && !forceReadOnly;

  const auth: AuthState = {
    mode: "supabase",
    authenticated: hasUser,
    canEdit,
    email: userEmail,
    allowedEmail: getAllowedEmail(),
  };

  return (
    <VaultClient
      initialItems={items}
      initialBoards={boards}
      auth={auth}
    />
  );
}
