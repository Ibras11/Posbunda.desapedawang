"use client";

import * as XLSX from "xlsx";

export type ExportColumn = {
  key: string;
  label: string;
  getValue?: (row: any, index: number) => any;
  example?: string;
};

export type PrintSection = {
  title?: string;
  headers: string[];
  rows: any[][];
};

function sanitizeCell(val: any): string {
  if (val === null || val === undefined || val === "") return "-";
  return String(val);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function todaySlug(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}


export function exportToExcel({
  filename,
  sheetName = "Data",
  columns,
  rows,
  includeIndex = true,
}: {
  filename: string;
  sheetName?: string;
  columns: ExportColumn[];
  rows: any[];
  includeIndex?: boolean;
}) {
  const headers = includeIndex
    ? ["No", ...columns.map((c) => c.label)]
    : columns.map((c) => c.label);

  const body = rows.map((row, idx) => {
    const vals = columns.map((c) => {
      const raw = c.getValue ? c.getValue(row, idx) : row?.[c.key];
      if (raw === null || raw === undefined) return "";
      
      if (typeof raw === "string" && /^\d{10,}$/.test(raw.trim())) {
        return raw.trim();
      }
      return raw;
    });
    return includeIndex ? [idx + 1, ...vals] : vals;
  });

  const aoa = [headers, ...body];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  
  const range = XLSX.utils.decode_range(ws["!ref"] || "A1");
  for (let R = 1; R <= range.e.r; R++) {
    for (let C = 0; C <= range.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = ws[addr];
      if (cell && typeof cell.v === "string" && /^\d{10,}$/.test(cell.v)) {
        cell.t = "s";
        cell.z = "@";
      }
    }
  }

  ws["!cols"] = headers.map((h, colIdx) => {
    let maxLen = String(h).length;
    for (let r = 0; r < body.length; r++) {
      const len = String(body[r][colIdx] ?? "").length;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(Math.max(maxLen + 3, 10), 45) };
  });

  const wb = XLSX.utils.book_new();
  const safeSheet = sheetName.replace(/[\\/*?:[\]]/g, "").slice(0, 31) || "Data";
  XLSX.utils.book_append_sheet(wb, ws, safeSheet);

  const safeName = filename.replace(/\.xlsx$/i, "");
  XLSX.writeFile(wb, `${safeName}_${todaySlug()}.xlsx`);
}


export function downloadTemplateExcel({
  filename,
  sheetName = "Template",
  columns,
}: {
  filename: string;
  sheetName?: string;
  columns: ExportColumn[];
}) {
  const headers = columns.map((c) => c.label);
  const exampleRow = columns.map((c) => c.example ?? "");

  const wsData = [headers, exampleRow];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  ws["!cols"] = headers.map((h, i) => ({
    wch: Math.min(Math.max(h.length + 4, String(exampleRow[i] ?? "").length + 3, 16), 42),
  }));

  const instruksi = [
    ["PANDUAN IMPORT DATA POSBUNDA DESA PEDAWANG"],
    [""],
    ["1. Jangan mengubah nama kolom pada baris pertama (Header)."],
    ["2. Hapus atau timpa baris contoh (baris ke-2) dengan data asli."],
    ["3. Format tanggal: YYYY-MM-DD (contoh: 2024-05-18)."],
    ["4. Format Jenis Kelamin: L (Laki-laki) atau P (Perempuan)."],
    ["5. Simpan NIK / No. HP sebagai teks agar tidak berubah menjadi notasi ilmiah."],
    ["6. File yang didukung: .xlsx, .xls, atau .csv."],
  ];
  const wsInfo = XLSX.utils.aoa_to_sheet(instruksi);
  wsInfo["!cols"] = [{ wch: 68 }];

  const wb = XLSX.utils.book_new();
  const safeSheet = sheetName.replace(/[\\/*?:[\]]/g, "").slice(0, 31) || "Template";
  XLSX.utils.book_append_sheet(wb, ws, safeSheet);
  XLSX.utils.book_append_sheet(wb, wsInfo, "Panduan");

  const safeName = filename.replace(/\.xlsx$/i, "");
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}


export function printTableDocument({
  title,
  subtitle,
  columns,
  rows,
  sections,
  alamat = "Balai Desa Pedawang, Kec. Karanganyar, Kab. Pekalongan",
  includeIndex = true,
  singleLineRows = false,
}: {
  title: string;
  subtitle?: string;
  columns?: ExportColumn[];
  rows?: any[];
  sections?: PrintSection[];
  alamat?: string;
  includeIndex?: boolean;
  singleLineRows?: boolean;
}) {
  const printSections: PrintSection[] =
    sections && sections.length > 0
      ? sections
      : [
          {
            title: "",
            headers: includeIndex
              ? ["No", ...(columns ?? []).map((c) => c.label)]
              : (columns ?? []).map((c) => c.label),
            rows: (rows ?? []).map((row, idx) => {
              const vals = (columns ?? []).map((c) =>
                sanitizeCell(c.getValue ? c.getValue(row, idx) : row?.[c.key]),
              );
              return includeIndex ? [idx + 1, ...vals] : vals;
            }),
          },
        ];

  const maxCols = Math.max(
    1,
    ...printSections.map((s) => s.headers.length),
  );
  const orientation = maxCols >= 8 ? "landscape" : "portrait";
  const tableFontSize = maxCols >= 9 ? "7pt" : maxCols >= 7 ? "8pt" : "9pt";

  const nowStr = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const sectionsHtml = printSections
    .map((sec) => {
      const printableHeaders = sec.headers.map((header) => {
        const label = String(header).trim();
        return /^(?:usia|umur)\b.*(?:otomatis|auto)/i.test(label) ||
          /^umur\b/i.test(label)
          ? "Usia"
          : String(header);
      });
      const columnWidths = printableHeaders.map((header, columnIndex) => {
        const label = String(header).trim();
        const normalizedLabel = label.toLocaleLowerCase("id");
        const isIndex = /^no\.?$/i.test(label);
        const isNik = /\bnik\b/i.test(label);
        const isAge = /^(?:usia|umur)\b/i.test(label);
        const isMeasurement =
          /\b(bb|tb|lila|lp|tfu|tensi|gula darah|asam urat|kolesterol)\b/i.test(
            normalizedLabel,
          ) || /lingkar perut/i.test(normalizedLabel);
        const contentLength = Math.max(
          0,
          ...sec.rows.map((row) =>
            String(row[columnIndex] ?? "").length,
          ),
        );
        if (isIndex) {
          return Math.max(3, Math.min(1, Math.max(label.length, contentLength)));
        }
        if (isNik) return 16;
        if (isAge) return 6;
        if (isMeasurement) return Math.max(7, Math.min(15, contentLength));
        if (/\bjenjang\b/i.test(label)) {
          return Math.max(6, Math.min(16, Math.max(label.length, contentLength)));
        }
        return Math.max(1, Math.min(20, Math.max(label.length, contentLength)));
      });
      const totalColumnWidth = columnWidths.reduce((sum, width) => sum + width, 0);
      const colgroup = columnWidths
        .map(
          (width) =>
            `<col style="width:${((width / totalColumnWidth) * 100).toFixed(2)}%">`,
        )
        .join("");
      const thead = printableHeaders
        .map((h) => `<th>${escapeHtml(String(h))}</th>`)
        .join("");
      const printableRows = sec.rows.map((row) =>
        row.map((cell, columnIndex) => {
          const value = sanitizeCell(cell);
          if (!/^(?:usia|umur)\b/i.test(printableHeaders[columnIndex] ?? "")) {
            return value;
          }
          const years = /^(\d+)\s*tahun\b/i.exec(value);
          return years ? `${years[1]} tahun.` : value;
        }),
      );
      const tbody =
        printableRows.length === 0
          ? `<tr><td colspan="${sec.headers.length}" style="text-align:center;color:#666;padding:12px;">Tidak ada data.</td></tr>`
          : sec.rows
              .map(
                (row, rowIndex) =>
                  `<tr>${row
                    .map(
                      (cell, cIdx) =>
                        `<td${cIdx === 0 && includeIndex ? ' style="text-align:center;"' : ""}>${escapeHtml(printableRows[rowIndex][cIdx] ?? sanitizeCell(cell))}</td>`,
                    )
                    .join("")}</tr>`,
              )
              .join("");

      return `
        <div class="section">
          ${sec.title ? `<h4 class="section-title">${escapeHtml(sec.title)}</h4>` : ""}
          <table${singleLineRows ? ' class="single-line-rows"' : ""}>
            <colgroup>${colgroup}</colgroup>
            <thead><tr>${thead}</tr></thead>
            <tbody>${tbody}</tbody>
          </table>
        </div>
      `;
    })
    .join("");

  const totalRows = printSections.reduce((sum, s) => sum + s.rows.length, 0);

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: A4 ${orientation};
      margin: 14mm 12mm;
    }
    * { box-sizing: border-box; }
    body {
      font-family: "Times New Roman", Times, serif;
      color: #000;
      margin: 0;
      padding: 0;
      font-size: 10.5pt;
    }
    .kop {
      text-align: center;
      border-bottom: 3px double #000;
      padding-bottom: 8px;
      margin-bottom: 14px;
    }
    .kop h2 { margin: 0; font-size: 12pt; letter-spacing: 0.5px; }
    .kop h1 { margin: 2px 0; font-size: 16pt; letter-spacing: 1px; }
    .kop p { margin: 2px 0 0; font-size: 9.5pt; font-style: italic; }
    .doc-title {
      text-align: center;
      margin-bottom: 12px;
    }
    .doc-title h3 {
      margin: 0;
      font-size: 12pt;
      text-transform: uppercase;
      text-decoration: underline;
    }
    .doc-title p {
      margin: 4px 0 0;
      font-size: 9.5pt;
      color: #333;
    }
    .section { margin-top: 12px; }
    .section-title {
      margin: 0 0 6px;
      font-size: 10.5pt;
      text-transform: uppercase;
      text-decoration: underline;
    }
    table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      margin-top: 4px;
      page-break-inside: auto;
    }
    tr { page-break-inside: avoid; page-break-after: auto; }
    thead { display: table-header-group; }
    th, td {
      border: 1px solid #222;
      padding: 4px 6px;
      text-align: left;
      font-size: ${tableFontSize};
      vertical-align: top;
    }
    th {
      white-space: normal;
      word-break: normal;
      overflow-wrap: anywhere;
      background-color: #f0f0f0;
      font-weight: bold;
      text-align: center;
    }
    td {
      white-space: nowrap;
      word-break: normal;
      overflow-wrap: normal;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .footer-sign {
      margin-top: 28px;
      display: flex;
      justify-content: flex-end;
      page-break-inside: avoid;
    }
    .sign-box {
      width: 220px;
      text-align: center;
      font-size: 10pt;
    }
    .sign-space { height: 56px; }
  </style>
</head>
<body>
  <div class="kop">
    <h2>SISTEM INFORMASI PELAYANAN KESEHATAN MASYARAKAT</h2>
    <h1>POSYANDU &ldquo;POSBUNDA&rdquo; DESA PEDAWANG</h1>
    <p>Alamat: ${escapeHtml(alamat)}</p>
  </div>
  <div class="doc-title">
    <h3>${escapeHtml(title)}</h3>
    <p>${subtitle ? `${escapeHtml(subtitle)} &bull; ` : ""}Tanggal Cetak: ${escapeHtml(nowStr)} &bull; Total Data: ${totalRows}</p>
  </div>
  ${sectionsHtml}
  <div class="footer-sign">
    <div class="sign-box">
      <div>Pedawang, ${escapeHtml(nowStr)}</div>
      <div style="margin-top:4px;">Ketua Kader Posyandu</div>
      <div class="sign-space"></div>
      <div style="font-weight:bold;text-decoration:underline;">( ____________________ )</div>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }
  };

  setTimeout(triggerPrint, 200);
}


export async function readSpreadsheetRows(file: File): Promise<Record<string, any>[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  return XLSX.utils.sheet_to_json(ws, { defval: "" });
}

export function normalizeHeaderKey(str: string): string {
  return String(str)
    .toLowerCase()
    .replace(/\([^)]*\)/g, "") 
    .replace(/[^a-z0-9]/g, "");
}

export function parseExcelDate(val: any): string | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const mm = String(parsed.m).padStart(2, "0");
      const dd = String(parsed.d).padStart(2, "0");
      return `${parsed.y}-${mm}-${dd}`;
    }
  }
  const s = String(val).trim();
  if (!s) return null;
  
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) {
    const [y, m, d] = s.split("-");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  
  const dmY = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  if (dmY) {
    return `${dmY[3]}-${dmY[2].padStart(2, "0")}-${dmY[1].padStart(2, "0")}`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    return d.toISOString().split("T")[0];
  }
  return null;
}
