/**
 * Creates (or resets) a PlaceKeeper admin login.
 *
 *   npm run admin:create -- you@yourdomain.co.nz "Your Name"
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local, asks for the
 * password twice (it isn't shown or saved anywhere), and:
 *   - creates the organisation if the project doesn't have one yet;
 *   - creates the login with the admin role, or, if the email already has a login,
 *     makes it an admin and sets the new password.
 * Run it again any time to reset the admin password (it also turns their access back on).
 * Once one admin exists, add the rest of the team in the admin portal under Users.
 */
import { createInterface } from "node:readline";

import { createClient } from "@supabase/supabase-js";

import { magicLinkSchema, newPasswordSchema } from "../src/lib/validation/auth.ts";

const ORGANISATION_NAME = "PlaceKeeper";

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

/** Asks a question without echoing what's typed. */
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const output = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    output._writeToOutput = (s: string) => {
      if (s.startsWith(question)) output.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const [emailArg, ...nameParts] = process.argv.slice(2);
  const parsedEmail = magicLinkSchema.safeParse({ email: emailArg ?? "" });
  if (!parsedEmail.success) fail('Usage: npm run admin:create -- you@yourdomain.co.nz "Your Name"');
  const email = parsedEmail.data.email;
  const fullName = nameParts.join(" ").trim() || null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local.");

  const password = process.env.ADMIN_PASSWORD ?? (await askHidden("New admin password: "));
  const passwordCheck = newPasswordSchema.safeParse(password);
  if (!passwordCheck.success) fail(passwordCheck.error.issues[0]?.message ?? "That password isn't strong enough.");
  if (!process.env.ADMIN_PASSWORD) {
    const again = await askHidden("Type it again: ");
    if (again !== password) fail("The passwords didn't match. Nothing was changed.");
  }

  const supabase = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1. The organisation (version 1 has one).
  let { data: org, error } = await supabase.from("organisations").select("id, name").order("created_at").limit(1).maybeSingle();
  if (error) fail(`Couldn't read organisations: ${error.message}. Have you run npm run db:migrate?`);
  if (!org) {
    ({ data: org, error } = await supabase.from("organisations").insert({ name: ORGANISATION_NAME }).select("id, name").single());
    if (error || !org) fail(`Couldn't create the organisation: ${error?.message}`);
    console.log(`Created the organisation "${org.name}".`);
  }

  const appMetadata = { role: "admin", organisation_id: org.id, ...(fullName ? { full_name: fullName } : {}) };

  // 2. Find an existing login with this email.
  let existingId: string | null = null;
  for (let page = 1; !existingId; page++) {
    const { data, error: listError } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (listError) fail(`Couldn't list logins: ${listError.message}`);
    existingId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (data.users.length < 200) break;
  }

  if (!existingId) {
    const { error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: appMetadata,
    });
    if (createError) fail(`Couldn't create the login: ${createError.message}`);
    console.log(`\n✓ Created the admin login for ${email}.`);
  } else {
    const { error: updateError } = await supabase.auth.admin.updateUserById(existingId, {
      password,
      email_confirm: true,
      app_metadata: appMetadata,
    });
    if (updateError) fail(`Couldn't update the login: ${updateError.message}`);

    // Make sure the profile exists and says admin.
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert({ id: existingId, organisation_id: org.id, role: "admin", email, deactivated_at: null, ...(fullName ? { full_name: fullName } : {}) });
    if (profileError) fail(`Couldn't update the profile: ${profileError.message}`);
    console.log(`\n✓ ${email} is an admin and has the new password.`);
  }

  console.log("Log in at /admin/login.\n");
}

main().catch((error: unknown) => fail(error instanceof Error ? error.message : String(error)));
