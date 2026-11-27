import { adminInboxUi } from "./inbox.ts";
import { LEAD_STATUSES, LEAD_STATUS_LABELS, type LeadStatus } from "./leads.ts";
import { conditionLabel } from "./quote.ts";
import { stateName } from "./states.ts";
import { classifyTouch, cleanPageLocation } from "./traffic.ts";

/** Our own hostnames: a visit from one of them is not a referral. */
const SELF_HOSTS = ["bondautotransport.com", "bondautotransport.muntean2stefan.workers.dev"];

export const site = {
  name: "Bond Auto Transport",
  legalName: "MGV Advisors LLC DBA Bond Auto Transport",
  url: "https://bondautotransport.com",
  tagline: "A stronger bond for every shipment.",
  phone: "(858) 699-4828",
  email: "operations@bondautotransport.com",
  address: "8332 Regents Rd Unit 1B, San Diego, CA 92122",
  hours: "Seven days a week",
  mc: "MC #1647505",
  dot: "DOT #4250470",
  /** Microsoft Clarity project id — paste it from Clarity → Settings → Setup. Empty disables tracking. */
  clarityId: "zcghn2nuxn",
  /** Cloudflare Turnstile site key (public). Empty hides the human check. */
  turnstileSiteKey: "",
};

export function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const money = (value: number) => `$${value.toLocaleString()}`;

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function formatDate(date: Date): string {
  return `${MONTH_NAMES[date.getUTCMonth()] ?? ""}/${String(date.getUTCDate()).padStart(2, "0")}/${date.getUTCFullYear()}`;
}

/** UTC text wrapped in <time> so the browser can re-render it in the viewer's timezone. */
export const whenHtml = (value: number) => `<time datetime="${new Date(value).toISOString()}">${when(value)}</time>`;

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Same, but with a three-letter month — used in the tight admin tables. */
export const shortWhenHtml = (value: number) => {
  const date = new Date(value);
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
  const short = `${MONTHS_SHORT[date.getUTCMonth()] ?? ""}/${String(date.getUTCDate()).padStart(2, "0")}/${date.getUTCFullYear()}, ${time}`;
  return `<time datetime="${date.toISOString()}" data-short>${short}</time>`;
};

export const when = (value: number) => {
  const date = new Date(value);
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
  return `${formatDate(date)}, ${time}`;
};

/** Format an ISO date or timestamp as Month/DD/YYYY without timezone drift. */
/** Compact date for narrow controls: `Nov/19/2026`. */
export function dateOnlyShort(value: string | number | null): string {
  if (value === null || value === "") return "";
  if (typeof value === "number") {
    const date = new Date(value);
    return `${MONTHS_SHORT[date.getUTCMonth()] ?? ""}/${String(date.getUTCDate()).padStart(2, "0")}/${date.getUTCFullYear()}`;
  }
  const [year, month, day] = value.slice(0, 10).split("-");
  const monthName = month ? MONTHS_SHORT[Number(month) - 1] : undefined;
  return year && monthName && day ? `${monthName}/${day}/${year}` : value;
}

export function dateOnly(value: string | number | null): string {
  if (value === null || value === "") return "";
  if (typeof value === "number") return formatDate(new Date(value));
  const [year, month, day] = value.slice(0, 10).split("-");
  const monthName = month ? MONTH_NAMES[Number(month) - 1] : undefined;
  return year && monthName && day ? `${monthName}/${day}/${year}` : value;
}

/** Highlight inoperable vehicles in dispatch views. */
export function conditionTag(condition: string): string {
  const label = conditionLabel(condition);
  return condition === "running" ? esc(label) : `<strong class="condition-alert">${esc(label)}</strong>`;
}

export const GA_MEASUREMENT_ID = "G-3JXJLCZL4L";
/** Bump when styles.css changes, so phones do not keep a stale sheet. */
const ASSET_VERSION = "2026-11-23-1";

