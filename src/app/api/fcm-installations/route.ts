import { createClient } from "@/lib/supabase/server";

const installationCookie = "story-os-fcm-installation";

type InstallationInput = {
  installationId: string;
};

function parseInstallation(value: unknown): InstallationInput | null {
  if (!value || typeof value !== "object") return null;
  const installationId = (value as Record<string, unknown>).installationId;
  if (
    typeof installationId !== "string" ||
    installationId.length < 10 ||
    installationId.length > 256 ||
    !/^[A-Za-z0-9_-]+$/.test(installationId)
  ) {
    return null;
  }
  return { installationId };
}

function withInstallationCookie(response: Response, installationId: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.set(
    "Set-Cookie",
    `${installationCookie}=${encodeURIComponent(installationId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${secure}`
  );
  return response;
}

function clearInstallationCookie(response: Response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.set(
    "Set-Cookie",
    `${installationCookie}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
  return response;
}

async function getUserClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function POST(request: Request) {
  const { supabase, user } = await getUserClient();
  if (!user) return Response.json({ error: "Not authenticated." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const installation = parseInstallation(body);
  if (!installation) {
    return Response.json({ error: "Invalid Firebase installation ID." }, { status: 400 });
  }

  const { error } = await supabase.from("fcm_installations").upsert(
    {
      user_id: user.id,
      installation_id: installation.installationId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,installation_id" }
  );
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return withInstallationCookie(
    Response.json({ success: true }),
    installation.installationId
  );
}

export async function DELETE(request: Request) {
  const { supabase, user } = await getUserClient();
  if (!user) return Response.json({ error: "Not authenticated." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const installation = parseInstallation(body);
  if (!installation) {
    return Response.json({ error: "Invalid Firebase installation ID." }, { status: 400 });
  }

  const { error } = await supabase
    .from("fcm_installations")
    .delete()
    .eq("user_id", user.id)
    .eq("installation_id", installation.installationId);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return clearInstallationCookie(Response.json({ success: true }));
}
