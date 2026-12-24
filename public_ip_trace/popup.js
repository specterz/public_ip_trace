// Popup: shows the IP and ASN saved by background.js, green if they matched your list, red if not.
(async () => {
  const { ip, asn, match } = await chrome.storage.local.get(["ip", "asn", "match"]);
  document.getElementById("ip").textContent = ip || "Unavailable";
  document.getElementById("asn").textContent = asn ? `AS${asn}` : "";
  if (ip) document.body.style.backgroundColor = match ? "#d7ffd9" : "#ffd7d7";
})();