const NAV = [
  { href: "/services/open", label: "Open transport" },
  { href: "/services/enclosed", label: "Enclosed transport" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/reviews", label: "Reviews" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

/** Social and review profiles, shown in the footer and on the contact page. */
const SOCIAL_LINKS = [
  { label: "Google", href: "https://share.google/ux6r5Fi3qFhp2Y2kY", icon: "/social/google.png" },
  { label: "Yelp", href: "https://www.yelp.com/biz/bond-auto-transport-san-diego-2", icon: "/social/yelp.png" },
  { label: "Facebook", href: "https://www.facebook.com/people/Bond-Auto-Transport/61570490279661/", icon: "/social/facebook.png" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/maxim-golovatiuc-7958ba353", icon: "/social/linkedin.png" },
];

function socialLinks(): string {
  return `<ul class="social-links" aria-label="Social links">${SOCIAL_LINKS.map(
    (link) =>
      `<li><a href="${esc(link.href)}" target="_blank" rel="noreferrer noopener" aria-label="${esc(link.label)}" title="${esc(link.label)}"><img src="${esc(link.icon)}" alt="${esc(link.label)}" width="22" height="22" loading="lazy"></a></li>`,
  ).join("")}</ul>`;
}

export function layout(options: {
  title: string;
  description: string;
  body: string;
  canonical?: string;
  admin?: boolean;
}): string {
  // WhatsApp wants the full international number, tel: wants plain digits.
  const chatDigits = site.phone.replace(/\D/g, "");
  const chatInternational = chatDigits.startsWith("1") ? chatDigits : `1${chatDigits}`;
  const canonicalUrl = options.canonical ? new URL(options.canonical, site.url).toString() : null;
  return `<!doctype html>
<html lang="en"${options.admin ? ' data-admin="1"' : ""}>
<head>
${options.admin
      ? ""
      : `<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
// ?debug_mode=1 sends the events to GA4 DebugView for live inspection.
var gaDebug = new URLSearchParams(location.search).get('debug_mode') === '1';
// The bundler wraps inner functions in __name(fn, "name"); the Worker defines that
// helper, the browser does not. A no-op stand-in keeps the inlined copies working.
var __name = function (fn) { return fn; };
var cleanPageLocation = ${cleanPageLocation.toString()};
var classifyTouch = ${classifyTouch.toString()};
// GA4 records page_location without click ids and other per-visit tokens, so each
// fbclid/ttclid/srsltid visit does not become its own landing page. utm_* and the
// Google Ads ids stay: GA4 and Ads attribute the session on them.
var gaConfig = { page_location: cleanPageLocation(location.href) };
// The previous page's URL travels as page_referrer: clean it the same way, so the
// page after an order page does not leak that order's tracking token.
if (document.referrer) gaConfig.page_referrer = cleanPageLocation(document.referrer);
if (gaDebug) gaConfig.debug_mode = true;
gtag('config', '${GA_MEASUREMENT_ID}', gaConfig);
// Where this visitor came from. The touch is kept for 90 days, so a visitor who
// lands from an ad and quotes three pages (or three days) later keeps the ad as
// the source. Last non-direct click wins, the same rule GA4 and Google Ads use.
window.chsAttr = (function () {
  var KEY = 'chs_attr';
  var TTL = 90 * 24 * 60 * 60 * 1000;
  var empty = { source: 'direct', medium: 'none', campaign: '', term: '', content: '', click_id: '', click_type: '', referrer: '', landing: location.pathname, ts: Date.now() };
  try {
    var touch = classifyTouch(location.search, document.referrer, ${JSON.stringify(SELF_HOSTS)}.concat([location.hostname]));
    if (touch) {
      touch.landing = location.pathname;
      touch.ts = Date.now();
      localStorage.setItem(KEY, JSON.stringify(touch));
      if (!localStorage.getItem(KEY + '_first')) localStorage.setItem(KEY + '_first', JSON.stringify(touch));
      return touch;
    }
    var stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (stored && Date.now() - stored.ts < TTL) return stored;
  } catch (error) {}
  return empty;
})();
</script>`}
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${options.admin
      ? `<script>try{if(localStorage.getItem("chs_theme")==="dark")document.documentElement.setAttribute("data-theme","dark");}catch(e){}</script>`
      : ""}
<title>${esc(options.title)}</title>
<meta name="description" content="${esc(options.description)}">
${canonicalUrl ? `<link rel="canonical" href="${esc(canonicalUrl)}">` : ""}
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/styles.css?v=${ASSET_VERSION}">
${options.admin ? `<link rel="stylesheet" href="/admin.css?v=${ASSET_VERSION}">` : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(options.title)}">
<meta property="og:description" content="${esc(options.description)}">
<meta property="og:url" content="${esc(canonicalUrl ?? site.url)}">
<meta property="og:image" content="${esc(site.url)}/photos/open-1.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(options.title)}">
<meta name="twitter:description" content="${esc(options.description)}">
<meta name="twitter:image" content="${esc(site.url)}/photos/open-1.jpg">
<script type="application/ld+json">${JSON.stringify({
        "@context": "https://schema.org",
        "@type": "MovingCompany",
        "@id": `${site.url}/#organization`,
        name: site.name,
        legalName: site.legalName,
        description: options.description,
        telephone: site.phone,
        email: site.email,
        url: site.url,
        logo: `${site.url}/logo.png`,
        image: `${site.url}/photos/open-1.jpg`,
        priceRange: "$$",
        areaServed: { "@type": "Country", name: "United States" },
        address: {
          "@type": "PostalAddress",
          streetAddress: "8332 Regents Rd Unit 1B",
          addressLocality: "San Diego",
          addressRegion: "CA",
          postalCode: "92122",
          addressCountry: "US",
        },
        openingHoursSpecification: {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          opens: "08:00",
          closes: "20:00",
        },
        sameAs: SOCIAL_LINKS.map((link) => link.href),
      })}</script>

${!options.admin && site.clarityId
      ? `<script type="text/javascript">
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${esc(site.clarityId)}");
</script>`
      : ""}
</head>
<body>
${options.admin ? adminInboxUi() : ""}
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="/"><img class="brand-logo" src="/logo.png" alt="" width="56" height="40">Bond <span>Auto Transport</span></a>
    ${options.admin
      ? ""
      : `<nav class="nav">
      ${NAV.map((item) => `<a href="${item.href}">${esc(item.label)}</a>`).join("")}
    </nav>
    <a class="recent-order" data-recent-order href="#" hidden title="Open your shipment page">
      <span class="recent-order-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.3a2 2 0 0 0-.6-1.4L18 9h-4v8h2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
      </span>
      <span class="recent-order-text">
        <span class="recent-order-label">Your order</span>
        <strong data-recent-order-number></strong>
      </span>
      <span class="recent-order-cta">View →</span>
    </a>
    <a class="btn btn-accent header-cta" href="/get-quote">Get a quote</a>`}
  </div>
</header>
<main>${options.body}</main>
${options.admin ? "" : `<footer class="site-footer">
  <div class="wrap footer-grid">
    <div>
      <p class="footer-brand">Bond Auto Transport</p>
      <p class="muted">${esc(site.tagline)}</p>
      <p class="muted small">${esc(site.legalName)}</p>
      <p class="muted small">${esc(site.address)} · ${esc(site.mc)} · ${esc(site.dot)}</p>
    </div>
    <div>
      <p class="footer-heading">Services</p>
      <a href="/open-vehicle-transport">Open transport</a>
      <a href="/enclosed-vehicle-transport">Enclosed transport</a>
      <a href="/services/expedited">Expedited pickup</a>
      <a href="/services/door-to-door">Door to door</a>
      <a href="/transport-options">Transport options</a>
      <a href="/who-we-serve">Who we serve</a>
    </div>
    <div>
      <p class="footer-heading">Company</p>
      <a href="/how-it-works">How it works</a>
      <a href="/pricing">Pricing</a>
      <a href="/faq">FAQ</a>
      <a href="/contact">Contact</a>
      <a href="/about">About us</a>
      <a href="/reviews">Reviews</a>
      <a href="/blog">Blog</a>
      <a href="/our-partners">Our partners</a>
    </div>
    ${options.admin
        ? ""
        : `<div>
      <p class="footer-heading">Reach dispatch</p>
      <a href="tel:${esc(site.phone.replace(/[^0-9+]/g, ""))}">${esc(site.phone)}</a>
      <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>
      <p class="muted small">${esc(site.hours)}</p>
      ${socialLinks()}
      <p class="muted small"><a href="/terms">Terms</a> · <a href="/privacy">Privacy</a></p>
    </div>`}
  </div>
</footer>`}
<script>
(function () {
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(date) { return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()); }
  function format(date) { return MONTHS_SHORT[date.getMonth()] + "/" + pad(date.getDate()) + "/" + date.getFullYear(); }
  function parse(value) {
    var match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(value);
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }
  var today = new Date();
  today.setHours(0, 0, 0, 0);

  document.querySelectorAll("[data-date-picker]").forEach(function (root) {
    var input = root.querySelector("input[type=hidden]");
    var trigger = root.querySelector(".date-trigger");
    var valueEl = root.querySelector(".date-value");
    var grid = root.querySelector(".date-grid");
    var title = root.querySelector(".date-title");
    var prev = root.querySelector(".date-prev");
    var next = root.querySelector(".date-next");
    var todayBtn = root.querySelector(".date-today");
    var clearBtn = root.querySelector(".date-clear");
    var allowPast = root.getAttribute("data-allow-past") === "true";
    var required = root.getAttribute("data-required") === "true";
    var asap = false;
    var selected = parse(input.value);
    if (!allowPast && selected && selected < today) { selected = null; input.value = ""; }
    // Required pickers start on "as soon as possible", which is today.
    if (required && !selected) {
      selected = new Date(today);
      input.value = iso(today);
      asap = true;
    }
    var view = selected ? new Date(selected.getFullYear(), selected.getMonth(), 1) : new Date(today.getFullYear(), today.getMonth(), 1);

    function updateLabel() {
      valueEl.textContent = asap ? "As soon as possible" : selected ? format(selected) : "Select a date";
      var asapInput = root.querySelector("[data-asap]");
      if (asapInput) asapInput.value = asap ? "1" : "";
    }

    function clearError() {
      var message = root.querySelector("[data-date-error]");
      if (message) message.hidden = true;
      trigger.classList.remove("is-invalid");
      trigger.removeAttribute("aria-invalid");
    }

    function render() {
      title.textContent = MONTHS[view.getMonth()] + " " + view.getFullYear();
      grid.innerHTML = "";
      var start = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
      var days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      for (var i = 0; i < start; i++) {
        var blank = document.createElement("span");
        blank.className = "date-day is-empty";
        grid.appendChild(blank);
      }
      for (var d = 1; d <= days; d++) {
        (function (day) {
          var date = new Date(view.getFullYear(), view.getMonth(), day);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "date-day";
          btn.textContent = String(day);
          if (!allowPast && date < today) {
            btn.disabled = true;
            btn.classList.add("is-past");
          }
          if (selected && iso(date) === iso(selected)) btn.classList.add("is-selected");
          if (iso(date) === iso(today)) btn.classList.add("is-today");
          btn.addEventListener("click", function () {
            selected = date;
            asap = false;
            input.value = iso(date);
            updateLabel();
            clearError();
            close();
            trigger.focus();
          });
          grid.appendChild(btn);
        })(d);
      }
      var previousLast = new Date(view.getFullYear(), view.getMonth(), 0);
      prev.disabled = !allowPast && previousLast < today;
    }

    function positionPopover() {
      // Never wider than the field it belongs to, so it cannot leave the page.
      var rect = trigger.getBoundingClientRect();
      var width = Math.min(300, Math.max(220, Math.round(rect.width)));
      root.style.setProperty("--date-popover-width", width + "px");
      var alignRight = rect.left + width > window.innerWidth - 12;
      var alignLeft = rect.right - width < 12;
      root.classList.toggle("align-right", alignRight && !alignLeft);
      var alignTop = rect.bottom + 6 + 340 > window.innerHeight - 12 && rect.top - 6 - 340 > 12;
      root.classList.toggle("align-top", alignTop);
    }

    function open() {
      positionPopover();
      root.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      render();
    }
    function close() {
      root.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
    }

    trigger.addEventListener("click", function () {
      if (root.classList.contains("is-open")) close();
      else open();
    });
    prev.addEventListener("click", function () {
      view.setMonth(view.getMonth() - 1);
      render();
    });
    next.addEventListener("click", function () {
      view.setMonth(view.getMonth() + 1);
      render();
    });
    todayBtn.addEventListener("click", function () {
      selected = new Date(today);
      asap = false;
      input.value = iso(today);
      updateLabel();
      clearError();
      close();
      trigger.focus();
    });
    clearBtn.addEventListener("click", function () {
      if (required) {
        selected = new Date(today);
        asap = true;
        input.value = iso(today);
      } else {
        selected = null;
        input.value = "";
      }
      updateLabel();
      close();
      trigger.focus();
    });
    document.addEventListener("click", function (event) {
      if (!root.contains(event.target)) close();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    });
    window.addEventListener("resize", positionPopover);
    updateLabel();
  });

  // Re-render server times in the viewer's timezone and re-score the urgency colours.
  var MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function pad2(value) {
    return String(value).padStart(2, "0");
  }
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function localText(date, short) {
    var time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    var month = short ? MONTHS_SHORT[date.getMonth()] : MONTHS_LONG[date.getMonth()];
    return month + "/" + pad2(date.getDate()) + "/" + date.getFullYear() + ", " + time;
  }
  function localMidnight(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
  Array.prototype.forEach.call(document.querySelectorAll("time[datetime]"), function (el) {
    var date = new Date(el.getAttribute("datetime"));
    if (!isNaN(date.getTime())) el.textContent = localText(date, el.hasAttribute("data-short"));
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-due]"), function (el) {
    var raw = el.getAttribute("data-due") || "";
    var date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(raw + "T00:00:00") : new Date(raw);
    if (isNaN(date.getTime())) return;
    var days = Math.round((localMidnight(date) - localMidnight(new Date())) / 86400000);
    el.className = days <= 1 ? "due-red" : days <= 3 ? "due-orange" : days <= 5 ? "due-yellow" : "";
  });

  document.addEventListener(
    "submit",
    function (event) {
      var form = event.target;
      if (!form || !form.querySelectorAll) return;
      if (form.hasAttribute("data-quote-steps")) return;
      var pickers = Array.prototype.slice.call(form.querySelectorAll('[data-date-picker][data-required]'));
      for (var i = 0; i < pickers.length; i++) {
        var input = pickers[i].querySelector('input[type="hidden"]');
        if (input && input.value) continue;
        event.preventDefault();
        event.stopPropagation();
        var message = pickers[i].querySelector("[data-date-error]");
        if (message) message.hidden = false;
        var trigger = pickers[i].querySelector(".date-trigger");
        if (trigger) {
          trigger.classList.add("is-invalid");
          trigger.setAttribute("aria-invalid", "true");
          trigger.focus();
        }
        return;
      }
    },
    true,
  );
})();
</script>
<script>
(function () {
  var MAX_VEHICLES = 10;
  Array.prototype.forEach.call(document.querySelectorAll("[data-quote-steps]"), function (form) {
    var list = form.querySelector("[data-extra-vehicles]");
    var template = form.querySelector("[data-vehicle-template]");
    var add = form.querySelector("[data-add-vehicle]");
    var limit = form.querySelector("[data-vehicle-limit]");
    var error = form.querySelector("[data-vehicle-error]");
    if (!list || !template || !add) return;
    var next = 2;

    function slots() {
      return Array.prototype.slice.call(form.querySelectorAll("[data-vehicle-slot]"));
    }

    function fieldsOf(slot) {
      return slot ? slot.querySelector("[data-vehicle-fields]") : null;
    }

    function openSlots() {
      return slots().filter(function (slot) {
        var fields = fieldsOf(slot);
        return fields && !fields.hidden;
      });
    }

    function valueOf(slot, attr) {
      var el = slot.querySelector("[" + attr + "]");
      return el && el.value ? el.value.trim() : "";
    }

    function labelOf(slot) {
      var parts = [
        valueOf(slot, "data-vehicle-year"),
        valueOf(slot, "data-vehicle-make-value"),
        valueOf(slot, "data-vehicle-model-value"),
      ].filter(Boolean);
      var chosen = slot.querySelector('input[type="radio"]:checked');
      var card = chosen && chosen.parentNode ? chosen.parentNode.querySelector(".choice-card strong") : null;
      return (parts.join(" ") || "Vehicle") + (card ? " · " + card.textContent : "");
    }

    function complete(slot) {
      return Boolean(
        valueOf(slot, "data-vehicle-year") &&
          valueOf(slot, "data-vehicle-make-value") &&
          valueOf(slot, "data-vehicle-model-value"),
      );
    }

    function fold(slot) {
      var fields = fieldsOf(slot);
      var summary = slot ? slot.querySelector("[data-vehicle-summary]") : null;
      var text = slot ? slot.querySelector("[data-vehicle-summary-text]") : null;
      if (!fields || !summary || !text) return;
      text.textContent = labelOf(slot);
      fields.hidden = true;
      summary.hidden = false;
    }

    function unfold(slot) {
      var fields = fieldsOf(slot);
      var summary = slot ? slot.querySelector("[data-vehicle-summary]") : null;
      if (!fields || !summary) return;
      fields.hidden = false;
      summary.hidden = true;
      var first = fields.querySelector("input, select, button");
      if (first) first.focus();
    }

    function showError(message) {
      if (!error) return;
      error.textContent = message;
      error.hidden = false;
    }

    function clearError() {
      if (error) error.hidden = true;
    }

    function renumber() {
      Array.prototype.forEach.call(list.querySelectorAll(".extra-vehicle"), function (block, index) {
        var number = block.querySelector("[data-vehicle-number]");
        if (number) number.textContent = String(index + 2);
      });
      var total = list.querySelectorAll(".extra-vehicle").length + 1;
      add.setAttribute("aria-disabled", total >= MAX_VEHICLES ? "true" : "false");
      if (limit && total < MAX_VEHICLES) limit.hidden = true;
    }

    form.addEventListener("click", function (event) {
      var edit = event.target.closest ? event.target.closest("[data-edit-vehicle]") : null;
      if (!edit) return;
      event.preventDefault();
      unfold(edit.closest("[data-vehicle-slot]"));
    });

    add.addEventListener("click", function () {
      if (list.querySelectorAll(".extra-vehicle").length + 1 >= MAX_VEHICLES) {
        // at the cap: point the customer at dispatch instead of silently doing nothing
        if (limit) limit.hidden = false;
        return;
      }
      if (limit) limit.hidden = true;
      // the vehicle being edited must be finished before a new one is started
      var open = openSlots();
      var current = open[open.length - 1];
      if (current && !complete(current)) {
        showError("Add the year, make and model for this vehicle before adding another.");
        return;
      }
      clearError();
      var index = next++;
      var html = template.innerHTML.split("__INDEX__").join(String(index));
      var holder = document.createElement("div");
      holder.innerHTML = html.trim();
      var block = holder.firstElementChild;
      var remove = block.querySelector("[data-remove-vehicle]");
      if (remove) {
        remove.addEventListener("click", function () {
          block.remove();
          renumber();
          clearError();
          var remaining = slots();
          if (remaining.length && !openSlots().length) unfold(remaining[remaining.length - 1]);
        });
      }
      list.appendChild(block);
      // the cloned block needs the same dropdown behaviour as the first vehicle
      if (window.__initPrettySelects) window.__initPrettySelects(block);
      if (window.__initYearDropdown) window.__initYearDropdown(block);
      if (window.__initVehicleCatalog) window.__initVehicleCatalog(block);
      renumber();
      // every finished vehicle folds into a one-line summary
      slots().forEach(function (slot) {
        if (slot !== block) fold(slot);
      });
      var first = block.querySelector("input");
      if (first) first.focus();
    });

    renumber();
  });
})();
</script>
<script>
(function () {
  if (typeof window.gtag !== "function") return;

  var sent = {};

  function page() { return location.pathname.replace(/^[/]track[/][^/]+/, "/track/:token"); }
  function clean(value) { return String(value || "").replace(/\\s+/g, " ").trim().slice(0, 60); }
  function fieldName(el) { return el.getAttribute("name") || el.id || el.type || "field"; }
  function fieldLabel(el) {
    var wrap = el.closest ? el.closest("label") : null;
    if (wrap) {
      var span = wrap.querySelector("span");
      if (span) return clean(span.textContent);
    }
    var id = el.id;
    if (id) {
      var label = document.querySelector('label[for="' + id + '"]');
      if (label) return clean(label.textContent);
    }
    return clean(el.getAttribute("aria-label") || "");
  }
  function stepOf(el) {
    var step = el.closest ? el.closest("[data-step]") : null;
    return step ? Number(step.getAttribute("data-step")) : 0;
  }
  function track(name, params) {
    try { gtag("event", name, params); } catch (error) {}
  }

  // every button, CTA, phone, email and outbound link
  document.addEventListener("click", function (event) {
    var el = event.target.closest
      ? event.target.closest("button, a.btn, a[href^='tel:'], a[href^='mailto:'], a[href^='http']")
      : null;
    if (!el) return;
    var href = el.getAttribute("href") || "";
    var kind = el.tagName === "BUTTON" ? "button" : href.indexOf("tel:") === 0 ? "phone" : href.indexOf("mailto:") === 0 ? "email" : "link";
    track("ui_click", {
      element_kind: kind,
      element_text: clean(el.textContent),
      element_name: el.getAttribute("name") || "",
      element_value: el.getAttribute("value") || "",
      page_path: page(),
      quote_step: stepOf(el),
    });
    if (el.hasAttribute("data-next-step") || el.hasAttribute("data-prev-step") || el.hasAttribute("data-step-target")) {
      setTimeout(function () {
        var active = document.querySelector("[data-step].is-active");
        track("quote_step", {
          step: active ? Number(active.getAttribute("data-step")) : 0,
          direction: el.hasAttribute("data-next-step") ? "next" : el.hasAttribute("data-prev-step") ? "back" : "jump",
          page_path: page(),
        });
      }, 60);
    }
  });

  // US ZIPs: digits only, and the number must exist before the form moves on
  var zipCache = {};
  function zipNote(input) {
    return input.parentElement ? input.parentElement.querySelector("[data-zip-note]") : null;
  }
  function setZipState(input, state, message) {
    var note = zipNote(input);
    if (note) {
      note.textContent = message || "";
      note.className = "zip-note" + (state ? " is-" + state : "");
    }
    input.classList.toggle("is-invalid", state === "bad");
    input.setCustomValidity(state === "bad" ? message || "Enter a valid US ZIP code." : "");
  }
  function checkZip(input) {
    var value = input.value.replace(/\D/g, "").slice(0, 5);
    if (input.value !== value) input.value = value;
    if (value.length !== 5) {
      setZipState(input, value ? "bad" : "", value ? "A US ZIP code has five digits." : "");
      return;
    }
    if (zipCache[value]) {
      var cached = zipCache[value];
      setZipState(input, cached.ok ? "ok" : "bad", cached.ok ? (cached.city ? cached.city + ", " + cached.state : "Valid ZIP") : "Not a US ZIP code.");
      return;
    }
    setZipState(input, "", "Checking…");
    fetch("/api/zip?code=" + encodeURIComponent(value))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        zipCache[value] = data;
        if (!data.ok) setZipState(input, "bad", "Not a US ZIP code.");
        else if (data.verified) setZipState(input, "ok", (data.city || "") + (data.state ? ", " + data.state : ""));
        else setZipState(input, "", "");
      })
      .catch(function () { setZipState(input, "", ""); });
  }
  document.querySelectorAll("[data-zip-check]").forEach(function (input) {
    input.addEventListener("input", function () { input.value = input.value.replace(/\D/g, "").slice(0, 5); });
    input.addEventListener("blur", function () { checkZip(input); });
  });

  // first focus on each field
  document.addEventListener("focusin", function (event) {
    var el = event.target;
    if (!el || !el.matches || !el.matches("input, select, textarea")) return;
    var key = "focus:" + fieldName(el);
    if (sent[key]) return;
    sent[key] = true;
    track("field_focus", { field: fieldName(el), field_label: fieldLabel(el), page_path: page() });
  });

  // selects, radios, checkboxes and uploads
  document.addEventListener("change", function (event) {
    var el = event.target;
    if (!el || !el.matches) return;
    if (el.matches("input[type=file]")) {
      track("photo_added", { field: fieldName(el), files: el.files ? el.files.length : 0, page_path: page() });
      return;
    }
    if (!el.matches("select, input[type=radio], input[type=checkbox]")) return;
    track("field_change", {
      field: fieldName(el),
      field_label: fieldLabel(el),
      option: clean(el.value),
      page_path: page(),
    });
  });

  // text fields: completion only, never the value (no PII to Google)
  document.addEventListener("focusout", function (event) {
    var el = event.target;
    if (!el || !el.matches || !el.matches("input, textarea")) return;
    if (el.matches("input[type=radio], input[type=checkbox], input[type=file]")) return;
    if (!el.value) return;
    var key = "done:" + fieldName(el);
    if (sent[key]) return;
    sent[key] = true;
    track("field_complete", {
      field: fieldName(el),
      field_label: fieldLabel(el),
      length: String(el.value).length,
      page_path: page(),
    });
  });

  // form submissions
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.getAttribute) return;
    track("form_submit", {
      form_action: form.getAttribute("action") || page(),
      page_path: page(),
      quote_step: stepOf(form),
    });
  });

  // server-side validation messages
  window.addEventListener("load", function () {
    Array.prototype.forEach.call(document.querySelectorAll(".form-error"), function (el) {
      track("form_error", { message: clean(el.textContent), page_path: page() });
    });
  });
})();
</script>
<div class="chat-widget" id="chat-widget" hidden>
  <button class="chat-toggle" type="button" aria-label="Open chat" aria-expanded="false">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></svg>
    Chat with us
  </button>
  <div class="chat-panel" role="dialog" aria-label="Contact Bond Auto Transport" hidden>
    <div class="chat-head">
      <div><strong>Talk to dispatch</strong><span class="chat-sub">Pick the app you already use.</span></div>
      <button class="chat-close" type="button" aria-label="Close chat">×</button>
    </div>
    <div class="chat-actions">
      <a class="chat-action chat-whatsapp" href="https://wa.me/${chatInternational}" target="_blank" rel="noopener">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm5.1 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.6-.1a12 12 0 0 1-5.9-5.2c-.4-.7-.8-1.6-.8-2.4 0-.8.4-1.3.6-1.5.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.2-.3.3-.1.6.2.4.7 1.1 1.4 1.7.9.8 1.5 1 1.8 1.2.2.1.4 0 .5-.1l.6-.7c.2-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3.1.2.1.7-.1 1.3Z"/></svg>
        WhatsApp
      </a>
      <a class="chat-action chat-telegram" href="https://t.me/+${chatInternational}" target="_blank" rel="noopener">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.4 13.1 3 11.7c-1-.3-1-1 .2-1.4l17.3-6.7c.8-.3 1.5.2 1.4 1.3Z"/></svg>
        Telegram
      </a>
      <a class="chat-action chat-call" href="tel:${chatDigits}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>
        Call ${esc(site.phone)}
      </a>
    </div>
    <p class="chat-hint">We answer on WhatsApp and Telegram, or pick up the phone.</p>
  </div>
