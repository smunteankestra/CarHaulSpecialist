import assert from "node:assert/strict";
import test from "node:test";

import { CLICK_CHANNEL, classifyTouch, cleanPageLocation, readTraffic } from "../src/traffic.ts";

const SELF = ["bondautotransport.com", "bondautotransport.muntean2stefan.workers.dev"];
const channel = (href: string, referrer = "") => {
  const touch = classifyTouch(new URL(href).search, referrer, SELF);
  return touch ? `${touch.source} / ${touch.medium} / ${touch.click_type || "-"}` : "direct";
};

test("real landing URLs from each network land on one clean channel", () => {
  const site = "https://bondautotransport.com";
  // Google Ads auto-tagging: gad_source + gclid (+ gbraid on iOS), no UTM
  assert.equal(channel(`${site}/?gad_source=1&gad_campaignid=2214&gbraid=0AAAAA&gclid=Cj0KCQiA`, "https://www.google.com/"), "google / cpc / gclid");
  // Meta ad with UTM: UTM wins, fbclid is kept as the click
  assert.equal(
    channel(`${site}/?utm_source=Facebook&utm_medium=Paid_Social&utm_campaign=FL-NY&fbclid=IwZXh0bgNhZW0B`, "https://l.facebook.com/"),
    "facebook / paid_social / fbclid",
  );
  // Facebook organic share: fbclid without UTM, through the link shim
  assert.equal(channel(`${site}/pricing?fbclid=IwAR2x&mibextid=Zxz2cZ`, "https://lm.facebook.com/"), "facebook / social / fbclid");
  // the shim without fbclid is still Facebook, not "l.facebook.com"
  assert.equal(channel(`${site}/`, "https://m.facebook.com/"), "facebook / social / -");
  assert.equal(channel(`${site}/?igsh=MTd2`, "https://l.instagram.com/"), "instagram / social / -");
  assert.equal(channel(`${site}/?ttclid=E.C.P.Cs`, "https://www.tiktok.com/"), "tiktok / cpc / ttclid");
  assert.equal(channel(`${site}/`, "https://t.co/"), "x / social / -");
  assert.equal(channel(`${site}/faq?srsltid=AfmBOoq`, "https://www.google.com/"), "google / organic / -");
  assert.equal(channel(`${site}/`, "https://www.google.co.uk/"), "google / organic / -");
  assert.equal(channel(`${site}/?msclkid=abc`, "https://www.bing.com/"), "bing / cpc / msclkid");
  assert.equal(channel(`${site}/?utm_source=Newsletter&utm_medium=Email&mc_cid=ab12`), "newsletter / email / -");
  assert.equal(channel(`${site}/`, "https://somedealer.com/cars"), "somedealer.com / referral / -");
});

test("our own hosts and plain visits are direct, not a referral", () => {
  assert.equal(channel("https://bondautotransport.com/", "https://bondautotransport.muntean2stefan.workers.dev/get-quote"), "direct");
  assert.equal(channel("https://bondautotransport.com/", "https://www.bondautotransport.com/faq"), "direct");
  assert.equal(channel("https://bondautotransport.com/"), "direct");
  // a domain that merely ends in a network name is not that network
  assert.equal(channel("https://bondautotransport.com/", "https://notfacebook.com/"), "notfacebook.com / referral / -");
});

test("GA4 page_location keeps attribution params and drops per-visit tokens", () => {
  assert.equal(
    cleanPageLocation("https://bondautotransport.com/?utm_source=facebook&utm_medium=paid_social&utm_campaign=fl-ny&fbclid=IwZX&mibextid=Zx"),
    "https://bondautotransport.com/?utm_source=facebook&utm_medium=paid_social&utm_campaign=fl-ny",
  );
  assert.equal(
    cleanPageLocation("https://bondautotransport.com/?gad_source=1&gclid=Cj0K&gbraid=0AAA"),
    "https://bondautotransport.com/?gad_source=1&gclid=Cj0K&gbraid=0AAA",
  );
  assert.equal(cleanPageLocation("https://bondautotransport.com/faq?srsltid=AfmB&igsh=MTd2&ttclid=E.C&debug_mode=1"), "https://bondautotransport.com/faq");
  assert.equal(cleanPageLocation("https://bondautotransport.com/pricing"), "https://bondautotransport.com/pricing");
});

test("a tracking token never reaches GA4", () => {
  assert.equal(
    cleanPageLocation("https://bondautotransport.com/track/b753bf9c788c3e673ef27abac240ad21?new=1"),
    "https://bondautotransport.com/track/:token",
  );
  assert.equal(cleanPageLocation("https://bondautotransport.com/tracking-guide"), "https://bondautotransport.com/tracking-guide");
});

