import { createClient } from "@supabase/supabase-js";

let browserClient;
let publicBrowserClient;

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

// Use a session-free client for public shop actions. In particular, this keeps
// customer enquiries/uploads on the anon role even when Chandu is signed in to
// the owner studio in another tab in the same browser.
export function getSupabasePublicClient() {
  if (!publicBrowserClient) {
    const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!projectUrl || !publishableKey) {
      throw new Error("Supabase connection values are missing from web/.env.local.");
    }

    publicBrowserClient = createClient(projectUrl, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
  }

  return publicBrowserClient;
}