</div>
<script>
(function () {
  var widget = document.getElementById("chat-widget");
  if (!widget) return;
  widget.hidden = false;
  var toggle = widget.querySelector(".chat-toggle");
  var panel = widget.querySelector(".chat-panel");
  var close = widget.querySelector(".chat-close");
  function open() { panel.hidden = false; toggle.setAttribute("aria-expanded", "true"); }
  function closePanel() { panel.hidden = true; toggle.setAttribute("aria-expanded", "false"); }
  toggle.addEventListener("click", function () { if (panel.hidden) open(); else closePanel(); });
  close.addEventListener("click", closePanel);
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") closePanel(); });
})();
</script>
<script>
(function () {
  // Bring back the order this device already has, so nobody loses a booking.
  var link = document.querySelector("[data-recent-order]");
  if (!link) return;
  var match = document.cookie.match(/(?:^|;\s*)chs_recent=([^;]+)/);
  if (!match) return;
  var value = decodeURIComponent(match[1] || "");
  var entries = value.split(",").map(function (part) { return part.trim(); }).filter(Boolean).map(function (part) { return part.split("|"); }).filter(function (parts) { return parts.length === 2 && parts[1]; });
  if (!entries.length) return;
  var first = entries[0];
  var number = link.querySelector("[data-recent-order-number]");
  var label = link.querySelector(".recent-order-label");
  var cta = link.querySelector(".recent-order-cta");
  if (entries.length === 1) {
    if (number) number.textContent = first[0];
    link.setAttribute("href", "/track/" + encodeURIComponent(first[1]));
  } else {
    if (label) label.textContent = "Your orders";
    if (number) number.textContent = entries.length + " shipments";
    if (cta) cta.textContent = "See all →";
    link.setAttribute("href", "/my-orders");
  }
  link.hidden = false;
})();
</script>
<script>
(function () {
  // Ten US digits, shown as (305) 555-0134. Numbers typed with a leading + are
  // left alone, so international contacts keep working.
  var SELECTOR = 'input[name="phone"], input[name="origin_phone"], input[name="dest_phone"], input[name="customer_phone"], input[name="carrier_phone"], input[name="carrier_company_phone"], input[autocomplete="tel"], input[type="tel"]';

  function formatPhone(value) {
    if (value.trim().startsWith("+")) return value;
    var digits = value.replace(/\\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") digits = digits.slice(1);
    digits = digits.slice(0, 10);
    if (digits.length === 0) return "";
    if (digits.length <= 3) return "(" + digits;
    if (digits.length <= 6) return "(" + digits.slice(0, 3) + ") " + digits.slice(3);
    return "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
  }

  function isPhoneInput(node) {
    return node && node.matches && node.matches(SELECTOR);
  }

  // Delegated, so inputs injected later (order modals) behave the same.
  document.addEventListener("keydown", function (event) {
    var input = event.target;
    if (!isPhoneInput(input)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (input.value.trim().startsWith("+")) return;
    if (event.key.length !== 1 || event.key < "0" || event.key > "9") return;
    var digits = input.value.replace(/\\D/g, "");
    var selected = input.selectionEnd - input.selectionStart;
    if (digits.length >= 10 && selected === 0) event.preventDefault();
  }, true);

  document.addEventListener("input", function (event) {
    var input = event.target;
    if (!isPhoneInput(input)) return;
    if (input.value.trim().startsWith("+")) return;
    var caret = input.selectionStart;
    var digitsBefore = (input.value.slice(0, caret).match(/\\d/g) || []).length;
    var formatted = formatPhone(input.value);
    if (formatted !== input.value) {
      input.value = formatted;
      var position = 0;
      var count = 0;
      if (digitsBefore > 0) {
        for (var i = 0; i < formatted.length; i++) {
          if (/\\d/.test(formatted.charAt(i))) {
            count++;
            if (count === digitsBefore) {
              position = i + 1;
              break;
            }
          }
        }
        if (count < digitsBefore) position = formatted.length;
      }
      input.setSelectionRange(position, position);
    }
    // keep the form valid at 10 digits, or any international number
    var digits = input.value.replace(/\\D/g, "");
    var international = input.value.trim().startsWith("+");
    input.setCustomValidity(!international && digits.length > 0 && digits.length < 10 ? "Enter all 10 digits." : "");
  }, true);

  document.addEventListener("blur", function (event) {
    var input = event.target;
    if (!isPhoneInput(input)) return;
    var formatted = formatPhone(input.value);
    if (formatted !== input.value) input.value = formatted;
  }, true);
})();
</script>
<script>
(function () {
  function initPrettySelects(scope) {
  var selects = (scope || document).querySelectorAll('select.pretty-select-native:not(.is-enhanced), select[name="transport_type"], select[name="condition"], select[name="vehicle_type"]');
  if (!selects.length) return;

  function closeAll() {
    Array.prototype.forEach.call(document.querySelectorAll(".pretty-select.is-open"), function (wrapper) {
      wrapper.classList.remove("is-open");
      var list = wrapper.querySelector(".pretty-select-list");
      var trigger = wrapper.querySelector(".pretty-select-trigger");
      if (list) list.hidden = true;
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }

  Array.prototype.forEach.call(selects, function (select) {
    var wrapper = document.createElement("div");
    wrapper.className = "pretty-select";
    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "pretty-select-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    var labels = { transport_type: "Transport", condition: "Vehicle condition", vehicle_type: "Vehicle type" };
    trigger.setAttribute("aria-label", labels[select.name] || "Select");
    var value = document.createElement("span");
    value.className = "pretty-select-value";
    var chevron = document.createElement("span");
    chevron.className = "pretty-select-chevron";
    chevron.setAttribute("aria-hidden", "true");
    trigger.appendChild(value);
    trigger.appendChild(chevron);

    var list = document.createElement("ul");
    list.className = "pretty-select-list";
    list.setAttribute("role", "listbox");
    list.hidden = true;

    function update() {
      var option = select.options[select.selectedIndex] || select.options[0];
      value.textContent = option ? option.text : "";
      Array.prototype.forEach.call(list.children, function (item) {
        var selected = item.getAttribute("data-value") === select.value;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-selected", selected ? "true" : "false");
      });
    }

    function close() {
      list.hidden = true;
      wrapper.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
    }

    function open() {
      closeAll();
      list.hidden = false;
      wrapper.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      var selected = list.querySelector(".is-selected") || list.firstElementChild;
      if (selected) selected.focus();
    }

    Array.prototype.forEach.call(select.options, function (option) {
      var item = document.createElement("li");
      item.className = "pretty-select-option";
      item.setAttribute("role", "option");
      item.setAttribute("data-value", option.value);
      item.tabIndex = -1;
      item.textContent = option.text;
      item.addEventListener("click", function () {
        select.value = option.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        update();
        close();
        trigger.focus();
      });
      list.appendChild(item);
    });

    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (list.hidden) open(); else close();
    });
    trigger.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (list.hidden) open();
      } else if (event.key === "Escape") {
        close();
      }
    });
    list.addEventListener("keydown", function (event) {
      var items = Array.prototype.slice.call(list.children);
      var index = items.indexOf(document.activeElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        var next = items[Math.min(items.length - 1, index + 1)];
        if (next) next.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        var prev = items[Math.max(0, index - 1)];
        if (prev) prev.focus();
      } else if (event.key === "Enter" && document.activeElement !== trigger) {
        event.preventDefault();
        document.activeElement.click();
      } else if (event.key === "Escape") {
        close();
        trigger.focus();
      }
    });
    document.addEventListener("click", function (event) {
      if (!wrapper.contains(event.target)) close();
    });

    select.parentNode.insertBefore(wrapper, select.nextSibling);
    select.classList.add("pretty-select-native", "is-enhanced");
    select.setAttribute("tabindex", "-1");
    wrapper.appendChild(trigger);
    wrapper.appendChild(list);
    update();
  });
  }

  window.__initPrettySelects = initPrettySelects;
  initPrettySelects();
})();
</script>
<script>
(function () {
  Array.prototype.forEach.call(document.querySelectorAll(".photo-input"), function (input) {
    var upload = input.closest(".photo-upload");
    var preview = upload ? upload.querySelector(".photo-preview") : null;
    if (!preview) return;
    var count = upload.querySelector(".photo-count");
    var warning = upload.querySelector(".photo-warning");
    var error = upload.querySelector(".photo-error");
    var urls = [];
    // Files picked earlier in this session; the browser replaces input.files on every pick.
    var collected = Array.prototype.slice.call(input.files || []);

    function fileKey(file) {
      return file.name + ":" + file.size + ":" + file.lastModified;
    }

    function syncInput(files) {
      try {
        var transfer = new DataTransfer();
        files.forEach(function (file) { transfer.items.add(file); });
        input.files = transfer.files;
      } catch (e) {
        // Older browser: the input keeps the last pick; the server validates anyway.
      }
    }

    function isSupported(file) {
      var type = file.type.toLowerCase();
      var name = file.name.toLowerCase();
      return (
        type === "image/jpeg" ||
        type === "image/png" ||
        type === "image/webp" ||
        type === "image/heic" ||
        type === "image/heif" ||
        name.endsWith(".jpg") ||
        name.endsWith(".jpeg") ||
        name.endsWith(".png") ||
        name.endsWith(".webp") ||
        name.endsWith(".heic") ||
        name.endsWith(".heif")
      );
    }

    function isHeic(file) {
      var type = file.type.toLowerCase();
      var name = file.name.toLowerCase();
      return type === "image/heic" || type === "image/heif" || name.endsWith(".heic") || name.endsWith(".heif");
    }

    function removeFile(index) {
      if (index < 0 || index >= collected.length) return;
      collected.splice(index, 1);
      syncInput(collected);
      if (warning) {
        warning.hidden = true;
        warning.textContent = "";
      }
      if (error) {
        error.hidden = true;
        error.textContent = "";
      }
      render(collected);
    }

    function render(files) {
      urls.forEach(function (url) { URL.revokeObjectURL(url); });
      urls = [];
      preview.innerHTML = "";
      files.forEach(function (file, index) {
        var tile = document.createElement("div");
        tile.className = "photo-thumb";
        tile.title = file.name;
        if (!isHeic(file) && file.type.indexOf("image/") === 0) {
          var img = document.createElement("img");
          var url = URL.createObjectURL(file);
          urls.push(url);
          img.src = url;
          img.alt = file.name;
          img.loading = "lazy";
          tile.appendChild(img);
        } else {
          var fallback = document.createElement("span");
          fallback.className = "photo-thumb-fallback";
          fallback.textContent = isHeic(file) ? "HEIC" : "IMG";
          tile.appendChild(fallback);
        }
        var remove = document.createElement("button");
        remove.type = "button";
        remove.className = "photo-remove";
        remove.setAttribute("aria-label", "Remove " + file.name);
        remove.textContent = "×";
        remove.addEventListener("click", function () { removeFile(index); });
        tile.appendChild(remove);
        preview.appendChild(tile);
      });
      preview.hidden = files.length === 0;
      if (count) {
        count.hidden = files.length === 0;
        count.textContent = files.length + " of 5 photos selected";
      }
    }

    input.addEventListener("change", function () {
      var picked = Array.prototype.slice.call(input.files || []);
      var seen = {};
      var merged = [];
      collected.concat(picked).forEach(function (file) {
        var key = fileKey(file);
        if (seen[key]) return;
        seen[key] = true;
        merged.push(file);
      });

      var valid = [];
      var errors = [];
      var notices = [];
      merged.forEach(function (file) {
        if (!isSupported(file)) {
          errors.push(file.name + " is not a JPEG, PNG, WebP or HEIC image.");
        } else if (file.size > 10 * 1024 * 1024) {
          errors.push(file.name + " is larger than 10 MB.");
        } else {
          valid.push(file);
        }
      });
      if (valid.length > 5) {
        notices.push("Only 5 photos can be added. The first 5 are kept.");
        valid = valid.slice(0, 5);
      }
      collected = valid;
      // Always write the merged list back, otherwise the form submits only the last pick.
      syncInput(collected);
      if (warning) {
        warning.hidden = notices.length === 0;
        warning.textContent = notices.join(" ");
      }
      if (error) {
        error.hidden = errors.length === 0;
        error.textContent = errors.join(" ");
      }
      render(collected);
    });
  });
})();
</script>
<script>
(function () {
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    var open = document.querySelector(".modal:target");
    if (!open) return;
    var close = open.querySelector(".modal-close");
    window.location.hash = (close && close.getAttribute("href")) || "#orders";
  });
})();
</script>
<script>
(function () {
  function initYearDropdown(root) {
    var hidden = root.querySelector("[data-vehicle-year]");
    var trigger = root.querySelector(".year-trigger");
    var label = root.querySelector("[data-year-label]");
    var list = root.querySelector("[data-year-list]");
    if (!hidden || !trigger || !label || !list) return;
    if (!list.children.length) {
      for (var y = 2027; y >= 1900; y -= 1) {
        var li = document.createElement("li");
        li.className = "year-option";
        li.setAttribute("role", "option");
        li.setAttribute("data-year", String(y));
        li.setAttribute("tabindex", "-1");
        li.textContent = String(y);
        list.appendChild(li);
      }
    }
    var options = Array.prototype.slice.call(list.querySelectorAll(".year-option"));

    function paint() {
      var value = hidden.value;
      label.textContent = value || "Select year";
      options.forEach(function (option) {
        var on = option.getAttribute("data-year") === value;
        option.classList.toggle("is-selected", on);
        option.setAttribute("aria-selected", on ? "true" : "false");
      });
    }

    function close() {
      list.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      root.classList.remove("is-open");
    }

    function open() {
      list.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      root.classList.add("is-open");
      var current = list.querySelector(".year-option.is-selected");
      if (current && current.scrollIntoView) current.scrollIntoView({ block: "nearest" });
    }

    function set(value) {
      if (hidden.value !== value) {
        hidden.value = value;
        paint();
        hidden.dispatchEvent(new Event("change", { bubbles: true }));
      }
      close();
      trigger.focus();
    }

    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      if (list.hidden) open();
      else close();
    });
    options.forEach(function (option) {
      option.addEventListener("click", function () { set(option.getAttribute("data-year") || ""); });
    });
    document.addEventListener("click", function (event) {
      if (!root.contains(event.target)) close();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || list.hidden) return;
      event.preventDefault();
      close();
    });
    paint();
  }

  window.__initYearDropdown = initYearDropdown;
  Array.prototype.forEach.call(document.querySelectorAll("[data-year-dropdown]"), initYearDropdown);
})();
</script>
<script>
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('input[name="broker_fee"]'), function (broker) {
    var form = broker.closest("form");
    if (!form) return;
    var carrier = form.querySelector('input[name="carrier_fee"]');
    var total = form.querySelector(".fee-total");
    if (!carrier || !total) return;
    function update() {
      var b = Number(broker.value) || 0;
      var c = Number(carrier.value) || 0;
      total.value = "$" + (b + c).toLocaleString();
    }
    broker.addEventListener("input", update);
    carrier.addEventListener("input", update);
    update();
  });
})();
</script>
<script>
(function () {
  var labels = { actions: "Actions", status: "Status changes", deliveries: "Deliveries", edits: "Edits", revenue: "Revenue" };
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function money(value) { return "$" + Number(value || 0).toLocaleString(); }
  function show(rect, event) {
    var card = rect.closest(".chart-card");
    if (!card) return;
    var tip = card.querySelector(".chart-tooltip");
    if (!tip) {
      tip = document.createElement("div");
      tip.className = "chart-tooltip";
      card.appendChild(tip);
    }
    var data = rect.dataset;
    var metric = data.metric || "actions";
    var value = Number(data.value) || 0;
    var html = "<strong>" + escapeHtml(data.name || "Revenue") + "</strong>";
    if (data.email && data.email !== data.name) {
      html += '<div class="muted">' + escapeHtml(data.email) + (data.role && data.role !== "—" ? " · " + escapeHtml(data.role) : "") + "</div>";
    }
    html += "<div>" + escapeHtml(data.bucket || "") + "</div>";
    html += "<dl><dt>" + escapeHtml(labels[metric] || metric) + "</dt><dd>" + (metric === "revenue" ? money(value) : value.toLocaleString()) + "</dd>";
    if (data.breakdown === "1") {
      if (metric !== "actions") html += "<dt>Actions</dt><dd>" + (Number(data.actions) || 0).toLocaleString() + "</dd>";
      if (metric !== "status") html += "<dt>Status changes</dt><dd>" + (Number(data.status) || 0).toLocaleString() + "</dd>";
      if (metric !== "deliveries") html += "<dt>Deliveries</dt><dd>" + (Number(data.deliveries) || 0).toLocaleString() + "</dd>";
      if (metric !== "edits") html += "<dt>Edits</dt><dd>" + (Number(data.edits) || 0).toLocaleString() + "</dd>";
      if (metric !== "revenue") html += "<dt>Revenue</dt><dd>" + money(data.revenue) + "</dd>";
      html += "<dt>Orders touched</dt><dd>" + (Number(data.orders) || 0).toLocaleString() + "</dd>";
    }
    html += "</dl>";
    tip.innerHTML = html;
    var cardRect = card.getBoundingClientRect();
    var left;
    var top;
    if (event) {
      left = event.clientX - cardRect.left;
      top = event.clientY - cardRect.top - 10;
    } else {
      var bar = rect.getBoundingClientRect();
      left = bar.left + bar.width / 2 - cardRect.left;
      top = bar.top - cardRect.top - 10;
    }
    tip.style.left = Math.max(140, Math.min(left, cardRect.width - 140)) + "px";
    tip.style.top = Math.max(10, top) + "px";
    tip.classList.add("is-visible");
  }
  function hide(rect) {
    var card = rect.closest(".chart-card");
    var tip = card ? card.querySelector(".chart-tooltip") : null;
    if (tip) tip.classList.remove("is-visible");
  }
  Array.prototype.forEach.call(document.querySelectorAll(".chart-svg rect[data-bucket]"), function (rect) {
    rect.setAttribute("tabindex", "0");
    rect.addEventListener("mouseenter", function (event) { show(rect, event); });
    rect.addEventListener("mousemove", function (event) { show(rect, event); });
    rect.addEventListener("mouseleave", function () { hide(rect); });
    rect.addEventListener("focus", function () { show(rect); });
    rect.addEventListener("blur", function () { hide(rect); });
  });
})();
</script>
<script>
(function () {
  Array.prototype.forEach.call(document.querySelectorAll("[data-quote-steps]"), function (form) {
    var steps = Array.prototype.slice.call(form.querySelectorAll("[data-step]"));
    var indicators = Array.prototype.slice.call(form.querySelectorAll("[data-step-indicator]"));
    if (!steps.length) return;
    var current = 0;

    function fields(index) {
      return Array.prototype.slice.call(steps[index].querySelectorAll("input, select, textarea")).filter(function (field) {
        return field.type !== "hidden" && !field.disabled;
      });
    }

    function invalidField(index) {
      var list = fields(index);
      for (var i = 0; i < list.length; i++) {
        if (!list[i].checkValidity()) return list[i];
      }
      return null;
    }

    function invalidFields(index) {
      return fields(index).filter(function (field) {
        return !field.checkValidity();
      });
    }

    /** "ZIP" is ambiguous when a step has several sections, so prefix it. */
    function sectionOf(field, step) {
      var sections = step.querySelectorAll(".form-section");
      if (sections.length < 2) return "";
      var name = "";
      Array.prototype.forEach.call(sections, function (heading) {
        if (heading.compareDocumentPosition(field) & Node.DOCUMENT_POSITION_FOLLOWING) {
          name = heading.textContent.trim();
        }
      });
      return name;
    }

    function fieldLabel(field, step) {
      var wrap = field.closest(".field");
      var label = "";
      if (wrap) {
        var span = wrap.querySelector("span");
        if (span) label = span.textContent.replace("*", "").trim();
      }
      if (!label) label = field.getAttribute("name") || "field";
      var section = step ? sectionOf(field, step) : "";
      return section ? section + " " + label : label;
    }

    function shake(el) {
      if (!el) return;
      el.classList.remove("is-shaking");
      void el.offsetWidth;
      el.classList.add("is-shaking");
      setTimeout(function () {
        el.classList.remove("is-shaking");
      }, 1000);
    }

    function showAlert(step, names) {
      if (!step) return;
      var alert = step.querySelector("[data-step-alert]");
      if (!alert) {
        alert = document.createElement("p");
        alert.className = "step-alert";
        alert.setAttribute("data-step-alert", "");
        alert.setAttribute("role", "alert");
        var actions = step.querySelector(".step-actions");
        if (actions) actions.parentNode.insertBefore(alert, actions);
        else step.appendChild(alert);
      }
      alert.textContent = names.length === 1 ? "Fill in: " + names[0] : "Fill in: " + names.join(", ");
      alert.hidden = false;
    }

    function clearAlert(step) {
      var alert = step && step.querySelector("[data-step-alert]");
      if (alert) alert.hidden = true;
    }

    form.addEventListener("input", function (event) {
      var step = event.target.closest ? event.target.closest("[data-step]") : null;
      if (step) clearAlert(step);
    });

    function show(index, focus) {
      current = Math.max(0, Math.min(steps.length - 1, index));
      steps.forEach(function (step, i) {
        step.hidden = i !== current;
        step.classList.toggle("is-active", i === current);
      });
      indicators.forEach(function (indicator, i) {
        indicator.classList.toggle("active", i === current);
        indicator.classList.toggle("completed", i < current);
        if (i === current) indicator.setAttribute("aria-current", "step");
        else indicator.removeAttribute("aria-current");
      });
      if (focus) {
        var first = fields(current)[0];
        if (first) first.focus({ preventScroll: true });
      }
      // Keep the new step in view: on a phone the old scroll position left the
      // customer halfway down the next step, which read like the form jumped.
      var anchor = form.querySelector(".quote-steps") || steps[current];
      if (anchor) {
        var top = anchor.getBoundingClientRect().top + window.pageYOffset - 14;
        if (window.pageYOffset > top + 4) window.scrollTo({ top: top, behavior: "smooth" });
      }
    }

    // Each step gets its own history entry, so the browser Back button walks the
    // form backwards instead of throwing the visitor off the page.
    var depth = 0;

    function go(index, focus) {
      var target = Math.max(0, Math.min(steps.length - 1, index));
      if (target === current) return;
      if (target > current) {
        depth += 1;
        history.pushState({ quoteStep: target }, "", location.href);
        show(target, focus);
        return;
      }
      if (depth > 0) {
        history.back();
        return;
      }
      show(target, focus);
    }

    window.addEventListener("popstate", function (event) {
      var step = event.state && typeof event.state.quoteStep === "number" ? event.state.quoteStep : 0;
      depth = Math.max(0, depth - 1);
      show(step, false);
    });

    history.replaceState({ quoteStep: 0 }, "", location.href);

    function missingDate(root) {
      var pickers = Array.prototype.slice.call(root.querySelectorAll('[data-date-picker][data-required]'));
      for (var i = 0; i < pickers.length; i++) {
        var input = pickers[i].querySelector('input[type="hidden"]');
        if (!input || !input.value) return pickers[i];
      }
      return null;
    }

    function flagDate(picker) {
      var message = picker.querySelector("[data-date-error]");
      if (message) message.hidden = false;
      var trigger = picker.querySelector(".date-trigger");
      if (trigger) {
        trigger.classList.add("is-invalid");
        trigger.setAttribute("aria-invalid", "true");
        trigger.focus({ preventScroll: false });
      }
      return false;
    }

    /** Year, make and model are custom widgets, so the browser cannot enforce them. */
    function vehicleGaps(step) {
      var gaps = [];
      Array.prototype.forEach.call(step.querySelectorAll("[data-vehicle-slot]"), function (slot) {
        var fields = slot.querySelector("[data-vehicle-fields]");
        if (!fields || fields.hidden) return;
        var year = slot.querySelector("[data-vehicle-year]");
        var make = slot.querySelector("[data-vehicle-make-value]");
        var model = slot.querySelector("[data-vehicle-model-value]");
        if (year && !year.value) gaps.push({ slot: slot, target: year.closest(".field"), label: "Vehicle year" });
        if (make && !make.value.trim()) gaps.push({ slot: slot, target: make.closest(".field"), label: "Make" });
        if (model && !model.value.trim()) gaps.push({ slot: slot, target: model.closest(".field"), label: "Model" });
      });
      return gaps;
    }

    function validate(index) {
      var step = steps[index];
      var bad = invalidFields(index);
      var gaps = vehicleGaps(step);
      var picker = missingDate(step);
      if (!bad.length && !picker && !gaps.length) {
        clearAlert(step);
        return true;
      }
      var names = bad.map(function (field) { return fieldLabel(field, step); });
      gaps.forEach(function (gap) {
        if (names.indexOf(gap.label) === -1) names.push(gap.label);
        shake(gap.target);
      });
      bad.forEach(function (field) {
        shake(field.closest(".field") || field);
      });
      if (bad.length) {
        bad[0].reportValidity();
        bad[0].focus({ preventScroll: false });
      }
      if (picker) {
        flagDate(picker);
        names.push("Pickup date");
        shake(picker.closest(".field") || picker);
      }
      showAlert(step, names);
      return false;
    }

    form.addEventListener("click", function (event) {
      var next = event.target.closest("[data-next-step]");
      if (next) {
        event.preventDefault();
        if (!validate(current)) return;
        go(current + 1, true);
        return;
      }
      var prev = event.target.closest("[data-prev-step]");
      if (prev) {
        event.preventDefault();
        go(current - 1, true);
        return;
      }
      var target = event.target.closest("[data-step-target]");
      if (target) {
        event.preventDefault();
        var index = Number(target.getAttribute("data-step-target")) - 1;
        if (index !== current) go(index, true);
      }
    });

    form.addEventListener("submit", function (event) {
      for (var i = 0; i < steps.length; i++) {
        if (validate(i)) continue;
        event.preventDefault();
        show(i, true);
        return;
      }
    });

    show(0, false);
  });
})();
</script>
<script>
(function () {
  function initVehicleCatalog(root) {
    var type = root.querySelector("[data-vehicle-type]");
    var year = root.querySelector("[data-vehicle-year]");
    var makeInput = root.querySelector("[data-vehicle-make-input]");
    var makeToggle = root.querySelector("[data-vehicle-make-toggle]");
    var makeList = root.querySelector("[data-vehicle-make-list]");
    var makeValue = root.querySelector("[data-vehicle-make-value]");
    var modelInput = root.querySelector("[data-vehicle-model-input]");
    var modelToggle = root.querySelector("[data-vehicle-model-toggle]");
    var modelList = root.querySelector("[data-vehicle-model-list]");
    var modelValue = root.querySelector("[data-vehicle-model-value]");
    if (!type || !year || !makeInput || !makeToggle || !makeList || !makeValue || !modelInput || !modelToggle || !modelList || !modelValue) return;

    var makes = [];
    var models = [];
    var makeSelected = makeValue.value || "";
    var modelSelected = modelValue.value || "";
    var modelRequest = 0;

    function createCombobox(input, toggle, list, hidden, getValues, onSelect) {
      var active = -1;
      var current = hidden.value || "";

      function filtered(query) {
        var q = query.trim().toLowerCase();
        var values = getValues();
        if (!q) return values.slice(0, 50);
        var starts = [];
        var contains = [];
        for (var i = 0; i < values.length; i++) {
          var value = values[i];
          var lower = value.toLowerCase();
          if (lower.indexOf(q) === 0) starts.push(value);
          else if (lower.indexOf(q) > 0) contains.push(value);
        }
        return starts.concat(contains).slice(0, 50);
      }

      function render(query) {
        list.innerHTML = "";
        var q = query.trim();
        var values = filtered(q);
        var exact = false;
        for (var i = 0; i < values.length; i++) {
          if (values[i].toLowerCase() === q.toLowerCase()) { exact = true; break; }
        }
        if (q && !exact) {
          var custom = document.createElement("li");
          custom.className = "vehicle-combobox-option is-custom";
          custom.textContent = 'Use "' + q + '" as custom';
          custom.setAttribute("role", "option");
          custom.addEventListener("mousedown", function (event) { event.preventDefault(); });
          custom.addEventListener("click", function () { select(q); });
          list.appendChild(custom);
        }
        values.forEach(function (value) {
          var item = document.createElement("li");
          item.className = "vehicle-combobox-option";
          if (value === current) item.classList.add("is-selected");
          item.textContent = value;
          item.setAttribute("role", "option");
          item.addEventListener("mousedown", function (event) { event.preventDefault(); });
          item.addEventListener("click", function () { select(value); });
          list.appendChild(item);
        });
        if (!list.children.length) {
          var empty = document.createElement("li");
          empty.className = "vehicle-combobox-empty";
          empty.textContent = "No matches — type a custom value";
          list.appendChild(empty);
        }
        list.hidden = false;
        active = -1;
      }

      function select(value) {
        current = value || "";
        hidden.value = current;
        input.value = current;
        list.hidden = true;
        onSelect(current);
      }

      function open() {
        if (input.disabled) return;
        render(input.value);
      }

      input.addEventListener("focus", open);
      input.addEventListener("click", open);
      input.addEventListener("input", function () {
        hidden.value = "";
        current = "";
        render(input.value);
        onSelect("");
      });
      input.addEventListener("keydown", function (event) {
        var options = Array.prototype.slice.call(list.querySelectorAll(".vehicle-combobox-option"));
        if (event.key === "ArrowDown") {
          event.preventDefault();
          if (list.hidden) render(input.value);
          options = Array.prototype.slice.call(list.querySelectorAll(".vehicle-combobox-option"));
          active = Math.min(options.length - 1, active + 1);
          options.forEach(function (item, index) { item.classList.toggle("is-active", index === active); });
          if (options[active]) options[active].scrollIntoView({ block: "nearest" });
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          options = Array.prototype.slice.call(list.querySelectorAll(".vehicle-combobox-option"));
          active = Math.max(0, active - 1);
          options.forEach(function (item, index) { item.classList.toggle("is-active", index === active); });
          if (options[active]) options[active].scrollIntoView({ block: "nearest" });
        } else if (event.key === "Enter") {
          if (!list.hidden && options[active]) {
            event.preventDefault();
            options[active].click();
          }
        } else if (event.key === "Escape") {
          list.hidden = true;
        }
      });
      input.addEventListener("blur", function () {
        setTimeout(function () {
          list.hidden = true;
          var value = input.value.trim();
          if (value && !current) select(value);
        }, 120);
      });
      toggle.addEventListener("click", function () {
        if (input.disabled) return;
        input.focus();
        open();
      });
      list.addEventListener("mousedown", function (event) { event.preventDefault(); });

      return {
        setCurrent: function (value) {
          current = value || "";
          hidden.value = current;
          input.value = current;
        },
        enable: function (enabled) {
          input.disabled = !enabled;
          toggle.disabled = !enabled;
        },
        clear: function () {
          current = "";
          hidden.value = "";
          input.value = "";
          list.hidden = true;
        }
      };
    }

    function clearModels() {
      models = [];
      modelBox.clear();
      modelBox.enable(false);
    }

    var makeBox = createCombobox(makeInput, makeToggle, makeList, makeValue, function () { return makes; }, function (value) {
      makeSelected = value;
      modelSelected = "";
      modelBox.clear();
      if (value) loadModels(); else clearModels();
    });

    var modelBox = createCombobox(modelInput, modelToggle, modelList, modelValue, function () { return models; }, function (value) {
      modelSelected = value;
    });

    function loadMakes() {
      makeBox.enable(false);
      modelBox.enable(false);
      var typeValue = type.value || "car";
      fetch("/api/vehicles/makes?type=" + encodeURIComponent(typeValue) + "&v=2")
        .then(function (response) { return response.ok ? response.json() : { makes: [] }; })
        .then(function (data) {
          makes = data.makes || [];
          makeBox.enable(true);
          makeBox.setCurrent(makeSelected);
          if (makeSelected) loadModels(); else clearModels();
        })
        .catch(function () {
          makes = [];
          makeBox.enable(true);
          makeBox.setCurrent(makeSelected);
          clearModels();
        });
    }

    function loadModels() {
      var makeKey = makeSelected;
      var yearValue = year.value;
      var request = ++modelRequest;
      if (!makeKey) { clearModels(); return; }
      modelBox.enable(false);
      var url = "/api/vehicles/models?make=" + encodeURIComponent(makeKey) + "&type=" + encodeURIComponent(type.value || "car") + "&v=2";
      if (yearValue) url += "&year=" + encodeURIComponent(yearValue);
      fetch(url)
        .then(function (response) { return response.ok ? response.json() : { models: [] }; })
        .then(function (data) {
          if (request !== modelRequest) return;
          models = data.models || [];
          modelBox.enable(true);
          modelBox.setCurrent(modelSelected);
          modelSelected = "";
        })
        .catch(function () {
          if (request !== modelRequest) return;
          models = [];
          modelBox.enable(true);
          modelBox.setCurrent(modelSelected);
        });
    }

    year.addEventListener("change", function () {
      modelSelected = "";
      modelBox.clear();
      loadModels();
    });

    type.addEventListener("change", function () {
      makeSelected = "";
      modelSelected = "";
      makeBox.clear();
      modelBox.clear();
      loadMakes();
    });

    loadMakes();
  }

  window.__initVehicleCatalog = initVehicleCatalog;
  Array.prototype.forEach.call(document.querySelectorAll("[data-vehicle-catalog]"), initVehicleCatalog);
})();
</script>
${options.admin
      ? ""
      : `<div class="lightbox" id="lightbox" hidden>
  <button class="lightbox-close" type="button" aria-label="Close image">×</button>
  <figure class="lightbox-body">
    <img class="lightbox-img" alt="">
    <figcaption class="lightbox-caption"></figcaption>
  </figure>
</div>
<script>
(function () {
  var box = document.getElementById("lightbox");
  if (!box) return;
  var img = box.querySelector(".lightbox-img");
  var caption = box.querySelector(".lightbox-caption");
  var closeBtn = box.querySelector(".lightbox-close");

  function open(source, text) {
    img.src = source;
    img.alt = text || "";
    caption.textContent = text || "";
    box.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  }

  function close() {
    box.hidden = true;
    img.removeAttribute("src");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", function (event) {
    var item = event.target.closest ? event.target.closest("[data-lightbox]") : null;
    if (item) {
      event.preventDefault();
      open(item.getAttribute("data-lightbox"), item.getAttribute("data-lightbox-caption"));
      return;
    }
    if (!box.hidden && event.target === box) close();
  });

  closeBtn.addEventListener("click", close);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !box.hidden) close();
    if ((event.key === "Enter" || event.key === " ") && event.target.closest && event.target.closest("[data-lightbox]")) {
      event.preventDefault();
      var item = event.target.closest("[data-lightbox]");
      open(item.getAttribute("data-lightbox"), item.getAttribute("data-lightbox-caption"));
    }
  });
})();
</script>`}
${options.admin
      ? `<script>
(function () {
  var match = document.cookie.match(/(?:^|; )chs_csrf=([^;]+)/);
  var token = match ? decodeURIComponent(match[1]) : "";
  if (!token) return;

  // stamp every POST form so a plain submit carries the token too
  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || form.tagName !== "FORM") return;
    if ((form.getAttribute("method") || "get").toLowerCase() !== "post") return;
    if (form.querySelector('input[name="csrf"]')) return;
    var input = document.createElement("input");
    input.type = "hidden";
    input.name = "csrf";
    input.value = token;
    form.appendChild(input);
  }, true);

  // and every fetch POST, which is how the modal saves
  var nativeFetch = window.fetch;
  window.fetch = function (input, init) {
    var options = init || {};
    if ((options.method || "GET").toUpperCase() === "POST") {
      var headers = new Headers(options.headers || {});
      if (!headers.has("x-csrf-token")) headers.set("x-csrf-token", token);
      options.headers = headers;
    }
    return nativeFetch(input, options);
  };
})();
</script>`
      : ""}
