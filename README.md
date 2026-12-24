# Public IP Checker

A Chrome extension (Manifest V3) that shows your public IP address on the toolbar icon and tells you whether it falls inside IP ranges you expect. It is useful for confirming that you are connected through a VPN, proxy, or office network.

## Features
- Shows the first octet of your IPv4 address (or the first 6 characters of an IPv6 address) as the toolbar badge text.
- Badge is green when the IP is in one of your IPv4/IPv6 ranges or its ASN is in your ASN list, and red otherwise.
- Hovering over the icon shows the full IP address and ASN.
- The popup shows the IP and ASN and tints its background green or red to match the badge.
- Refreshes automatically every minute, on browser startup, and on install.
- Shows `ERR` on the badge if the lookup fails.

## How it works

The background service worker (`background.js`) requests `https://speed.cloudflare.com/meta` to get your public IP and ASN in one call. That endpoint only answers requests that look like they come from speed.cloudflare.com, so `rules.json` (a `declarativeNetRequest` rule) sets the `Origin` and `Referer` headers on that request. If it fails, the extension gets the IP from `https://cloudflare.com/cdn-cgi/trace` and the ASN from RIPEstat (`stat.ripe.net`). The result is checked against your saved ranges and ASNs, stored for the popup, and shown on the badge.

Range matching supports IPv4 and IPv6 CIDR notation. The same logic (`ranges.js`) is used by the background worker and the options page.

## Project layout

```
public_ip_trace/
├── manifest.json   Extension manifest (MV3, v2.2)
├── rules.json      Adds the headers speed.cloudflare.com/meta requires
├── ranges.js       Shared IPv4/IPv6 CIDR parsing and matching
├── background.js   Service worker: fetches IP, matches ranges, updates badge, 1-minute alarm, re-checks on save
├── popup.html      Toolbar popup markup
├── popup.js        Shows the stored IP and ASN, colored by the stored match result
├── options.html    Settings page markup
└── options.js      Loads and saves the CIDR ranges and ASNs
```

## Installation

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the `public_ip_trace` folder.
4. Optionally pin the extension to the toolbar.

## Configuration

1. Right-click the extension icon and choose **Options**.
2. Add entries in the **IPv4**, **IPv6** or **ASN** section. Each has a value and an optional description (for example `10.0.0.0/8`, `13335` or `AS13335`, "Office VPN").
3. Click **Save**. Invalid ranges are highlighted and are not saved. The badge updates immediately.

An IPv4 address is checked only against the IPv4 section, and an IPv6 address only against the IPv6 section. The badge is green if the IP is in any range **or** its ASN is in the ASN list.

## Permissions

| Permission | Reason |
| --- | --- |
| `alarms` | Schedule the 1-minute refresh |
| `storage` | Save your ranges and the last detected IP |
| `declarativeNetRequestWithHostAccess` | Set the Origin/Referer headers on the speed.cloudflare.com request |
| `https://cloudflare.com/*`, `https://speed.cloudflare.com/*`, `https://stat.ripe.net/*` | Look up your IP and ASN |

No data is sent anywhere other than the lookups to Cloudflare and RIPEstat. Ranges and ASNs are stored locally in the browser.

## Debugging

If the badge shows `ERR` or looks wrong, check the service worker console. Open it from `chrome://extensions` by clicking **service worker** on the extension card.

## Development

Only the `public_ip_trace/` folder is the extension. Zip that folder to publish it; everything else in the repository (tests, `package.json`) is development-only.

```
npm test    # checks the IP/CIDR matching in public_ip_trace/ranges.js
```
