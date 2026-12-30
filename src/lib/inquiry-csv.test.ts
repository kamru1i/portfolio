import { describe, expect, it } from "vitest";
import { buildInquiriesCsv, escapeCsvCell } from "./inquiry-csv";
import type { ContactInquiryRecord } from "./inquiries-service";

describe("inquiry-csv", () => {
  it("quotes commas, newlines, and double quotes per RFC 4180", () => {
    expect(escapeCsvCell('Acme, "Inc"')).toBe('"Acme, ""Inc"""');
    expect(escapeCsvCell("Line 1\nLine 2")).toBe('"Line 1\nLine 2"');
  });

  it("neutralizes spreadsheet formula injection prefixes", () => {
    expect(escapeCsvCell("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell("+123456789")).toBe("'+123456789");
    expect(escapeCsvCell("-cmd|' /C calc'!A0")).toBe("'-cmd|' /C calc'!A0");
    expect(escapeCsvCell("@HYPERLINK()")).toBe("'@HYPERLINK()");
  });

  it("builds a UTF-8 BOM CSV with headers, notes, and escaped rows", () => {
    const sample: ContactInquiryRecord[] = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Rahim, Ahmed",
        email: "rahim@example.com",
        company: "Studio BD",
        project_type: "Video Editing",
        budget_range: "$500-$1000",
        timeline: "2 weeks",
        details: "Need 3 commercial reels\nwith color grade.",
        status: "replied",
        email_delivered: true,
        admin_notes: "Quoted $800, follow up Friday",
        created_at: "2026-12-30T10:00:00.000Z",
        updated_at: "2026-12-30T11:00:00.000Z",
      },
    ];

    const csv = buildInquiriesCsv(sample);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Submitted At,Status,Client Name,Email,Company,Project Type,Budget Range,Timeline,Email Delivered,Admin Notes,Project Brief");
    expect(csv).toContain('"Rahim, Ahmed"');
    expect(csv).toContain('"Quoted $800, follow up Friday"');
    expect(csv).toContain('"Need 3 commercial reels\nwith color grade."');
  });
});