${!options.admin
      ? `<script>
(function () {
  // Every form carries where this visit came from, so the database knows the channel.
  // The touch comes from the head script, which remembers it across pages and days.
  var attr = window.chsAttr || {};

  function stamp() {
    Array.prototype.forEach.call(document.querySelectorAll("form"), function (form) {
      if ((form.getAttribute("method") || "get").toLowerCase() !== "post") return;
      [
        ["utm_source", attr.source === "direct" ? "" : attr.source],
        ["utm_medium", attr.medium === "none" ? "" : attr.medium],
        ["utm_campaign", attr.campaign],
        ["click_id", attr.click_id],
        ["click_type", attr.click_type],
      ].forEach(function (pair) {
        if (!pair[1]) return;
        if (form.querySelector('input[name="' + pair[0] + '"]')) return;
        var input = document.createElement("input");
        input.type = "hidden";
        input.name = pair[0];
        input.value = pair[1];
        form.appendChild(input);
      });
    });
  }

  stamp();
  document.addEventListener("submit", stamp, true);
})();
</script>`
      : ""}
</body>
</html>`;
}

export interface QuoteFormValues {
  name?: string;
  email?: string;
  phone?: string;
  origin_zip?: string;
  dest_zip?: string;
  transport_type?: string;
  vehicle_year?: string;
  vehicle_make?: string;
  vehicle_model?: string;
  vin?: string;
  condition?: string;
  available_date?: string;
  notes?: string;
}

export function datePicker(name: string, value: string, allowPast = false, required = false): string {
  const label = value ? dateOnlyShort(value) : "Select a date";
  return `<div class="date-picker" data-date-picker data-allow-past="${allowPast ? "true" : "false"}"${required ? ' data-required="true"' : ""}>
  <input type="hidden" name="${esc(name)}" value="${esc(value)}">
  <input type="hidden" name="${esc(name)}_asap" value="" data-asap>
  <button type="button" class="date-trigger" aria-haspopup="dialog" aria-expanded="false"${required ? ' aria-required="true"' : ""}>
    <span class="date-value">${esc(label)}</span>
    <svg class="date-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>
  </button>
  ${required ? `<p class="field-error" data-date-error role="alert" hidden>Choose a pickup date.</p>` : ""}
  <div class="date-popover" role="dialog" aria-label="Choose a date">
    <div class="date-head">
      <button type="button" class="date-nav date-prev" aria-label="Previous month">‹</button>
      <strong class="date-title"></strong>
      <button type="button" class="date-nav date-next" aria-label="Next month">›</button>
    </div>
    <div class="date-weekdays">${["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => `<span>${day}</span>`).join("")}</div>
    <div class="date-grid"></div>
    <div class="date-foot">
      <button type="button" class="date-today">Today</button>
      <button type="button" class="date-clear">Clear</button>
    </div>
  </div>
</div>`;
}

const VEHICLE_YEARS = Array.from({ length: 128 }, (_, index) => String(2027 - index));

/** Visible choice cards instead of a dropdown. */
function choiceCards(
  name: string,
  label: string,
  options: [string, string, string][],
  current: string,
  layout: "stack" | "row2" | "row3" = "stack",
): string {
  const modifier = layout === "row3" ? " choice-picker--three" : layout === "row2" ? " choice-picker--row" : "";
  return `<div class="choice-picker${modifier}" role="radiogroup" aria-label="${esc(label)}">${options
    .map(
      ([optionValue, title, note]) => `<label class="choice-option">
        <input type="radio" name="${name}" value="${optionValue}"${current === optionValue ? " checked" : ""}>
        <span class="choice-card">
          <strong>${esc(title)}</strong>
          <span class="choice-note">${esc(note)}</span>
        </span>
      </label>`,
    )
    .join("")}</div>`;
}

/** Small "i" badge whose description appears on hover or keyboard focus. */
export function infoTip(text: string): string {
  return `<span class="info-tip" tabindex="0" role="note" aria-label="${esc(text)}">i<span class="info-tip-body">${esc(text)}</span></span>`;
}

/** Three visible choices instead of a dropdown — the condition changes the price. */
export function conditionPicker(current: string | undefined, name = "condition"): string {
  const value = current === "non-running" ? "inoperable_steer_roll" : (current ?? "running");
  return choiceCards(name, "Vehicle condition", [
    ["running", "Run and drive", "Starts and moves under its own power"],
    ["inoperable_steer_roll", "Inoperable — steers and rolls", "Rolls and steers, but does not run"],
    ["inoperable_no_steer", "Inoperable — does not steer or roll", "Does not steer or roll, or no keys"],
  ], value, "row3");
}

/** Open or enclosed, side by side — it changes the price. */
export function transportPicker(current: string | undefined): string {
  return choiceCards(
    "transport_type",
    "Transport",
    [
      ["open", "Open trailer", "Most economical — daily drivers and dealer inventory"],
      ["enclosed", "Enclosed trailer", "Hard-sided protection for classics and exotics"],
    ],
    current === "enclosed" ? "enclosed" : "open",
    "row2",
  );
}

export function quoteForm(values: QuoteFormValues = {}, error?: string): string {
  const v = (key: keyof QuoteFormValues) => esc(values[key] ?? "");
  const condition = values.condition || "running";
  return `<form class="quote-form" method="post" action="/get-quote" enctype="multipart/form-data" novalidate data-quote-steps>
  ${error ? `<p class="form-error">${esc(error)}</p>` : ""}
  <div class="quote-steps" aria-label="Quote progress">
    <button type="button" class="quote-step-indicator active" data-step-indicator="1" data-step-target="1" aria-current="step">
      <span class="quote-step-num">1</span><span class="quote-step-label">Destination</span>
    </button>
    <span class="quote-step-dots" aria-hidden="true"></span>
    <button type="button" class="quote-step-indicator" data-step-indicator="2" data-step-target="2">
      <span class="quote-step-num">2</span><span class="quote-step-label">Vehicle</span>
    </button>
    <span class="quote-step-dots" aria-hidden="true"></span>
    <button type="button" class="quote-step-indicator" data-step-indicator="3" data-step-target="3">
      <span class="quote-step-num">3</span><span class="quote-step-label">Date</span>
    </button>
  </div>

  <section class="quote-step" data-step="1">
    <div class="field-row">
      <label class="field">
        <span>Pickup ZIP *</span>
        <input name="origin_zip" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" required value="${v("origin_zip")}" placeholder="e.g. 33101" data-zip-check>
        <span class="zip-note" data-zip-note role="status"></span>
      </label>
      <label class="field">
        <span>Delivery ZIP *</span>
        <input name="dest_zip" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" required value="${v("dest_zip")}" placeholder="e.g. 10001" data-zip-check>
        <span class="zip-note" data-zip-note role="status"></span>
      </label>
    </div>

    <div class="field">
      <span>Transport</span>
      ${transportPicker(values.transport_type)}
    </div>

    <button class="btn btn-accent btn-block" type="button" data-next-step>Start my instant quote</button>
  </section>

  <section class="quote-step" data-step="2" data-vehicle-catalog hidden>
    <div class="vehicle-slot" data-vehicle-slot>
    <div class="vehicle-summary" data-vehicle-summary hidden>
      <span data-vehicle-summary-text></span>
      <button class="btn btn-ghost btn-small" type="button" data-edit-vehicle>Edit</button>
    </div>
    <div data-vehicle-fields>
    <div class="field-row">
      <label class="field">
        <span>Vehicle type *</span>
        <select class="vehicle-select" name="vehicle_type" data-vehicle-type>
          <option value="car">Car / Truck / SUV</option>
          <option value="motorcycle">Motorcycle</option>
        </select>
      </label>
      <div class="field">
        <span>Vehicle year *</span>
        <div class="year-dropdown" data-year-dropdown>
          <input type="hidden" name="vehicle_year" data-vehicle-year value="${v("vehicle_year")}">
          <button type="button" class="year-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="Vehicle year">
            <span data-year-label>${values.vehicle_year ? v("vehicle_year") : "Select year"}</span>
            <span class="vehicle-combobox-chevron" aria-hidden="true"></span>
          </button>
          <ul class="year-list" role="listbox" aria-label="Vehicle year" data-year-list hidden>
            ${VEHICLE_YEARS.map(
    (year) =>
      `<li role="option" class="year-option${values.vehicle_year === year ? " is-selected" : ""}" data-year="${year}" tabindex="-1" aria-selected="${values.vehicle_year === year ? "true" : "false"}">${year}</li>`,
  ).join("")}
            ${values.vehicle_year && !VEHICLE_YEARS.includes(values.vehicle_year) ? `<li role="option" class="year-option is-selected" data-year="${v("vehicle_year")}" tabindex="-1" aria-selected="true">${v("vehicle_year")}</li>` : ""}
          </ul>
        </div>
      </div>
    </div>

    <div class="field-row">
      <div class="field">
        <span>Make *</span>
        <div class="vehicle-combobox" data-vehicle-make>
          <input class="vehicle-combobox-input" type="text" autocomplete="off" aria-label="Make" placeholder="Type to filter makes" data-vehicle-make-input value="${v("vehicle_make")}" disabled>
          <button class="vehicle-combobox-toggle" type="button" aria-label="Show makes" data-vehicle-make-toggle disabled>
            <span class="vehicle-combobox-chevron" aria-hidden="true"></span>
          </button>
          <ul class="vehicle-combobox-list" role="listbox" data-vehicle-make-list hidden></ul>
        </div>
        <input type="hidden" name="vehicle_make" data-vehicle-make-value value="${v("vehicle_make")}">
      </div>
      <div class="field">
        <span>Model *</span>
        <div class="vehicle-combobox" data-vehicle-model>
          <input class="vehicle-combobox-input" type="text" autocomplete="off" aria-label="Model" placeholder="Type to filter models" data-vehicle-model-input value="${v("vehicle_model")}" disabled>
          <button class="vehicle-combobox-toggle" type="button" aria-label="Show models" data-vehicle-model-toggle disabled>
            <span class="vehicle-combobox-chevron" aria-hidden="true"></span>
          </button>
          <ul class="vehicle-combobox-list" role="listbox" data-vehicle-model-list hidden></ul>
        </div>
        <input type="hidden" name="vehicle_model" data-vehicle-model-value value="${v("vehicle_model")}">
      </div>
    </div>

    <div class="field-row">
      <label class="field"><span>VIN${infoTip("17 characters on the dashboard or driver's door. Optional — it speeds up dispatch.")}</span><input name="vin" maxlength="17" value="${v("vin")}" placeholder="17 characters (optional)"></label>
    </div>

    <div class="field">
      <span>Vehicle condition</span>
      ${conditionPicker(condition)}
    </div>
    </div>
    </div>

    <div class="extra-vehicles" data-extra-vehicles></div>
    <button class="btn btn-ghost btn-small btn-inline" type="button" data-add-vehicle>+ Add another vehicle</button>
    <p class="form-error" data-vehicle-error role="alert" hidden></p>
    <p class="form-note" data-vehicle-limit role="status" hidden>You already have 10 vehicles on this quote. Call us at <a href="tel:${site.phone.replace(/[^0-9+]/g, "")}">${esc(site.phone)}</a> and we will book the rest for you.</p>

    <template data-vehicle-template>
      <fieldset class="extra-vehicle" data-vehicle-catalog data-vehicle-slot>
        <legend>Vehicle <span data-vehicle-number></span><button class="btn btn-ghost btn-small" type="button" data-remove-vehicle>Remove</button></legend>
        <div class="vehicle-summary" data-vehicle-summary hidden>
          <span data-vehicle-summary-text></span>
          <button class="btn btn-ghost btn-small" type="button" data-edit-vehicle>Edit</button>
        </div>
        <div data-vehicle-fields>
        <div class="field-row">
          <label class="field"><span>Vehicle type *</span>
            <select class="vehicle-select pretty-select-native" name="vehicle_type___INDEX__" data-vehicle-type>
              <option value="car">Car / Truck / SUV</option>
              <option value="motorcycle">Motorcycle</option>
            </select>
          </label>
          <div class="field"><span>Vehicle year *</span>
            <div class="year-dropdown" data-year-dropdown>
              <input type="hidden" name="vehicle_year___INDEX__" data-vehicle-year value="">
              <button type="button" class="year-trigger" aria-haspopup="listbox" aria-expanded="false" aria-label="Vehicle year">
                <span data-year-label>Select year</span>
                <span class="vehicle-combobox-chevron" aria-hidden="true"></span>
              </button>
              <ul class="year-list" role="listbox" aria-label="Vehicle year" data-year-list hidden></ul>
            </div>
          </div>
        </div>
        <div class="field-row">
          <div class="field"><span>Make *</span>
            <div class="vehicle-combobox" data-vehicle-make>
              <input class="vehicle-combobox-input" type="text" autocomplete="off" aria-label="Make" placeholder="Type to filter makes" data-vehicle-make-input>
              <button class="vehicle-combobox-toggle" type="button" aria-label="Show makes" data-vehicle-make-toggle><span class="vehicle-combobox-chevron" aria-hidden="true"></span></button>
              <ul class="vehicle-combobox-list" role="listbox" data-vehicle-make-list hidden></ul>
            </div>
            <input type="hidden" name="vehicle_make___INDEX__" data-vehicle-make-value>
          </div>
          <div class="field"><span>Model *</span>
            <div class="vehicle-combobox" data-vehicle-model>
              <input class="vehicle-combobox-input" type="text" autocomplete="off" aria-label="Model" placeholder="Type to filter models" data-vehicle-model-input disabled>
              <button class="vehicle-combobox-toggle" type="button" aria-label="Show models" data-vehicle-model-toggle disabled><span class="vehicle-combobox-chevron" aria-hidden="true"></span></button>
              <ul class="vehicle-combobox-list" role="listbox" data-vehicle-model-list hidden></ul>
            </div>
            <input type="hidden" name="vehicle_model___INDEX__" data-vehicle-model-value>
          </div>
        </div>
        <div class="field-row">
          <label class="field"><span>VIN</span><input name="vin___INDEX__" maxlength="17" placeholder="17 characters (optional)"></label>
        </div>
        <div class="field"><span>Condition</span>
          ${conditionPicker(undefined, "condition___INDEX__")}
        </div>
        </div>
      </fieldset>
    </template>

    <div class="field">
      <span>Vehicle photos (optional)</span>
      <div class="photo-upload">
        <label class="photo-drop">
          <input class="photo-input" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple>
          <span class="photo-plus" aria-hidden="true">+</span>
          <strong>Add vehicle photos</strong>
          <span class="photo-sub">Optional · up to 5 photos · JPEG, PNG, WebP or HEIC · 10 MB each</span>
        </label>
        <div class="photo-preview" hidden></div>
        <p class="photo-count muted small" hidden></p>
        <p class="photo-warning" role="status" hidden></p>
        <p class="photo-error form-error" role="alert" hidden></p>
      </div>
    </div>

    <div class="step-actions">
      <button class="btn btn-ghost" type="button" data-prev-step>Back</button>
      <button class="btn btn-accent" type="button" data-next-step>Continue to date</button>
    </div>
  </section>

  <section class="quote-step" data-step="3" hidden>
    <div class="field">
      <span>When is the vehicle ready for pickup? *</span>
      ${datePicker("available_date", values.available_date ?? "", false, true)}
    </div>

    <div class="field-row">
      <label class="field">
        <span>Name</span>
        <input name="name" required value="${v("name")}" autocomplete="name">
      </label>
      <label class="field">
        <span>Email</span>
        <input name="email" type="email" required value="${v("email")}" autocomplete="email">
      </label>
      <label class="field">
        <span>Phone Number</span>
        <input name="phone" required value="${v("phone")}" autocomplete="tel" placeholder="(305) 555-0134">
      </label>
    </div>

    <label class="field">
      <span>Anything we should know?</span>
      <textarea name="notes" rows="3" placeholder="Modifications, tight access, second vehicle…">${v("notes")}</textarea>
    </label>

    <div class="step-actions">
      <button class="btn btn-ghost" type="button" data-prev-step>Back</button>
      <button class="btn btn-accent" type="submit">See my Quote</button>
    </div>
    <p class="form-note">No card needed. We quote from your route, then a dispatcher confirms the pickup window.</p>
  </section>
</form>`;
}


export function homePage(): string {
  return layout({
    title: "Bond Auto Transport — vehicle transport with a real dispatch desk",
    description:
      "Instant vehicle shipping estimates for open and enclosed transport. Nationwide pickup, vetted carriers, and a dispatch team you can actually reach.",
    canonical: "/",
    body: `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow">Nationwide vehicle transport</p>
      <h1>Move a car without the runaround.</h1>
      <p class="lede">Get a real price from your route in under a minute, then a dispatcher confirms the pickup window. Open or enclosed, running or not, one car or a whole lot.</p>
      <ul class="ticks">
        <li>Instant estimate, no card required</li>
        <li>Vetted carriers with active insurance</li>
        <li>One dispatcher owns your order start to finish</li>
      </ul>
    </div>
    <div class="hero-card">
      <h2>Get your price</h2>
      ${quoteForm()}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap trust-row">
    <div><strong>${esc(site.mc)}</strong><span>Broker authority</span></div>
    <div><strong>${esc(site.dot)}</strong><span>Registered carrier network</span></div>
    <div><strong>48 states</strong><span>Pickup coverage</span></div>
    <div><strong>7 days</strong><span>Dispatch availability</span></div>
  </div>
</section>

${homepagePhotoStrip()}

<section class="wrap section">
  <h2 class="section-title">Three steps, no phone tag</h2>
  <ol class="steps">
    <li><span class="step-num">1</span><h3>Tell us the route</h3><p>Two ZIPs and the vehicle. That is enough to price it.</p></li>
    <li><span class="step-num">2</span><h3>Confirm the window</h3><p>A dispatcher calls or emails within one business hour with the pickup window and the carrier.</p></li>
    <li><span class="step-num">3</span><h3>Track it to the door</h3><p>You get the carrier, the driver contact and status updates until it is delivered.</p></li>
  </ol>
</section>

<section class="wrap section">
  <h2 class="section-title">What we move</h2>
  <div class="cards">
    <a class="card" href="/open-vehicle-transport"><h3>Open transport</h3><p>The default for daily drivers and dealer inventory. Best price per mile.</p></a>
    <a class="card" href="/enclosed-vehicle-transport"><h3>Enclosed transport</h3><p>Hard-sided trailers for classics, exotics and anything you would not park outside.</p></a>
    <a class="card" href="/services/expedited"><h3>Expedited pickup</h3><p>When the vehicle has to move this week and waiting for a full load is not an option.</p></a>
    <a class="card" href="/services/door-to-door"><h3>Door to door</h3><p>Residential pickup and delivery where the truck can legally reach.</p></a>
  </div>
</section>

<section class="wrap section">
  <h2 class="section-title">Why people call us back</h2>
  <div class="cards">
    <div class="card"><h3>Dispatchers, not a queue</h3><p>You get a name and a direct line. The same person owns your order until delivery.</p></div>
    <div class="card"><h3>Carriers we can vouch for</h3><p>Active MC authority, current insurance, and a track record on the lane before we assign.</p></div>
    <div class="card"><h3>No surprise line items</h3><p>The quote breaks down base rate, condition fee and deposit. Nothing appears later.</p></div>
  </div>
</section>
`,
  });
}

function transitEstimate(distance: number): string {
  if (distance < 300) return "1–2 days";
  if (distance < 800) return "2–4 days";
  if (distance < 1500) return "3–5 days";
  return "5–7 days";
}

/** What the database stored for a new lead, echoed to GA4 so both sides match. */
export interface QuoteConversion {
  leadId: number;
  orderNumber?: string;
  source: string;
  medium: string;
  campaign: string;
  clickType: string;
  hasClickId: boolean;
}

/**
 * The `quote_shown` conversion: one per saved lead. Its parameters are the values
 * written to the database, so a GA4 conversion can be matched to the admin record
 * by `lead_id` / `order_number`, and its source is the one the lead was stored with.
 */
function quoteConversionScript(conversion: QuoteConversion, result?: { total: number; deposit: number; distance: number; transport: string; vehicles?: number; originState?: string | null; destState?: string | null }): string {
  const payload = {
    lead_id: String(conversion.leadId),
    order_number: conversion.orderNumber ?? "",
    priced: result ? "yes" : "no",
    lead_source: conversion.source,
    lead_medium: conversion.medium,
    lead_campaign: conversion.campaign,
    lead_click_type: conversion.clickType,
    lead_has_click_id: conversion.hasClickId ? "yes" : "no",
    ...(result
      ? {
        value: result.total,
        currency: "USD",
        deposit: result.deposit,
        distance_miles: result.distance,
        transport: result.transport,
        vehicles: result.vehicles ?? 1,
        origin_state: result.originState ?? "",
        dest_state: result.destState ?? "",
      }
      : {}),
  };
  return `<script>
(function () {
  var payload = ${JSON.stringify(payload).replace(/</g, "\\u003c")};
  payload.page_path = location.pathname;
  // A reload of the result page must not count the same lead twice.
  var key = "chs_conv_" + payload.lead_id;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (error) {}
  if (typeof window.gtag === "function") window.gtag("event", "quote_shown", payload);
})();
</script>`;
}

/**
 * The `booking_submitted` conversion: one per booking the server accepted. Values
 * come from the stored order, so GA4 and the admin agree on number, price and source.
 */
export function bookingConversionScript(order: {
  id: number;
  number: string;
  price: number;
  lead_id: number | null;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  click_id: string | null;
  transport_type: string | null;
  origin_state: string | null;
  dest_state: string | null;
  distance_miles: number | null;
}): string {
  const payload = {
    order_number: order.number,
    lead_id: order.lead_id ? String(order.lead_id) : "",
    from_quote: order.lead_id ? "yes" : "no",
    value: order.price,
    currency: "USD",
    lead_source: order.source || "direct",
    lead_medium: order.medium || "none",
    lead_campaign: order.campaign || "",
    lead_has_click_id: order.click_id ? "yes" : "no",
    transport: order.transport_type || "",
    origin_state: order.origin_state || "",
    dest_state: order.dest_state || "",
    distance_miles: order.distance_miles ?? 0,
  };
  return `<script>
(function () {
  var payload = ${JSON.stringify(payload).replace(/</g, "\\u003c")};
  var key = "chs_book_" + payload.order_number;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (error) {}
  if (typeof window.gtag === "function") window.gtag("event", "booking_submitted", payload);
})();
</script>`;
}

export function quotePage(options: {
  values: QuoteFormValues;
  leadId?: number;
  orderToken?: string;
  result?: {
    origin: string;
    destination: string;
    distance: number;
    transport: string;
    total: number;
    deposit: number;
    breakdown: string;
    vehicles?: number;
    originState?: string | null;
    destState?: string | null;
    units?: {
      label: string;
      condition: string;
      conditionValue: string;
      year: string;
      make: string;
      model: string;
      price: number;
    }[];
    estimated: boolean;
  };
  error?: string;
  /** Set only when this request saved a new lead: the page then reports one conversion. */
  conversion?: QuoteConversion;
}): string {
  const result = options.result;

  if (result) {
    const QUOTE_KEYS = [
      "name",
      "email",
      "phone",
      "origin_zip",
      "dest_zip",
      "transport_type",
      "vehicle_year",
      "vehicle_make",
      "vehicle_model",
      "condition",
      "available_date",
      "notes",
    ] as const;
    const hiddenFor = (omit: readonly string[] = []) =>
      [
        options.leadId ? `<input type="hidden" name="lead_id" value="${options.leadId}">` : "",
        options.orderToken ? `<input type="hidden" name="order_token" value="${esc(options.orderToken)}">` : "",
        ...QUOTE_KEYS.filter((key) => !omit.includes(key)).map(
          (key) => `<input type="hidden" name="${key}" value="${esc(options.values[key] ?? "")}">`,
        ),
      ].join("");
    const unitHidden = (skip = -1) =>
      (result.units ?? [])
        .filter((_, index) => index !== skip)
        .map((unit, index) => {
          const suffix = index === 0 ? "" : `_${index + 1}`;
          return `<input type="hidden" name="vehicle_year${suffix}" value="${esc(unit.year)}"><input type="hidden" name="vehicle_make${suffix}" value="${esc(unit.make)}"><input type="hidden" name="vehicle_model${suffix}" value="${esc(unit.model)}"><input type="hidden" name="condition${suffix}" value="${esc(unit.conditionValue)}">`;
        })
        .join("");
    const VEHICLE_KEYS = ["vehicle_year", "vehicle_make", "vehicle_model", "condition"];
    const hidden = hiddenFor();
    const hiddenBase = hiddenFor(VEHICLE_KEYS);
    let rowId = 0;
    const editRow = (label: string, value: string, omit: readonly string[], editor: string) => {
      rowId += 1;
      const id = `quote-edit-${rowId}`;
      return `<div class="summary-row-edit">
          <dt>${esc(label)}</dt>
          <dd>
            <input type="checkbox" id="${id}" class="summary-edit-toggle">
            <div class="summary-view">
              <span>${value}</span>
              <label class="field-edit-btn" for="${id}" title="Edit ${esc(label)}" aria-label="Edit ${esc(label)}">✎</label>
            </div>
            <form class="summary-editor" method="post" action="/quote/refresh">
              ${hiddenFor(omit)}
              ${editor}
              <div class="summary-editor-actions">
                <label class="btn btn-ghost btn-small" for="${id}">Cancel</label>
                <button class="btn btn-accent btn-small" type="submit">Update price</button>
              </div>
            </form>
          </dd>
        </div>`;
    };
    const vehicle =
      [options.values.vehicle_year, options.values.vehicle_make, options.values.vehicle_model]
        .filter(Boolean)
        .join(" ") || "Vehicle";

    return layout({
      title: "Your quote — Bond Auto Transport",
      description: `Your ${result.transport.toLowerCase()} quote from ${result.origin} to ${result.destination}.`,
      canonical: "/get-quote",
      body: `
<section class="wrap section">
  <div class="summary-grid">
    <div class="summary-main">
      <p class="eyebrow">Your quote</p>
      <h1 class="page-title">Your price is ready.</h1>

      <div class="summary-notice">
        <strong class="is-free">No payment is required to book.</strong>
        <p>A dispatcher reviews every quote and confirms the carrier and pickup window before anything is charged.</p>
      </div>

      <div class="summary-meta">
        <span>Service type<strong>Door to door</strong></span>
        <span>Insurance<strong>Carrier cargo included</strong></span>
        <span>Transport<strong>${esc(result.transport)}</strong></span>
      </div>

      ${options.conversion ? quoteConversionScript(options.conversion, result) : ""}
      <div class="summary-price-card">
        <div class="summary-price-head">
          <p class="eyebrow">Your quoted price</p>
          <span class="badge badge-free">No card required</span>
        </div>
        <p class="summary-price">${money(result.total)}</p>
        <p class="muted small">${esc(result.origin)} → ${esc(result.destination)} · ${result.distance.toLocaleString()} miles</p>
        <ul class="breakdown">
          <li><span>Base rate</span><span>$${esc(result.breakdown)}</span></li>
          <li><span>Deposit to reserve</span><span>${money(result.deposit)}</span></li>
          <li><span>Balance at delivery</span><span>${money(Math.max(0, result.total - result.deposit))}</span></li>
          <li class="breakdown-sum"><span>Total</span><span>${money(result.total)}</span></li>
          <li><span>Due now</span><span class="is-free">$0</span></li>
        </ul>
        <form method="post" action="/quote">
          ${(result.units?.length ?? 0) > 1 ? hiddenBase + unitHidden() : hidden}
          <button class="btn btn-accent btn-block" type="submit">Continue Booking</button>
        </form>
        <p class="muted small">No card is charged now. Dispatch confirms the carrier and pickup window first.</p>
      </div>

      <div class="summary-help">
        <p><strong>Not sure about the exact date?</strong> You can change the pickup date when you book or when dispatch calls.</p>
        <p class="muted">Or call dispatch at <a href="tel:${esc(site.phone.replace(/[^0-9+]/g, ""))}">${esc(site.phone)}</a> — seven days a week.</p>
      </div>

      <div class="summary-trust">
        <div><strong>Licensed &amp; bonded</strong><span>MC and DOT authority on file</span></div>
        <div><strong>Vetted carriers</strong><span>Active insurance checked before assignment</span></div>
        <div><strong>No hidden line items</strong><span>The quote shows the base rate and deposit</span></div>
      </div>

      <div class="summary-next">
        <h2 class="section-title">What happens next</h2>
        <ol class="steps">
          <li><span class="step-num">1</span><h3>Confirm the details</h3><p>Add both addresses and a contact at each end.</p></li>
          <li><span class="step-num">2</span><h3>Dispatch finds the carrier</h3><p>We confirm the pickup window and the carrier before anything is charged.</p></li>
          <li><span class="step-num">3</span><h3>Track it to the door</h3><p>You get the carrier, the driver contact and status updates until delivery.</p></li>
        </ol>
      </div>
    </div>

    <aside class="summary-side">
      <h2 class="summary-side-title">Details</h2>

      <div class="summary-card">
        <h3>Booking summary</h3>
        <dl class="summary-rows">
          <div><dt>Distance</dt><dd>${result.distance.toLocaleString()} miles</dd></div>
          ${result.vehicles && result.vehicles > 1 ? `<div><dt>Vehicles</dt><dd><strong>${result.vehicles}</strong></dd></div>` : ""}
          ${editRow(
        "Pickup",
        `${esc(options.values.origin_zip ?? "")} · ${esc(result.origin)}`,
        ["origin_zip"],
        `<label class="field"><span>Pickup ZIP</span><input name="origin_zip" inputmode="numeric" maxlength="5" required value="${esc(options.values.origin_zip ?? "")}"></label>`,
      )}
          ${editRow(
        "Delivery",
        `${esc(options.values.dest_zip ?? "")} · ${esc(result.destination)}`,
        ["dest_zip"],
        `<label class="field"><span>Delivery ZIP</span><input name="dest_zip" inputmode="numeric" maxlength="5" required value="${esc(options.values.dest_zip ?? "")}"></label>`,
      )}
          ${editRow(
        "Transport",
        esc(result.transport),
        ["transport_type"],
        `<label class="field"><span>Transport</span><select name="transport_type"><option value="open"${options.values.transport_type === "enclosed" ? "" : " selected"}>Open trailer</option><option value="enclosed"${options.values.transport_type === "enclosed" ? " selected" : ""}>Enclosed trailer</option></select></label>`,
      )}
          ${editRow(
        "Pickup date",
        options.values.available_date ? esc(dateOnly(options.values.available_date)) : "Flexible",
        ["available_date"],
        `<div class="field"><span>Pickup date</span>${datePicker("available_date", options.values.available_date ?? "", false, true)}</div>`,
      )}
          <div><dt>Transit estimate</dt><dd>${transitEstimate(result.distance)}</dd></div>
        </dl>
      </div>

      <div class="summary-card">
        <h3>${result.units && result.units.length > 1 ? `Vehicles (${result.units.length})` : "Vehicle"}</h3>
        ${result.units && result.units.length > 1
          ? `<ul class="unit-list">${result.units
            .map(
              (unit, index) =>
                `<li><span class="unit-index">${index + 1}</span><span class="unit-label"><strong>${esc(unit.label)}</strong><span class="muted small">${esc(unit.condition)}</span></span><span class="unit-price">${money(unit.price)}</span><form method="post" action="/quote/refresh" class="unit-remove"><input type="hidden" name="remove_unit" value="1">${hiddenBase}${unitHidden(index)}<button class="unit-remove-btn" type="submit" aria-label="Remove ${esc(unit.label)}" title="Remove this vehicle">×</button></form></li>`,
            )
            .join("")}</ul>`
          : `<dl class="summary-rows">
          ${editRow(
            "Vehicle",
            esc(vehicle),
            ["vehicle_year", "vehicle_make", "vehicle_model"],
            `<div class="edit-grid">${[
              ["vehicle_year", "Year", options.values.vehicle_year, ' maxlength="4"'],
              ["vehicle_make", "Make", options.values.vehicle_make, ""],
              ["vehicle_model", "Model", options.values.vehicle_model, ""],
            ]
              .map(
                ([name, label, current, extra]) =>
                  `<label class="field"><span>${label}</span><input name="${name}" value="${esc(current ?? "")}"${extra}></label>`,
              )
              .join("")}</div>`,
          )}
          ${editRow(
            "Condition",
            conditionTag(options.values.condition ?? "running"),
            ["condition"],
            `<label class="field"><span>Condition</span><select name="condition"><option value="running"${options.values.condition === "running" ? " selected" : ""}>Run and drive</option><option value="inoperable_steer_roll"${options.values.condition === "inoperable_steer_roll" ? " selected" : ""}>Inoperable (steer and roll)</option><option value="inoperable_no_steer"${options.values.condition === "inoperable_no_steer" ? " selected" : ""}>Inoperable (doesn't steer/roll/no keys)</option></select></label>`,
          )}
        </dl>`}
      </div>

      <div class="summary-card">
        <h3>Price details</h3>
        <div class="summary-due">
          <div><span class="muted small">Due now</span><strong class="is-free">$0</strong></div>
          <p class="muted small">You won't pay until dispatch confirms the carrier and pickup window.</p>
        </div>
        <dl class="summary-rows">
          <div><dt>Deposit to reserve</dt><dd>${money(result.deposit)}</dd></div>
          <div><dt>Balance at delivery</dt><dd>${money(Math.max(0, result.total - result.deposit))}</dd></div>
          <div><dt>Total due</dt><dd><strong>${money(result.total)}</strong></dd></div>
        </dl>
      </div>
    </aside>
  </div>
</section>`,
    });
  }

  return layout({
    title: "Get a vehicle shipping quote — Bond Auto Transport",
    description: "Instant open and enclosed vehicle transport pricing from your pickup and delivery ZIP codes.",
    canonical: "/get-quote",
    body: `
${options.conversion ? quoteConversionScript(options.conversion) : ""}
<section class="wrap section">
  <h1 class="page-title">Get your price</h1>
  <div class="quote-layout">
    <div>${quoteForm(options.values, options.error)}</div>
    <aside class="quote-side">
      <div class="price-card price-card-empty">
        <p class="eyebrow">How pricing works</p>
        <ul class="breakdown">
          <li><span>Open trailer, under 300 miles</span><span>about $2.00 / mile</span></li>
          <li><span>Open trailer, 1,000 miles</span><span>about $1.00 / mile</span></li>
          <li><span>Open trailer, 2,500 miles</span><span>about $0.60 / mile</span></li>
          <li><span>Enclosed trailer</span><span>about +70% on the same lane</span></li>
          <li><span>Inoperable (steer and roll)</span><span>+ $150</span></li>
          <li><span>Inoperable (no steer/roll/keys)</span><span>+ $250</span></li>
          <li><span>Short local moves</span><span>from $275 open · $450 enclosed</span></li>
        </ul>
        <p class="muted small">The rate per mile drops as the distance grows — the truck's loading and dispatch cost is the same whether the haul is 200 or 2,000 miles. Prices are per vehicle, door to door, before any optional services.</p>
      </div>
    </aside>
  </div>
</section>`,
  });
}

