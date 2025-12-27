import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  // Redirect new users to onboarding (we'll add onboarding completion check later)
  const next = requestUrl.searchParams.get("next") ?? "/onboarding";

  const cookieStore = await cookies();
  const cookiesToSet: Array<{ name: string; value: string; options?: any }> =
    [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSetArray) {
          cookiesToSetArray.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
            cookiesToSet.push({ name, value, options });
          });
        },
      },
    }
  );

  if (code) {
    // PKCE flow - exchange code for session
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent(error.message)}`,
          requestUrl.origin
        )
      );
    }

    // Verify session was created
    if (!data.session) {
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent("Failed to create session")}`,
          requestUrl.origin
        )
      );
    }

    // Verify user exists
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent("Failed to get user")}`,
          requestUrl.origin
        )
      );
    }
  } else if (tokenHash && type === "email") {
    // Magic link flow - verify token hash
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: "email",
    });
    if (error) {
      return NextResponse.redirect(
        new URL(
          `/login?error=${encodeURIComponent(error.message)}`,
          requestUrl.origin
        )
      );
    }
  }

  // Create response after all cookies are set
  const response = NextResponse.redirect(new URL(next, requestUrl.origin));

  // Apply all cookies to the response
  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });

  return response;
}
