export interface Traffic {
  source: string;
  medium: string;
  campaign: string;
  clickId: string;
  clickType: string;
}

/** Click ids each ad network appends, and the channel they stand for. */
export const CLICK_CHANNEL: Record<string, [string, string]> = {
  gclid: ["google", "cpc"],
  gbraid: ["google", "cpc"],
  wbraid: ["google", "cpc"],
  dclid: ["google", "display"],
  msclkid: ["bing", "cpc"],
  fbclid: ["facebook", "social"],
  ttclid: ["tiktok", "cpc"],
  twclid: ["x", "cpc"],
  li_fat_id: ["linkedin", "cpc"],
};

/** Reads the traffic source the browser attached to the form, plus the referrer. */
export function readTraffic(form: FormData, referer: string, selfHost = ""): Traffic {
  const pick = (name: string) => String(form.get(name) ?? "").trim().slice(0, 120);
  let referrerHost = "";
  try {
    referrerHost = referer ? new URL(referer).hostname.replace(/^www\./, "") : "";
  } catch {
    referrerHost = "";
  }
  // A page on this site referring to itself is not a channel.
  if (referrerHost && selfHost && referrerHost === selfHost.replace(/^www\./, "")) referrerHost = "";
  const clickId = pick("click_id") || pick("gclid") || pick("fbclid");
  const declared = pick("click_type");
  const clickType = CLICK_CHANNEL[declared]
    ? declared
    : pick("gclid")
      ? "gclid"
      : pick("fbclid")
        ? "fbclid"
        : clickId
          ? "gclid"
          : "";
  // A click id without UTM tags still names its network: an auto-tagged Google Ads
  // click carries only gclid, and must count as google / cpc, not direct.
  const network = CLICK_CHANNEL[clickType];
  const source = (pick("utm_source") || network?.[0] || referrerHost || "direct").toLowerCase();
  const medium = (pick("utm_medium") || network?.[1] || (referrerHost ? "referral" : "none")).toLowerCase();
  return { source, medium, campaign: pick("utm_campaign"), clickId, clickType };
}

/*
 * The two functions below also run in the browser: views.ts inlines them with
 * Function#toString, so they must stay self-contained (no outer references).
 */

/**
 * The URL GA4 records as page_location. GA4 cannot strip query parameters in its
 * settings, so every click id (fbclid, ttclid…) would make each visit a unique
 * landing page. Only the parameters GA4 and Google Ads attribute on are kept.
 */
export function cleanPageLocation(href: string): string {
  const KEEP = [
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
    "utm_source_platform", "utm_creative_format", "utm_marketing_tactic",
    "gclid", "gbraid", "wbraid", "dclid", "gclsrc", "gad_source", "gad_campaignid",
  ];
  try {
    const url = new URL(href);
    const kept = new URLSearchParams();
    url.searchParams.forEach((value, key) => {
      if (KEEP.indexOf(key.toLowerCase()) !== -1) kept.append(key.toLowerCase(), value);
    });
    const query = kept.toString();
    // A tracking token is the key to a customer's order page: never hand it to GA4.
    const path = url.pathname.replace(/^\/track\/[^/]+/, "/track/:token");
    return url.origin + path + (query ? "?" + query : "");
  } catch (error) {
    return href;
  }
}

/**
 * Names the channel of one landing: UTM tags first, then the ad click id, then
 * the referrer folded onto one name per network (l.facebook.com, m.facebook.com
 * and facebook.com are all "facebook"). Returns null for a direct or internal visit.
 */
export function classifyTouch(
  search: string,
  referrer: string,
  selfHosts: string[],
): { source: string; medium: string; campaign: string; term: string; content: string; click_id: string; click_type: string; referrer: string } | null {
  const CLICKS: Record<string, [string, string]> = {
    gclid: ["google", "cpc"], gbraid: ["google", "cpc"], wbraid: ["google", "cpc"], dclid: ["google", "display"],
    msclkid: ["bing", "cpc"], fbclid: ["facebook", "social"], ttclid: ["tiktok", "cpc"],
    twclid: ["x", "cpc"], li_fat_id: ["linkedin", "cpc"],
  };
  const NETWORKS: [string, string, string[]][] = [
    ["google", "organic", ["google."]],
    ["bing", "organic", ["bing.com"]],
    ["yahoo", "organic", ["yahoo.com"]],
    ["duckduckgo", "organic", ["duckduckgo.com"]],
    ["yandex", "organic", ["yandex."]],
    ["ecosia", "organic", ["ecosia.org"]],
    ["facebook", "social", ["facebook.com", "fb.com", "fb.me", "messenger.com"]],
    ["instagram", "social", ["instagram.com"]],
    ["x", "social", ["t.co", "twitter.com", "x.com"]],
    ["linkedin", "social", ["linkedin.com", "lnkd.in"]],
    ["youtube", "social", ["youtube.com", "youtu.be"]],
    ["tiktok", "social", ["tiktok.com"]],
    ["reddit", "social", ["reddit.com"]],
    ["pinterest", "social", ["pinterest."]],
    ["whatsapp", "social", ["whatsapp.com", "wa.me"]],
    ["telegram", "social", ["t.me", "telegram.org"]],
    ["chatgpt", "referral", ["chatgpt.com", "chat.openai.com"]],
  ];
  const clean = (value: string | null) => String(value || "").trim().toLowerCase().slice(0, 120);
  const params = new URLSearchParams(search);
  let clickType = "";
  Object.keys(CLICKS).some((name) => {
    if (params.get(name)) clickType = name;
    return Boolean(clickType);
  });

  let host = "";
  try {
    host = referrer ? new URL(referrer).hostname.toLowerCase().replace(/^www\./, "") : "";
  } catch (error) {
    host = "";
  }
  const self = selfHosts.map((h) => h.toLowerCase().replace(/^www\./, ""));
  if (host && self.indexOf(host) !== -1) host = "";

  let network: [string, string] | null = null;
  if (host) {
    NETWORKS.some(([name, medium, domains]) => {
      const hit = domains.some((d) =>
        d.charAt(d.length - 1) === "."
          ? host.indexOf(d) === 0 || host.indexOf("." + d) !== -1
          : host === d || host.slice(-(d.length + 1)) === "." + d,
      );
      if (hit) network = [name, medium];
      return hit;
    });
  }

  const utmSource = clean(params.get("utm_source"));
  const utmMedium = clean(params.get("utm_medium"));
  if (!utmSource && !utmMedium && !clickType && !host) return null;

  const click = clickType ? CLICKS[clickType] : null;
  const named = network as [string, string] | null;
  return {
    source: utmSource || (click ? click[0] : "") || (named ? named[0] : host),
    medium: utmMedium || (click ? click[1] : "") || (named ? named[1] : "referral"),
    campaign: clean(params.get("utm_campaign")),
    term: clean(params.get("utm_term")),
    content: clean(params.get("utm_content")),
    click_id: clickType ? String(params.get(clickType)).slice(0, 200) : "",
    click_type: clickType,
    referrer: host,
  };
}
