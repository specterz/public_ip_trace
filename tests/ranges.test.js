// Tests for the shared CIDR helpers. Run with: npm test
const fs = require("fs");
const path = require("path");
const assert = require("assert");

// ranges.js is a plain browser script, so load it into this file's scope.
const src = fs.readFileSync(path.join(__dirname, "..", "public_ip_trace", "ranges.js"), "utf8");
const { inCIDR, parseCIDR, parseASN, matchesEntries } = new Function(
  src + "; return { inCIDR, parseCIDR, parseASN, matchesEntries };"
)();

// [ip, cidr, expected]
const cases = [
  ["10.1.2.3", "10.0.0.0/8", true],
  ["11.1.2.3", "10.0.0.0/8", false],
  ["1.2.3.4", "0.0.0.0/0", true],
  ["1.2.3.4", "1.2.3.4/32", true],
  ["2001:db8::1", "2001:db8::/32", true],
  ["2001:db9::1", "2001:db8::/32", false],
  ["::1", "::/0", true],
  ["::ffff:1.2.3.4", "::ffff:0:0/96", true],
  ["1.2.3.4", "2001::/16", false],   // IPv4 vs IPv6 range
  ["10.0.0.1", "bad", false],
  ["10.0.0.1", "10.0.0.0/33", false],
  ["999.1.1.1", "0.0.0.0/0", false],
];
for (const [ip, cidr, expected] of cases) {
  assert.strictEqual(inCIDR(ip, cidr), expected, `${ip} in ${cidr}`);
}
assert.strictEqual(parseCIDR("10.0.0.0/8").bits, 32);
assert.strictEqual(parseCIDR("2001:db8::/32").bits, 128);
assert.strictEqual(parseCIDR("10.0.0.0"), null);
assert.ok(matchesEntries("10.0.0.5", null, { ipv4: [{ cidr: "10.0.0.0/8" }], ipv6: [] }));
assert.ok(!matchesEntries("10.0.0.5", null, undefined));

// ASN alone is enough, with or without the "AS" prefix, as a number or a string.
const asnList = { ipv4: [], ipv6: [], asn: [{ asn: "13335" }, { asn: "AS64500" }] };
assert.ok(matchesEntries("8.8.8.8", 13335, asnList));
assert.ok(matchesEntries("8.8.8.8", "64500", asnList));
assert.ok(!matchesEntries("8.8.8.8", 15169, asnList));
assert.ok(!matchesEntries("8.8.8.8", null, asnList));
assert.strictEqual(parseASN("as13335"), "13335");
assert.strictEqual(parseASN("AS"), null);
assert.strictEqual(parseASN("abc"), null);

console.log("All checks passed");
