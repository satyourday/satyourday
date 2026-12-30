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
    const [items, boards] = await Promise.all([
      localListReferences(),
      localListBoards(),
    ]);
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

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const canEdit = Boolean(user && isEmailAllowed(user.email)) && !forceReadOnly;

  const [{ data: refs }, { data: boardRows }] = await Promise.all([
    supabase
      .from("references")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("boards").select("*").order("name", { ascending: true }),
  ]);

  const auth: AuthState = {
    mode: "supabase",
    authenticated: Boolean(user),
    canEdit,
    email: user?.email || null,
    allowedEmail: getAllowedEmail(),
  };

  return (
    <VaultClient
      initialItems={(refs as VaultReference[]) || []}
      initialBoards={(boardRows as Board[]) || []}
      auth={auth}
    />
  );
}
