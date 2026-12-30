import { NextResponse } from "next/server";
import {
  getAllowedEmail,
  isEmailAllowed,
  isSupabaseConfigured,
} from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      mode: "local",
      authenticated: true,
      canEdit: true,
      email: "local-preview@satyourday",
      allowedEmail: null,
    });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const canEdit = Boolean(user && isEmailAllowed(user.email));

  return NextResponse.json({
    mode: "supabase",
    authenticated: Boolean(user),
    canEdit,
    email: user?.email || null,
    allowedEmail: getAllowedEmail(),
  });
}