const SERVICE_VEHICLES: Record<string, string> = {
  enclosed: `<h2 class="section-title mt">Vehicles we specialise in shipping enclosed</h2>
  <div class="cards">
    <div class="card"><h3>Classic &amp; vintage</h3><p>From pre-war antiques to restored American muscle. Low-clearance loading and zero exposure to the elements.</p></div>
    <div class="card"><h3>Exotic &amp; sports cars</h3><p>High-performance coupes and supercars need soft wheel straps and low-angle ramps to protect carbon splitters and custom suspensions.</p></div>
    <div class="card"><h3>Show &amp; exposition cars</h3><p>Concours d'Elegance, SEMA or a private showcase — showroom-ready arrival on your exact schedule.</p></div>
    <div class="card"><h3>Project &amp; custom builds</h3><p>Non-running restorations, rolling chassis and hot rods loaded with winch-equipped enclosed carriers.</p></div>
  </div>
  <h2 class="section-title mt">How we load without touching the car</h2>
  <ul class="ticks">
    <li><strong>Over-the-wheel straps.</strong> Soft straps wrap the tyre tread instead of hooking axles or alloy spokes, so the car rides on its own suspension.</li>
    <li><strong>Race Ramps and lift gates.</strong> Extended ramps create a gradual incline; hydraulic lift gates raise the car level before it rolls onto the deck.</li>
    <li><strong>Winches for inoperable cars.</strong> Heavy-duty electric and hydraulic winches load projects and auction buys without jolts or drivetrain strain.</li>
  </ul>`,
  open: `<h2 class="section-title mt">Any vehicle, any configuration</h2>
  <div class="cards">
    <div class="card"><h3>Daily drivers &amp; family cars</h3><p>Sedans, coupes, hatchbacks, SUVs, minivans and electric vehicles.</p></div>
    <div class="card"><h3>Powersports</h3><p>Motorcycles, ATVs, UTVs, side-by-sides and golf carts, secured with chocks and heavy-duty strapping.</p></div>
    <div class="card"><h3>Vans &amp; heavy-duty trucks</h3><p>Sprinter and cargo vans, dually pickups, lifted trucks, box trucks and utility fleet vehicles.</p></div>
    <div class="card"><h3>Oversized &amp; heavy equipment</h3><p>Tractors, skid steers, excavators and trailers moved on flatbed, step-deck and RGN haulers.</p></div>
  </div>`,
};

