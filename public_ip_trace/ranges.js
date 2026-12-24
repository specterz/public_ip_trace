// Shared IP / CIDR helpers (used by background.js and options.js).
// Every IP is converted to a BigInt so IPv4 (32 bit) and IPv6 (128 bit) use the same code.

// "1.2.3.4" or "2001:db8::1" -> { value: BigInt, bits: 32 | 128 }, or null if invalid.
function parseIP(ip) {
  ip = (ip || "").trim();

  if (ip.includes(":")) {
    // IPv6. The URL parser validates it and rewrites it in a canonical form
    // (e.g. "::ffff:1.2.3.4" becomes "::ffff:102:304"), so we only handle "::" ourselves.
    let host;
    try {
      host = new URL(`http://[${ip}]`).hostname.slice(1, -1); // strip the [ ]
    } catch {
      return null;
    }
    const [head, tail = ""] = host.split("::");
    const first = head ? head.split(":") : [];
    const last = tail ? tail.split(":") : [];
    // "::" stands for as many zero groups as needed to reach 8 groups.
    const groups = host.includes("::")
      ? [...first, ...Array(8 - first.length - last.length).fill("0"), ...last]
      : first;
    const value = groups.reduce((acc, g) => (acc << 16n) + BigInt("0x" + g), 0n);
    return { value, bits: 128 };
  }

  // IPv4: exactly four numbers from 0 to 255.
  const parts = ip.split(".");
  if (parts.length !== 4 || !parts.every(p => /^\d{1,3}$/.test(p) && +p <= 255)) return null;
  return { value: parts.reduce((acc, p) => (acc << 8n) + BigInt(p), 0n), bits: 32 };
}

// "10.0.0.0/8" -> { value, bits, prefix }, or null if invalid.
function parseCIDR(cidr) {
  const [range, prefix] = (cidr || "").trim().split("/");
  const parsed = parseIP(range);
  if (!parsed || !/^\d+$/.test(prefix || "") || +prefix > parsed.bits) return null;
  return { ...parsed, prefix: +prefix };
}

// Is this IP inside this CIDR range? (IPv4 never matches an IPv6 range and vice versa.)
function inCIDR(ip, cidr) {
  const a = parseIP(ip);
  const range = parseCIDR(cidr);
  if (!a || !range || a.bits !== range.bits) return false;
  // Drop the host bits; the remaining network bits must be identical.
  const shift = BigInt(range.bits - range.prefix);
  return a.value >> shift === range.value >> shift;
}

// "13335" or "AS13335" -> "13335", or null if invalid.
function parseASN(asn) {
  const m = /^(?:AS)?(\d{1,10})$/i.exec((asn || "").trim());
  return m ? String(Number(m[1])) : null;
}

// entries looks like:
//   { ipv4: [{cidr, description}], ipv6: [{cidr, description}], asn: [{asn, description}] }
// The IP is "expected" if it is in any range OR its ASN is in the ASN list.
function matchesEntries(ip, asn, entries) {
  const ranges = [...(entries?.ipv4 || []), ...(entries?.ipv6 || [])];
  if (ranges.some(e => inCIDR(ip, e.cidr))) return true;
  const current = parseASN(String(asn ?? ""));
  return current !== null && (entries?.asn || []).some(e => parseASN(e.asn) === current);
}
