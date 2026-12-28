# Customs Description Generator — Included Rules

## Invoice extraction
1. Accept a commercial invoice PDF.
2. Read selectable PDF text with PDF.js. A scanned/image-only PDF may require OCR and can fail without OCR text.
3. Identify each product row using its serial number (`SR NO`) column, then collect all wrapped lines up to the next serial-number row. This avoids losing long descriptions and the final row on a page.
4. Extract product descriptions from the invoice's `DESCRIPTION OF GOODS` column.
5. Extract the matching manufacturer address from `MANUFACTURER NAME AND ADDRESS` on the same product row. Do not substitute another invoice column.
6. Keep invoice quantity, unit, HS code and country as extraction aids; they are not included in the final customs Excel.
7. Remove duplicate invoice product descriptions after product-name matching. If quantities differ but the cleaned product description is the same, include the product only once.

## Product matching and output
1. Match invoice product descriptions against the reference database using exact and specific phrase matching. Avoid matching a generic fabric word such as `COTTON` as the product name; one-word product matches are accepted only at the beginning of the description (after a generic `MENSWEAR` prefix). Common variants such as `MENS WEAR` / `MENSWEAR` and singular/plural clothing terms are normalized.
2. When a reference product matches, use the reference workbook's exact `Description of Items` name.
3. Example cleanup: an invoice description such as `HOME MADE SWEET POWDER MIXED JAGGERY AND SUGAR POWDER` should use the matched reference product name where a match is found, rather than copying all extra invoice wording.
4. `End Use` and `Product Composition` must come only from the matching reference record. If no reference match is found, leave both blank.
5. Remove duplicates again after cleaning/matching product names.
6. Final Excel must contain exactly these five columns, in this order:
   - Description of Items
   - End Use
   - Product Composition
   - Manufacture Details
   - Packing Type

## Manufacturer details priority
1. If the invoice product description contains `homemade`, `home made`, or `home-made`, use exactly: `Self-made by the shipper @ his / her residence in INDIA .` Do not add an address.
2. Otherwise use the corresponding address from the invoice column `MANUFACTURER NAME AND ADDRESS`.
3. If no invoice address is available, use the matching reference workbook's `Manufacture Details`.
4. If neither is available, use: `DMart - Hyderguda, Sudheer Tapani Towers, Hyderguda-Basheerbagh Rd, Old MLA Quarters, King Koti, Himayatnagar, Hyderguda, Hyderabad, Telangana 500029`.

## Packing
Apply this exact packing text to every output row, regardless of the packing text in the reference workbook:
`All the materials are packed in a carton box with bubbled wrap cover`

## Reference database
- `reference.xlsx` is loaded automatically from the same GitHub Pages repository as `index.html` and `app.js`.
- It contains the five expected reference columns and the 1,749 unique product records available in the saved reference JSON supplied for this build.
- Keep the filename exactly `reference.xlsx` and place it in the repository root.

## User editing and backup
- Generated output cells can be edited before export.
- Rows can be removed from the on-screen result.
- Optional manufacturer records can be saved in browser local storage, exported to JSON and imported later.
- The downloaded Excel contains only the five customs columns; the on-screen Remove action is not exported.

## Important verification
PDF extraction depends on the invoice's layout and embedded text. The source code includes column-position, text and positional fallback extraction, but invoice layouts vary. Always verify extracted descriptions and manufacturer addresses before submitting customs documents. Scanned PDFs may need OCR. GitHub Pages serves the reference database publicly; do not put confidential data in the public repository.

## Test invoice `Performa_6003848231.pdf`
- The invoice has 9 numbered product rows across pages 1 and 2.
- Invoice rows 1 and 6 are the same sweater product; after matching and cleaning, they should produce one output row.
- Expected output: 8 unique cleaned product descriptions, including jacket, T-shirt, shirt, undergarment, homemade Panjiri, pant and lower.
- The extractor uses the invoice row number and page coordinates to keep wrapped lines with their correct row. Always verify the output before customs use.