const SERVICE_PHOTOS: Record<string, { src: string; alt: string; caption: string }[]> = {
  open: [
    { src: "/photos/open-1.jpg", alt: "Open multi-car carrier loaded with four vehicles", caption: "Multi-car open carriers on every major lane" },
    { src: "/photos/open-2.jpg", alt: "Loaded open carrier with SUVs and pickups at dusk", caption: "SUVs, pickups and fleet units load together" },
    { src: "/photos/open-3.jpg", alt: "White open carrier loaded with SUVs", caption: "Dealer inventory moving between lots" },
    { src: "/photos/open-4.jpg", alt: "Close-up of a sedan secured with over-the-wheel soft straps", caption: "Over-the-wheel straps — no hooks on the chassis" },
  ],
  enclosed: [
    { src: "/photos/enclosed-1.jpg", alt: "Rolls-Royce loaded inside an enclosed trailer", caption: "Hard-sided trailers, loaded level" },
    { src: "/photos/enclosed-2.jpg", alt: "Porsche 718 Cayman inside a lit enclosed trailer", caption: "Interior lighting, air-ride suspension" },
    { src: "/photos/enclosed-3.jpg", alt: "Ferrari on ramps inside an enclosed trailer", caption: "Race Ramps for low-clearance splitters" },
    { src: "/photos/enclosed-4.jpg", alt: "Lamborghini Urus secured inside an enclosed trailer", caption: "Wheel baskets rather than chains" },
    { src: "/photos/enclosed-5.jpg", alt: "Mercedes-AMG GT inside an enclosed trailer", caption: "Exotics loaded with the trailer closed" },
    { src: "/photos/classic-1.jpg", alt: "Classic Mustang delivered from an enclosed trailer", caption: "Classics delivered showroom-ready" },
  ],
};