test("the browser and the server agree on every click network", () => {
  for (const [type, [source, medium]] of Object.entries(CLICK_CHANNEL)) {
    const touch = classifyTouch(`?${type}=x`, "", SELF);
    assert.deepEqual([touch?.source, touch?.medium], [source, medium], type);
    const traffic = readTraffic((() => { const f = new FormData(); f.set("click_id", "x"); f.set("click_type", type); return f; })(), "");
    assert.deepEqual([traffic.source, traffic.medium], [source, medium], type);
  }
});

test("the inlined browser copies are valid on their own", () => {
  const clean = new Function(`return (${cleanPageLocation.toString()})`)();
  const classify = new Function(`return (${classifyTouch.toString()})`)();
  assert.equal(clean("https://bondautotransport.com/?fbclid=1&utm_source=x"), "https://bondautotransport.com/?utm_source=x");
  assert.equal(classify("?ttclid=1", "", SELF).source, "tiktok");
});
import { bookingConversionScript, quotePage } from "../src/views.ts";
import { trackPage } from "../src/views-order.ts";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

test("an auto-tagged Google Ads click counts as google / cpc", () => {
  const traffic = readTraffic(form({ click_id: "Cj0KCQ", click_type: "gclid" }), "https://bondautotransport.com/", "bondautotransport.com");
  assert.equal(traffic.source, "google");
  assert.equal(traffic.medium, "cpc");
  assert.equal(traffic.clickId, "Cj0KCQ");
  assert.equal(traffic.clickType, "gclid");
});

test("UTM tags win over the click network", () => {
  const traffic = readTraffic(
    form({ utm_source: "Google", utm_medium: "CPC", utm_campaign: "fl-ny", click_id: "abc", click_type: "gclid" }),
    "",
  );
  assert.deepEqual(traffic, { source: "google", medium: "cpc", campaign: "fl-ny", clickId: "abc", clickType: "gclid" });
});

test("a Facebook click id is social, not Google", () => {
  const traffic = readTraffic(form({ click_id: "IwAR", click_type: "fbclid" }), "");
  assert.equal(traffic.source, "facebook");
  assert.equal(traffic.medium, "social");
});

test("our own pages are not a referral, and no tags means direct", () => {
  const traffic = readTraffic(form({}), "https://www.bondautotransport.com/get-quote", "bondautotransport.com");
  assert.equal(traffic.source, "direct");
  assert.equal(traffic.medium, "none");
});

test("an unknown click type falls back instead of being trusted", () => {
  const traffic = readTraffic(form({ click_id: "x", click_type: "evil" }), "");
  assert.equal(traffic.clickType, "gclid");
});

const result = { origin: "Newark, Delaware", destination: "New York City, New York", distance: 141, transport: "Open trailer", total: 455, deposit: 100, breakdown: "455", estimated: false };

test("a saved lead reports exactly one quote_shown with its source", () => {
  const html = quotePage({
    values: {},
    leadId: 42,
    result,
    conversion: { leadId: 42, orderNumber: "26-Nov-033", source: "google", medium: "cpc", campaign: "fl-ny", clickType: "gclid", hasClickId: true },
  });
  assert.equal(html.split('"quote_shown"').length - 1, 1);
  assert.match(html, /"lead_id":"42"/);
  assert.match(html, /"order_number":"26-Nov-033"/);
  assert.match(html, /"lead_source":"google"/);
  assert.match(html, /"lead_medium":"cpc"/);
  assert.match(html, /"lead_click_type":"gclid"/);
  assert.match(html, /"value":455/);
});

const bookedOrder = {
  id: 7, number: "26-Nov-040", price: 1099, lead_id: 42, source: "google", medium: "cpc", campaign: "fl-ny",
  click_id: "Cj0K", transport_type: "open", origin_state: "FL", dest_state: "NY", distance_miles: 1280,
};

test("a booking reports booking_submitted with the stored order and source", () => {
  const html = bookingConversionScript(bookedOrder);
  assert.equal(html.split('"booking_submitted"').length - 1, 1);
  assert.match(html, /"order_number":"26-Nov-040"/);
  assert.match(html, /"value":1099/);
  assert.match(html, /"lead_source":"google"/);
  assert.match(html, /"lead_medium":"cpc"/);
  assert.match(html, /"from_quote":"yes"/);
  assert.doesNotMatch(html, /Cj0K/, "the click id itself stays in the database");
});

test("the order page reports the booking only on the view right after it", () => {
  const order = {
    ...bookedOrder, token: "tok", status: "confirmed", customer_name: "A", customer_email: "a@b.co", customer_phone: "1",
    origin_zip: "33101", dest_zip: "10001", final_quote: null, broker_fee: null, carrier_fee: null, payment_method: null,
    paid_amount: null, payment_state: null,
  } as never;
  assert.equal(trackPage(order, [], [], true, true).includes('"booking_submitted"'), true);
  assert.equal(trackPage(order, [], [], true, false).includes('"booking_submitted"'), false);
});

test("re-pricing an existing quote does not count a second conversion", () => {
  const html = quotePage({ values: {}, leadId: 42, result });
  assert.equal(html.includes('"quote_shown"'), false);
});
