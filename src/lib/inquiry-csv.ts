import type { ContactInquiryRecord } from "./inquiries-service";

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV field according to RFC 4180 and neutralizes spreadsheet
 * formula injection (=, +, -, @, tab, CR) so exported CSVs are safe to open in
 * Excel and Google Sheets.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  let str = String(value);

  if (FORMULA_PREFIX_REGEX.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

const CSV_HEADERS = [
  "Submitted At",
  "Status",
  "Client Name",
  "Email",
  "Company",
  "Project Type",
  "Budget Range",
  "Timeline",
  "Email Delivered",
  "Admin Notes",
  "Project Brief",
] as const;

export function buildInquiriesCsv(inquiries: ContactInquiryRecord[]): string {
  const headerRow = CSV_HEADERS.map(escapeCsvCell).join(",");
  const dataRows = inquiries.map((item) =>
    [
      item.created_at,
      item.status,
      item.name,
      item.email,
      item.company || "",
      item.project_type,
      item.budget_range || "",
      item.timeline || "",
      item.email_delivered ? "Yes" : "No",
      item.admin_notes || "",
      item.details,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  // Prefix UTF-8 BOM so Excel displays Bangla/Unicode client names cleanly
  return `\uFEFF${[headerRow, ...dataRows].join("\r\n")}`;
}
