// Background service worker: finds the public IP, checks it, updates the toolbar icon.
importScripts("ranges.js");

// Returns { ip, asn }.
// 1. Cloudflare's speed-test meta endpoint gives both in one JSON call. It only answers
//    requests that look like they come from speed.cloudflare.com; rules.json adds those headers.
// 2. Fallback: IP from cdn-cgi/trace, then ASN from RIPEstat.
async function fetchInfo() {
  try {
    const meta = await (await fetch("https://speed.cloudflare.com/meta")).json();
    if (meta.clientIp) return { ip: meta.clientIp, asn: meta.asn ?? null };
  } catch {
    // fall through to the fallback below
  }

  const text = await (await fetch("https://cloudflare.com/cdn-cgi/trace")).text();
  const line = text.split("\n").find(l => l.startsWith("ip="));
  const ip = line ? line.slice(3).trim() : null;
  return { ip, asn: ip ? await fetchASN(ip) : null };
}

// Look up the ASN announcing this IP via RIPEstat (free, no key). Returns null on failure.
async function fetchASN(ip) {
  try {
    const url = "https://stat.ripe.net/data/network-info/data.json?resource=" + encodeURIComponent(ip);
    const json = await (await fetch(url)).json();
    return json.data?.asns?.[0] ?? null;
  } catch {
    return null;
  }
}

// Short text for the badge: first IPv4 octet, or first 6 characters of IPv6.
function shorten(ip) {
  return ip.includes(".") ? ip.split(".")[0] : ip.slice(0, 6);
}

async function update() {
  try {
    const { ip, asn } = await fetchInfo();
    if (!ip) throw new Error("no ip in response");

    const { rangeEntries } = await chrome.storage.local.get("rangeEntries");
    const match = matchesEntries(ip, asn, rangeEntries);

    // The popup reads these values instead of recalculating.
    await chrome.storage.local.set({ ip, asn, match });

    chrome.action.setBadgeText({ text: shorten(ip) });
    chrome.action.setBadgeBackgroundColor({ color: match ? "#00c853" : "#d50000" });
    chrome.action.setTitle({ title: asn ? `${ip} (AS${asn})` : ip });
  } catch {
    chrome.action.setBadgeText({ text: "ERR" });
    chrome.action.setBadgeBackgroundColor({ color: "#616161" });
    chrome.action.setTitle({ title: "Trace failed" });
  }
}

// Check once on install, then every minute (alarms survive the worker sleeping).
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("refresh", { periodInMinutes: 1 });
  update();
});
chrome.runtime.onStartup.addListener(update);
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === "refresh") update();
});

// Re-check right away when the user saves new ranges.
chrome.storage.onChanged.addListener(changes => {
  if (changes.rangeEntries) update();
});
