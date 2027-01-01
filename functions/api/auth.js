const STATE_COOKIE = "sveltia_oauth_state";

function generateState() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestGet({ request, env }) {
  const clientId = env.GITHUB_CLIENT_ID;
  if (!clientId) {
    return new Response(
      "GITHUB_CLIENT_ID is not configured in Cloudflare Pages environment variables.",
      {
        status: 500,
        headers: {
          "content-type": "text/plain; charset=UTF-8",
          "cache-control": "no-store",
        },
      },
    );
  }

  const url = new URL(request.url);
  const state = generateState();
  const scope = url.searchParams.get("scope") || "repo,user";
  const redirectUri = `${url.origin}/api/callback`;

  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("scope", scope);
  authorizeUrl.searchParams.set("state", state);

  const cookieParts = [
    `${STATE_COOKIE}=${state}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/callback",
    "Max-Age=600",
  ];
  if (url.protocol === "https:") {
    cookieParts.push("Secure");
  }

  return new Response(null, {
    status: 302,
    headers: {
      location: authorizeUrl.toString(),
      "set-cookie": cookieParts.join("; "),
      "cache-control": "no-store",
    },
  });
}