const SERVICE_PAGES: Record<string, { title: string; intro: string; points: string[] }> = {
  open: {
    title: "Open vehicle transport",
    intro:
      "A multi-car open trailer is how most vehicles move in the United States. It is the cheapest per mile and the right answer for daily drivers, dealer trades and fleet moves.",
    points: [
      "Best price per mile of any trailer type",
      "Shared loads, so pickup depends on the route filling",
      "Dust and road spray are normal; the vehicle arrives as it left",
      "Covered for the vehicle's actual cash value by the carrier's insurance",
    ],
  },
  enclosed: {
    title: "Enclosed vehicle transport",
    intro:
      "Hard-sided trailers for cars that should never see weather, gravel or an overnight parking lot. Think classics, exotics, low-mileage collector cars, and anything whose paint you care about.",
    points: [
      "Fully enclosed, single or multi-car trailers",
      "Soft straps and wheel baskets rather than chains",
      "Higher per-mile cost, tighter scheduling",
      "Ideal for auction wins, museum moves and private collections",
    ],
  },
  expedited: {
    title: "Expedited vehicle pickup",
    intro:
      "When the car has to move now, we look for a truck already heading your way instead of waiting for a full load to assemble.",
    points: [
      "Priority placement on the next available truck",
      "Typical pickup inside 24 to 48 hours on major lanes",
      "Higher cost than standard dispatch",
      "Best for auction deadlines, lease returns and relocations",
    ],
  },
  "door-to-door": {
    title: "Door-to-door transport",
    intro:
      "Pickup and delivery at the addresses you give us, where a full-size truck can legally stop. If the street is too tight, we agree a nearby meeting point before dispatch.",
    points: [
      "Residential and commercial addresses",
      "Access notes captured at booking",
      "Meeting-point fallback for narrow streets and low branches",
      "Same driver from pickup to delivery where the route allows",
    ],
  },
};

/** Photo gallery used on the service pages and the homepage strip. */
function gallery(photos: { src: string; alt: string; caption?: string }[], columns = 3): string {
  return `<div class="photo-gallery photo-gallery--${columns}">${photos
    .map(
      (photo) => `<figure class="gallery-item" data-lightbox="${esc(photo.src)}" data-lightbox-caption="${esc(photo.caption ?? photo.alt)}" role="button" tabindex="0" aria-label="Enlarge: ${esc(photo.alt)}">
      <img src="${esc(photo.src)}" alt="${esc(photo.alt)}" loading="lazy" decoding="async">
      ${photo.caption ? `<figcaption>${esc(photo.caption)}</figcaption>` : ""}
    </figure>`,
    )
    .join("")}</div>`;
}

/** Three-across strip for the homepage. */
export function homepagePhotoStrip(): string {
  return `<section class="wrap section">
  ${gallery(
    [
      { src: "/photos/open-1.jpg", alt: "Multi-car open carrier loaded with sedans", caption: "Open transport — the workhorse of US car hauling" },
      { src: "/photos/enclosed-1.jpg", alt: "Rolls-Royce secured inside an enclosed trailer", caption: "Enclosed transport — hard-sided protection" },
      { src: "/photos/open-carrier.jpg", alt: "Red nine-car open carrier on a suburban road", caption: "Nine-car carriers on every major lane" },
      { src: "/photos/open-5.jpg", alt: "Loaded carrier with classic trucks and a pickup at a storage lot", caption: "Classics, trucks and daily drivers on one load" },
      { src: "/photos/open-6.jpg", alt: "Blue carrier loaded with sedans and a red SUV", caption: "Dealer trades loaded and moving same day" },
      { src: "/photos/open-2.jpg", alt: "Loaded open carrier with SUVs and pickups at dusk", caption: "Overnight runs on long-haul lanes" },
    ],
    3,
  )}
</section>`;
}

export function servicePage(slug: string, canonical = `/services/${slug}`): string | null {
  const page = SERVICE_PAGES[slug];
  if (!page) return null;
  return layout({
    title: `${page.title} — Bond Auto Transport`,
    description: page.intro.slice(0, 155),
    canonical,
    body: `
<section class="wrap section">
  <p class="eyebrow">Service</p>
  <h1 class="page-title">${esc(page.title)}</h1>
  <p class="lede narrow">${esc(page.intro)}</p>
  <ul class="ticks">
    ${page.points.map((point) => `<li>${esc(point)}</li>`).join("")}
  </ul>
  ${SERVICE_VEHICLES[slug] ?? ""}
  ${SERVICE_PHOTOS[slug] ? gallery(SERVICE_PHOTOS[slug]) : ""}
  <div class="cta-row">
    <a class="btn btn-accent" href="/get-quote">Get a price for this route</a>
    <a class="btn btn-ghost" href="tel:${esc(site.phone.replace(/[^0-9+]/g, ""))}">Call dispatch</a>
  </div>
</section>`,
  });
}

export function howItWorksPage(): string {
  return layout({
    title: "How vehicle shipping works — Bond Auto Transport",
    description: "What happens between your quote and your car arriving: dispatch, carrier assignment, pickup inspection and delivery.",
    canonical: "/how-it-works",
    body: `
<section class="wrap section">
  <h1 class="page-title">How it works</h1>
  <ol class="steps steps-wide">
    <li><span class="step-num">1</span><h3>Quote</h3><p>Two ZIPs and the vehicle. The price comes from distance, trailer type and condition.</p></li>
    <li><span class="step-num">2</span><h3>Book</h3><p>You confirm the price and pay a deposit. That reserves the slot and starts dispatch.</p></li>
    <li><span class="step-num">3</span><h3>Assign</h3><p>We match the order to a carrier with authority, insurance and history on your lane.</p></li>
    <li><span class="step-num">4</span><h3>Pick up</h3><p>The driver inspects the vehicle with you and signs the bill of lading. Photographs go on the record.</p></li>
    <li><span class="step-num">5</span><h3>Deliver</h3><p>Same inspection at the destination, then the balance is settled. Damage claims are handled from the record, not from memory.</p></li>
  </ol>
</section>`,
  });
}

export function pricingPage(): string {
  return layout({
    title: "Vehicle transport pricing — Bond Auto Transport",
    description: "How vehicle shipping is priced: distance, trailer type, condition and season, with the fees we charge and why.",
    canonical: "/pricing",
    body: `
<section class="wrap section">
  <h1 class="page-title">How your price is built</h1>
  <p class="lede narrow">Four things move the number: distance, trailer type, whether the vehicle runs, and how busy the lane is.</p>
  <table class="table">
    <thead><tr><th>Line</th><th>Open</th><th>Enclosed</th></tr></thead>
    <tbody>
      <tr><td>Rate per mile, under 300 miles</td><td>about $2.05</td><td>about $3.50</td></tr>
      <tr><td>Rate per mile, 1,000 miles</td><td>about $1.00</td><td>about $1.70</td></tr>
      <tr><td>Rate per mile, 2,500 miles</td><td>about $0.60</td><td>about $1.00</td></tr>
      <tr><td>Minimum charge, local</td><td>$275</td><td>$450</td></tr>
      <tr><td>Minimum charge, 300+ miles</td><td>$600</td><td>$950</td></tr>
      <tr><td>Inoperable (steer and roll)</td><td>+ $150</td><td>+ $150</td></tr>
      <tr><td>Inoperable (doesn't steer/roll/no keys)</td><td>+ $250</td><td>+ $250</td></tr>
      <tr><td>Oversize or lifted</td><td>+ $200</td><td>+ $200</td></tr>
      <tr><td>Deposit to book</td><td>20%</td><td>20%</td></tr>
    </tbody>
  </table>
  <p class="muted small">The rate per mile falls as the distance grows, because loading, dispatch and the empty miles to reach you cost the carrier the same whether the haul is 200 or 2,000 miles. Minimums step up at 25, 75, 150 and 300 miles. Rates are planning figures — a dispatcher confirms the final price against the actual lane and dates before you pay anything.</p>
</section>`,
  });
}

const FAQS = [
  ["How long does pickup take?", "On busy lanes, usually two to five business days after booking. Expedited service targets 24 to 48 hours."],
  ["Is my car insured while it is on the truck?", "Yes. The carrier's cargo insurance covers the vehicle up to its actual cash value, and we check that the policy is current before assigning."],
  ["Can you ship a car that does not run?", "Yes, with a winch fee. Tell us at quote time so the truck arrives prepared."],
  ["Do you ship multiple vehicles?", "Yes. Add the second vehicle in the notes and dispatch will price the pair together."],
  ["What if the truck cannot reach my street?", "We agree a nearby meeting point before pickup. Large trucks need room to turn and load."],
  ["When is the balance due?", "On delivery, after the inspection. The deposit is what reserves the slot."],
];

export function faqPage(): string {
  const faqSchema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  })}</script>`;
  return layout({
    title: "Vehicle transport FAQ — Bond Auto Transport",
    description: "Answers on pickup times, insurance, non-running vehicles, multiple cars and payment.",
    canonical: "/faq",
    body: `
