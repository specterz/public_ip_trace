// Options page: edit the expected IPv4 ranges, IPv6 ranges and ASNs (each with an optional description).
// Per section: the storage key of the value, an example, and a check that the value is valid.
const SECTIONS = {
  ipv4: { key: "cidr", example: "192.168.0.0/16", valid: v => parseCIDR(v)?.bits === 32 },
  ipv6: { key: "cidr", example: "2001:db8::/32", valid: v => parseCIDR(v)?.bits === 128 },
  asn: { key: "asn", example: "13335 or AS13335", valid: v => parseASN(v) !== null },
};

// Add one editable row (value + description + Remove button) to a section.
function addRow(section, entry = {}) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = `
    <input class="cidr" placeholder="${SECTIONS[section].example}">
    <input class="desc" placeholder="Description (optional)">
    <button>Remove</button>`;
  row.querySelector(".cidr").value = entry[SECTIONS[section].key] || "";
  row.querySelector(".desc").value = entry.description || "";
  row.querySelector("button").onclick = () => row.remove();
  document.getElementById("list-" + section).append(row);
}

// Read one section's rows. Empty rows are skipped; bad rows are highlighted.
function readRows(section) {
  const { key, valid } = SECTIONS[section];
  const entries = [];
  let allValid = true;
  for (const row of document.querySelectorAll(`#list-${section} .row`)) {
    const input = row.querySelector(".cidr");
    const value = input.value.trim();
    if (!value) continue;
    const ok = valid(value);
    input.classList.toggle("invalid", !ok);
    if (!ok) { allValid = false; continue; }
    // ASNs are saved without the "AS" prefix, e.g. "13335".
    entries.push({
      [key]: section === "asn" ? parseASN(value) : value,
      description: row.querySelector(".desc").value.trim(),
    });
  }
  return { entries, allValid };
}

async function save() {
  const result = {};
  let allValid = true;
  for (const section of Object.keys(SECTIONS)) {
    const rows = readRows(section);
    result[section] = rows.entries;
    allValid = allValid && rows.allValid;
  }
  const status = document.getElementById("status");
  if (!allValid) {
    status.textContent = "Fix the highlighted entries";
    return;
  }
  await chrome.storage.local.set({ rangeEntries: result });
  status.textContent = "Saved";
  setTimeout(() => (status.textContent = ""), 1500);
}

// Show saved rows (or one empty row per section) when the page opens.
(async () => {
  const { rangeEntries } = await chrome.storage.local.get("rangeEntries");
  for (const section of Object.keys(SECTIONS)) {
    const saved = rangeEntries?.[section] || [];
    (saved.length ? saved : [{}]).forEach(e => addRow(section, e));
    document.getElementById("add-" + section).onclick = () => addRow(section);
  }
  document.getElementById("save").onclick = save;
})();
