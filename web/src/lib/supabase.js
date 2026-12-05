import { createClient } from "@supabase/supabase-js";

let browserClient;

export function getSupabaseBrowserClient() {
  if (!browserClient) {
    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!projectUrl || !publishableKey) {
      throw new Error("Supabase connection values are missing from web/.env.local.");
    }

    browserClient = createClient(projectUrl, publishableKey);
  }

  return browserClient;
}