${faqSchema}
<section class="wrap section">
  <h1 class="page-title">Questions we get every day</h1>
  <dl class="faq">
    ${FAQS.map(([question, answer]) => `<div><dt>${esc(question)}</dt><dd>${esc(answer)}</dd></div>`).join("")}
  </dl>
</section>`,
  });
}

export function contactPage(): string {
  return layout({
    title: "Contact dispatch — Bond Auto Transport",
    description: "Call, email or message the dispatch desk. We answer seven days a week.",
    canonical: "/contact",
    body: `
<section class="wrap section">
  <h1 class="page-title">Talk to dispatch</h1>
  <div class="contact-person">
    <img class="contact-person-photo" src="/team/maxim.jpg" alt="Maxim Golovatiuc, President of Bond Auto Transport" width="240" height="300" loading="lazy">
    <div class="contact-person-copy">
      <p class="eyebrow">The person behind the bond</p>
      <h2>Maxim Golovatiuc</h2>
      <p class="muted">President · ${esc(site.legalName)}</p>
      <p>Maxim signs every transportation agreement and stands behind the ${esc(site.mc)} bond. If a load matters enough that you want a human on the phone, ask for him.</p>
      <p class="contact-person-links">
        <a class="btn btn-accent btn-small" href="tel:${esc(site.phone.replace(/[^0-9+]/g, ""))}">Call ${esc(site.phone)}</a>
        <a class="btn btn-ghost btn-small" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
      </p>
    </div>
  </div>
  <div class="cards">
    <div class="card"><h3>Phone</h3><p><a href="tel:${esc(site.phone.replace(/[^0-9+]/g, ""))}">${esc(site.phone)}</a></p><p class="muted small">${esc(site.hours)}</p></div>
    <div class="card"><h3>Email</h3><p><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p><p class="muted small">We reply within one business hour.</p></div>
    <div class="card"><h3>Quote first</h3><p><a class="btn btn-accent btn-block" href="/get-quote">Get an instant price</a></p><p class="muted small">Fastest route to a booking.</p></div>
    <div class="card"><h3>Company</h3><p>${esc(site.legalName)}</p><p class="muted small">${esc(site.address)} · ${esc(site.mc)} · ${esc(site.dot)}</p></div>
    <div class="card"><h3>Find us</h3>${socialLinks()}<p class="muted small">Reviews, updates and the people behind the bond.</p></div>
  </div>
</section>`,
  });
}

export function legalPage(kind: "terms" | "privacy"): string {
  const isTerms = kind === "terms";
  return layout({
    title: `${isTerms ? "Terms of service" : "Privacy policy"} — Bond Auto Transport`,
    description: isTerms ? "Terms covering quotes, bookings, deposits and claims." : "What we collect, why, and how to have it removed.",
    canonical: `/${kind}`,
    body: `
<section class="wrap section prose">
  <h1 class="page-title">${isTerms ? "Terms of service" : "Privacy policy"}</h1>
  <p class="muted small">Operated by ${esc(site.legalName)}, ${esc(site.address)}. ${esc(site.mc)} · ${esc(site.dot)}. ${esc(site.phone)} · ${esc(site.email)}.</p>
  <p class="muted small">Placeholder draft. This must be reviewed by your counsel before launch.</p>
  ${isTerms
        ? `<h2>Quotes</h2><p>Quotes are estimates based on the route and vehicle described. A dispatcher confirms the final price before booking.</p>
         <h2>Bookings and deposits</h2><p>A deposit reserves capacity on a carrier's route. The balance is due on delivery after inspection.</p>
         <h2>Claims</h2><p>Condition is recorded on the bill of lading at pickup and delivery. Claims are assessed against that record and the carrier's insurance.</p>`
        : `<h2>What we collect</h2><p>Contact details, the addresses and vehicle information you provide, and the quote and order records that follow.</p>
         <h2>Why</h2><p>To price and dispatch your shipment, to contact you about it, and to keep the record required for insurance and tax.</p>
         <h2>Removal</h2><p>Email <a href="mailto:${esc(site.email)}">${esc(site.email)}</a> to request a copy or deletion of your data, subject to records we must retain.</p>`
      }
</section>`,
  });
}

/** An old shipment link: the order was removed, or the link came from an old SMS. */
export function staleTrackPage(): string {
  return layout({
    title: "Shipment link expired — Bond Auto Transport",
    description: "This tracking link is no longer active.",
    body: `<section class="wrap section">
  <p class="eyebrow">Shipment</p>
  <h1 class="page-title">This tracking link is no longer active.</h1>
  <p class="lede narrow">The order behind it was closed or removed. If you have a shipment with us, call dispatch on ${esc(site.phone)} and we will pull it up by your name or phone number.</p>
  <p class="mt">
    <a class="btn btn-accent" href="/get-quote">Get a price</a>
    <a class="btn btn-ghost" href="tel:${site.phone.replace(/\D/g, "")}">Call ${esc(site.phone)}</a>
  </p>
</section>`,
  });
}

/** A page that reports, in the browser, whether Google Analytics is really sending. */
export function gaCheckPage(measurementId: string): string {
  return layout({
    title: "Analytics check — Bond Auto Transport",
    description: "Confirms whether Google Analytics receives this visit.",
    body: `<section class="wrap section">
  <p class="eyebrow">Diagnostics</p>
  <h1 class="page-title">Is Analytics receiving this visit?</h1>
  <p class="lede narrow">Open GA4 → <strong>Reports → Realtime</strong> in another tab. This page sends a hit with the title <strong>GA-CHECK</strong>, so you can look for it there.</p>

  <div class="card mt">
    <h3>What this browser reports</h3>
    <table class="table"><tbody>
      <tr><th>Measurement ID in the page</th><td><code>${esc(measurementId)}</code></td></tr>
      <tr><th>gtag.js loaded</th><td id="ga-loaded">checking…</td></tr>
      <tr><th>Requests sent to Google</th><td id="ga-hits">checking…</td></tr>
      <tr><th>Accepted by Google</th><td id="ga-status">checking…</td></tr>
      <tr><th>Ad-blocker</th><td id="ga-blocked">checking…</td></tr>
    </tbody></table>
    <p class="muted small mt" id="ga-verdict">Checking…</p>
  </div>

  <div class="card mt">
    <h3>If something shows red</h3>
    <ul class="ticks">
      <li><strong>gtag.js not loaded</strong> — an extension is blocking googletagmanager.com. Try an incognito window with extensions off.</li>
      <li><strong>Requests sent, but GA4 shows nothing</strong> — the Measurement ID above does not match a live property. Compare it with GA4 → Admin → Data streams.</li>
      <li><strong>Realtime is empty after 60 seconds</strong> — check you are in the right account and property in GA4.</li>
    </ul>
  </div>

  <script>
  (function () {
    function set(id, text, ok) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.style.color = ok === true ? "#4d7020" : ok === false ? "#b23030" : "";
      el.style.fontWeight = "600";
    }
    setTimeout(function () {
      var loaded = typeof window.gtag === "function";
      set("ga-loaded", loaded ? "yes" : "no — blocked", loaded);

      var hits = performance.getEntriesByType("resource").filter(function (entry) {
        return entry.name.indexOf("/g/collect") !== -1;
      });
      set("ga-hits", hits.length ? hits.length + " request(s)" : "none", hits.length > 0);
      set("ga-status", hits.length ? "204 (accepted)" : "nothing to confirm", hits.length > 0);
      set("ga-blocked", hits.length ? "not blocking" : "possibly blocking", hits.length > 0);

      var verdict = document.getElementById("ga-verdict");
      if (!verdict) return;
      if (loaded && hits.length) {
        verdict.textContent = "This browser is sending to " + ${JSON.stringify(measurementId)} + ". If Realtime stays empty, the Measurement ID does not belong to the property you are watching.";
      } else {
        verdict.textContent = "Nothing left this browser. Disable the ad-blocker and reload this page.";
      }
    }, 4000);
  })();
  </script>
</section>`,
  });
}

export function notFoundPage(): string {
  return layout({
    title: "Page not found — Bond Auto Transport",
    description: "That page does not exist.",
    body: `<section class="wrap section"><h1 class="page-title">That page moved.</h1><p class="lede narrow">Try the quote form, or call dispatch on ${esc(site.phone)}.</p><a class="btn btn-accent" href="/get-quote">Get a price</a></section>`,
  });
}

export interface LeadRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  origin_zip: string;
  origin_city: string | null;
  origin_state: string | null;
  dest_zip: string;
  dest_city: string | null;
  dest_state: string | null;
  transport_type: string;
  vehicle_year: string | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  condition: string;
  available_date: string | null;
  distance_miles: number | null;
  price_estimate: number | null;
  price_is_estimate: number;
  broker_fee: number | null;
  carrier_fee: number | null;
  notes: string | null;
  status: string;
  created_at: number;
}

export interface LeadPhotoRow {
  id: number;
  lead_id: number;
  photo_key: string;
  created_at: number;
}

export function adminLoginPage(error?: string): string {
  return layout({
    admin: true,
    title: "Dispatch login — Bond Auto Transport",
    description: "Staff sign in.",
    body: `
<section class="wrap section narrow-wrap">
  <h1 class="page-title">Dispatch login</h1>
  <form class="quote-form" method="post" action="/admin/login">
    ${error ? `<p class="form-error">${esc(error)}</p>` : ""}
    <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="username"></label>
    <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password"></label>
    ${site.turnstileSiteKey ? `<div class="cf-turnstile" data-sitekey="${esc(site.turnstileSiteKey)}" data-theme="light"></div>` : ""}
    <button class="btn btn-accent btn-block" type="submit">Sign in</button>
  </form>
  ${site.turnstileSiteKey ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : ""}
</section>`,
  });
}

function leadStatusBadge(status: string): string {
  const label = LEAD_STATUS_LABELS[status as LeadStatus] ?? status;
  return `<span class="badge badge-${esc(status)}">${esc(label)}</span>`;
}

function placeLabel(city: string | null, state: string | null, zip: string): string {
  const label = [city, state ? stateName(state) : null].filter(Boolean).join(", ");
  return label ? `${esc(label)} ${esc(zip)}` : esc(zip);
}

function leadModal(lead: LeadRow, photos: LeadPhotoRow[]): string {
  const vehicle = [lead.vehicle_year, lead.vehicle_make, lead.vehicle_model].filter(Boolean).join(" ") || "—";
  const row = (label: string, value: string) =>
    `<tr><th>${esc(label)}</th><td>${value || '<span class="muted">—</span>'}</td></tr>`;

  return `<div class="modal" id="quote-${lead.id}">
  <a class="modal-backdrop" href="#quotes" aria-label="Close"></a>
  <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="quote-${lead.id}-title">
    <div class="modal-head">
      <div>
        <p class="eyebrow">Quote request</p>
        <h2 id="quote-${lead.id}-title">#${lead.id} · ${esc(lead.name)} ${leadStatusBadge(lead.status)}</h2>
        <p class="muted small">Received ${whenHtml(lead.created_at)}</p>
      </div>
      <a class="modal-close" href="#quotes" aria-label="Close">×</a>
    </div>

    <table class="table detail-table"><tbody>
      ${row("Customer", `${esc(lead.name)}<br><span class="muted small">${esc(lead.email)} · ${esc(lead.phone)}</span>`)}
      ${row("Route", `${placeLabel(lead.origin_city, lead.origin_state, lead.origin_zip)} → ${placeLabel(lead.dest_city, lead.dest_state, lead.dest_zip)}`)}
      ${row("Vehicle", `${esc(vehicle)}<br><span class="muted small">${esc(lead.transport_type)} trailer · ${conditionTag(lead.condition)}</span>`)}
      ${row("Pickup date", esc(dateOnly(lead.available_date)))}
      ${row("Distance", lead.distance_miles ? `${lead.distance_miles.toLocaleString()} miles` : "")}
      ${row("Customer notes", esc(lead.notes ?? ""))}
    </tbody></table>

    <h3 class="section-title mt">Pricing</h3>
    <form class="quote-form" method="post" action="/admin/leads/${lead.id}/fees">
      <div class="field-row">
        <label class="field"><span>Quoted price</span><input type="text" readonly value="${lead.price_estimate ? money(lead.price_estimate) : "—"}"></label>
        <label class="field"><span>Broker fee</span><input name="broker_fee" type="number" min="0" step="1" value="${lead.broker_fee ?? ""}" placeholder="0"></label>
        <label class="field"><span>Carrier fee</span><input name="carrier_fee" type="number" min="0" step="1" value="${lead.carrier_fee ?? ""}" placeholder="0"></label>
      </div>
      <button class="btn btn-accent btn-inline" type="submit">Save fees</button>
    </form>

    ${photos.length
      ? `<h3 class="section-title mt">Vehicle photos</h3>
    <div class="photo-grid">${photos
        .map(
          (photo) =>
            `<a href="/admin/photos/${photo.id}" target="_blank" rel="noopener"><img class="lead-photo" src="/admin/photos/${photo.id}" alt="Vehicle photo for quote #${lead.id}" loading="lazy"></a>`,
        )
        .join("")}</div>`
      : ""}

    <h3 class="section-title mt">Change status</h3>
    <form method="post" action="/admin/leads/${lead.id}/status" class="status-actions">
      ${LEAD_STATUSES.map(
        (value) => `<button class="chip${lead.status === value ? " active" : ""}" type="submit" name="status" value="${value}">${esc(LEAD_STATUS_LABELS[value])}</button>`,
      ).join("")}
    </form>
    <p class="form-note">Status changes are saved on the quote request.</p>
  </div>
</div>`;
}

export function adminPage(leads: LeadRow[], email: string, isAdmin = false, photos: LeadPhotoRow[] = []): string {
  const photosByLead = new Map<number, LeadPhotoRow[]>();
  for (const photo of photos) {
    const list = photosByLead.get(photo.lead_id);
    if (list) list.push(photo);
    else photosByLead.set(photo.lead_id, [photo]);
  }

  const rows = leads
    .map((lead) => {
      const photoCount = photosByLead.get(lead.id)?.length ?? 0;
      return `<tr>
      <td><a class="row-link" href="#quote-${lead.id}">${lead.id}</a></td>
      <td>${esc(lead.name)}<br><span class="muted small">${esc(lead.email)} · ${esc(lead.phone)}</span>${photoCount ? `<br><span class="muted small">${photoCount} photo${photoCount === 1 ? "" : "s"}</span>` : ""
        }</td>
      <td>${esc(lead.origin_zip)} → ${esc(lead.dest_zip)}<br><span class="muted small">${esc(lead.transport_type)} · ${conditionTag(lead.condition)}</span></td>
      <td>${lead.distance_miles ? `${lead.distance_miles.toLocaleString()} mi` : "—"}</td>
      <td>${lead.price_estimate ? money(lead.price_estimate) : "—"}${lead.broker_fee !== null || lead.carrier_fee !== null
          ? `<br><span class="muted small">Broker ${lead.broker_fee !== null ? money(lead.broker_fee) : "—"} · Carrier ${lead.carrier_fee !== null ? money(lead.carrier_fee) : "—"}</span>`
          : ""
        }</td>
      <td>${leadStatusBadge(lead.status)}</td>
      <td class="muted small">${whenHtml(lead.created_at)}</td>
    </tr>`;
    })
    .join("");

  return layout({
    admin: true,
    title: "Quotes — Bond Auto Transport",
    description: "Dispatch console.",
    body: `
<section class="wrap section" id="quotes">
  <div class="admin-head">
    <div><p class="eyebrow">Dispatch</p><h1 class="page-title">Quote requests</h1>
      <nav class="admin-nav"><a href="/admin/orders">Orders</a><a href="/admin/staff">Performance</a>${isAdmin ? '<a href="/admin/users">Staff</a>' : ""}<a href="/admin/account">Account</a></nav>
    </div>
    <div class="admin-user"><span class="muted small">${esc(email)}</span><form method="post" action="/admin/logout"><button class="btn btn-ghost" type="submit">Sign out</button></form></div>
  </div>
  ${leads.length === 0 ? `<p class="muted">No requests yet.</p>` : `<table class="table rows-clickable"><thead><tr><th>#</th><th>Customer</th><th>Route</th><th>Miles</th><th>Quote</th><th>Status</th><th>Received</th></tr></thead><tbody>${rows}</tbody></table>`}
  ${leads.map((lead) => leadModal(lead, photosByLead.get(lead.id) ?? [])).join("")}
</section>`,
  });
}
