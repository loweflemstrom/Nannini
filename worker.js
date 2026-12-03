
const MOBILE_SERVICE_ORIGIN = "https://nannini-mobile";
const SHARED_ASSET_ORIGIN = "https://raw.githubusercontent.com/loweflemstrom/Nannini/mobile-responsive/";

function isMobile(request) {
  const hint = request.headers.get("sec-ch-ua-mobile");
  if (hint === "?1") return true;

  return /Android|iPhone|iPod|iPad|IEMobile|Windows Phone|Mobile/i.test(
    request.headers.get("user-agent") || ""
  );
}

function withDeviceVary(response) {
  const headers = new Headers(response.headers);
  const vary = new Set(
    (headers.get("Vary") || "")
      .split(",")
      .map(value => value.trim())
      .filter(Boolean)
  );

  vary.add("User-Agent");
  vary.add("Sec-CH-UA-Mobile");
  headers.set("Vary", [...vary].join(", "));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

export default {
  async fetch(request, env) {
    const incomingUrl = new URL(request.url);

    const isSharedMobileAsset =
      incomingUrl.pathname.startsWith("/assets/audio/") ||
      incomingUrl.pathname === "/brollop-live-thumbnail.jpg" ||
      incomingUrl.pathname === "/brollop2-live-thumbnail.jpg";

    if (!isMobile(request) && isSharedMobileAsset) {
      try {
        const sharedAssetUrl = new URL(
          incomingUrl.pathname.replace(/^\//, ""),
          SHARED_ASSET_ORIGIN
        );

        return withDeviceVary(
          await fetch(new Request(sharedAssetUrl, request))
        );
      } catch {
        return withDeviceVary(await env.ASSETS.fetch(request));
      }
    }

    if (!isMobile(request)) {
      return withDeviceVary(await env.ASSETS.fetch(request));
    }

    try {
      const mobileUrl = new URL(
        incomingUrl.pathname + incomingUrl.search,
        MOBILE_SERVICE_ORIGIN
      );

      mobileUrl.searchParams.set("_device", "mobile");

      const upstream = await env.MOBILE_SITE.fetch(
        new Request(mobileUrl, request)
      );

      const response = withDeviceVary(upstream);
      const location = response.headers.get("Location");

      if (location) {
        const redirectUrl = new URL(
          location,
          MOBILE_SERVICE_ORIGIN
        );

        if (redirectUrl.origin === MOBILE_SERVICE_ORIGIN) {
          redirectUrl.host = incomingUrl.host;
          redirectUrl.protocol = incomingUrl.protocol;

          response.headers.set(
            "Location",
            redirectUrl.toString()
          );
        }
      }

      return response;

    } catch {
      return withDeviceVary(await env.ASSETS.fetch(request));
    }
  }
};
