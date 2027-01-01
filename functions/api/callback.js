const STATE_COOKIE = "sveltia_oauth_state";

function getCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return part.slice(idx + 1).trim();
    }
  }
  return null;
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function buildClearStateCookie(isHttps) {
  const parts = [
    `${STATE_COOKIE}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/api/callback",
    "Max-Age=0",
  ];
  if (isHttps) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function renderAuthResponse(status, payload, { isHttps, httpStatus = 200 }) {
  const safePayload = JSON.stringify(payload).replace(/</g, "\\u003c");
  const isSuccess = status === "success";
  const title = isSuccess ? "認証が完了しました" : "認証に失敗しました";
  const fallbackText = isSuccess
    ? "認証が完了しました。このウィンドウは自動で閉じます。"
    : "認証に失敗しました。このウィンドウを閉じて再度お試しください。";

  const html = `<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <meta name="robots" content="noindex, nofollow" />
    <title>${title}</title>
  </head>
  <body>
    <p>${fallbackText}</p>
    <script>
      (function () {
        var provider = "github";
        var status = ${JSON.stringify(status)};
        var payload = ${safePayload};
        var message = "authorization:" + provider + ":" + status + ":" + JSON.stringify(payload);

        function isAllowedOrigin(origin) {
          if (!origin) return false;
          if (origin === window.location.origin) return true;
          if (origin === "https://kawaharu.dev") return true;
          if (/^https:\\/\\/[a-z0-9-]+\\.kawaharu-dev\\.pages\\.dev$/i.test(origin)) return true;
          if (/^http:\\/\\/(localhost|127\\.0\\.0\\.1)(:\\d+)?$/i.test(origin)) return true;
          return false;
        }

        function receiveMessage(event) {
          if (!isAllowedOrigin(event.origin)) return;
          if (event.data !== "authorizing:" + provider) return;
          window.removeEventListener("message", receiveMessage, false);
          if (window.opener) {
            window.opener.postMessage(message, event.origin);
          }
          window.close();
        }

        if (window.opener) {
          window.addEventListener("message", receiveMessage, false);
          window.opener.postMessage("authorizing:" + provider, "*");
        }
      })();
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: httpStatus,
    headers: {
      "content-type": "text/html; charset=UTF-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "set-cookie": buildClearStateCookie(isHttps),
    },
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const isHttps = url.protocol === "https:";

  const oauthError = url.searchParams.get("error");
  if (oauthError) {
    const description = url.searchParams.get("error_description") || oauthError;
    return renderAuthResponse(
      "error",
      { error: description, provider: "github" },
      { isHttps, httpStatus: 400 },
    );
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = getCookie(request.headers.get("cookie"), STATE_COOKIE);

  if (!code || !state || !cookieState || !timingSafeEqual(state, cookieState)) {
    return renderAuthResponse(
      "error",
      { error: "Invalid or expired OAuth state parameter.", provider: "github" },
      { isHttps, httpStatus: 403 },
    );
  }

  const clientId = env.GITHUB_CLIENT_ID;
  const clientSecret = env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return renderAuthResponse(
      "error",
      { error: "Server OAuth credentials are not configured.", provider: "github" },
      { isHttps, httpStatus: 500 },
    );
  }

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "user-agent": "kawaharu-dev-sveltia-cms-oauth",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });

    if (!tokenResponse.ok) {
      return renderAuthResponse(
        "error",
        { error: `GitHub token exchange failed (${tokenResponse.status}).`, provider: "github" },
        { isHttps, httpStatus: 502 },
      );
    }

    const tokenData = await tokenResponse.json();
    if (tokenData.error || !tokenData.access_token) {
      return renderAuthResponse(
        "error",
        {
          error: tokenData.error_description || tokenData.error || "Missing access token.",
          provider: "github",
        },
        { isHttps, httpStatus: 400 },
      );
    }

    return renderAuthResponse(
      "success",
      { token: tokenData.access_token, provider: "github" },
      { isHttps, httpStatus: 200 },
    );
  } catch (err) {
    return renderAuthResponse(
      "error",
      { error: err instanceof Error ? err.message : "OAuth callback failed.", provider: "github" },
      { isHttps, httpStatus: 500 },
    );
  }
}
