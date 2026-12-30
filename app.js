"use strict";
// Load AFTER app.js. Replaces some of its functions and adds review features.

const rowMeta = new WeakMap(); // kept outside rows so Excel columns stay unchanged
const FIELDS = ["Description of Items", "End Use", "Product Composition", "Manufacture Details", "Packing Type"];

function generateDescriptions() {
  if (!invoiceItems.length) {
    alert("Please upload an invoice or add an item manually.");
    return;
  }
  const seen = new Set();
  customsRows = [];

  invoiceItems.forEach(item => {
    const found = extractEmbeddedManufacturer(item.description);
    const text = found.description;
    const maker = item.manufacturerAddress || found.manufacturerAddress;
    const remembered = manufacturers.find(m => m.invoiceText === text.toLowerCase());
    const match = remembered || findReferenceRecord(text) || findManufacturer(text);
    const name = getCleanProductName(text, match);

    // Same product from different makers stays on separate rows
    const key = normalizeProductText(name) + "|" + normalizeProductText(maker);
    if (!name || seen.has(key)) return;
    seen.add(key);

    let address = maker || (match && match.address) || "";
    let usedDefault = false;
    if (/\bhome\s*-?\s*made\b/i.test(text)) {
      address = "Self-made by the shipper @ his / her residence in INDIA .";
    } else if (!address && $("useDefaultMfg").checked) {
      address = DEFAULT_MANUFACTURE_DETAILS;
      usedDefault = true;
    }

    const row = {
      "Description of Items": name,
      "End Use": (match && match.endUse) || "",
      "Product Composition": (match && match.composition) || "",
      "Manufacture Details": address,
      "Packing Type": (match && match.packing) || PACKING_TEXT
    };
    rowMeta.set(row, {
      text,
      usedDefault,
      source: !match ? "No match" : referenceRecords.includes(match) ? "reference.xlsx" : "Your database"
    });
    customsRows.push(row);
  });

  renderCustoms();
  $("downloadExcelBtn").disabled = !customsRows.length;
  $("exportStatus").textContent =
    customsRows.length + " row(s) generated. Check the Review column before downloading.";
}

function reviewNote(row) {
  const meta = rowMeta.get(row);
  const notes = [meta.source];
  const missing = FIELDS.filter(f => !String(row[f]).trim());
  if (missing.length) notes.push("Missing: " + missing.join(", "));
  if (meta.usedDefault) notes.push("Default address used");
  return notes.join(". ");
}

// Save a corrected row so the same item fills itself in next time
function rememberRow(row) {
  const text = rowMeta.get(row).text;
  manufacturers = manufacturers.filter(m => m.invoiceText !== text.toLowerCase());
  manufacturers.unshift({
    id: String(Date.now()),
    invoiceText: text.toLowerCase(),
    keywords: [text.replace(/,/g, " ")],
    name: row["Description of Items"],
    description: row["Description of Items"],
    address: row["Manufacture Details"],
    endUse: row["End Use"],
    composition: row["Product Composition"],
    packing: row["Packing Type"]
  });
  saveDatabase();
}

function renderCustoms() {
  const body = $("customsTableBody");
  body.innerHTML = "";

  customsRows.forEach((record, index) => {
    const tr = document.createElement("tr");
    const review = document.createElement("td");
    const cell = child => {
      const td = document.createElement("td");
      td.append(child);
      tr.append(td);
      return td;
    };
    const button = (label, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", () => onClick(b));
      return b;
    };
    const mark = box => box.style.outline = box.value.trim() ? "" : "2px solid #b54708";

    FIELDS.forEach(field => {
      const box = document.createElement("textarea");
      box.value = record[field];
      box.setAttribute("aria-label", field);
      mark(box);
      box.addEventListener("input", () => {
        record[field] = box.value;
        if (field === "Manufacture Details") rowMeta.get(record).usedDefault = false;
        mark(box);
        review.textContent = reviewNote(record);
      });
      cell(box);
    });

    review.textContent = reviewNote(record);
    tr.append(review);

    const actions = cell(button("Remember", b => { rememberRow(record); b.textContent = "Saved"; }));
    actions.append(button("Remove", () => {
      customsRows.splice(index, 1);
      renderCustoms();
      $("downloadExcelBtn").disabled = !customsRows.length;
    }));
    body.append(tr);
  });
}

// Page additions
$("extractBtn").insertAdjacentHTML("beforebegin",
  '<label style="display:block"><input type="checkbox" id="useDefaultMfg"> Use the DMart address when no manufacturer is found (only if the goods came from there)</label>');
const headings = document.querySelector("#customsTable thead tr");
headings.lastElementChild.insertAdjacentHTML("beforebegin", "<th>Review</th>");
setStatus("Choose an invoice PDF.");
// app.js reads saved reference products too early, so read them again
if (!referenceRecords.length) loadSavedReferenceRecords();
