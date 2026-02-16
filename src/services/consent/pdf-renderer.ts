export type ConsentPdfRenderInput = {
  generatedText: string;
  consentId: string;
  consentVersion: string;
  generatedTimestamp: Date;
  clinicName?: string;
};

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 792;
const MARGIN_LEFT = 50;
const MARGIN_RIGHT = 50;
const MARGIN_TOP = 64;
const MARGIN_BOTTOM = 56;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
const CONTENT_TOP = PAGE_HEIGHT - MARGIN_TOP - 36;
const FOOTER_Y = 28;

const FONT_REGULAR = "F1";
const FONT_BOLD = "F2";
const TITLE_SIZE = 18;
const HEADING_SIZE = 12;
const BODY_SIZE = 10.8;
const META_SIZE = 9;
const LINE_HEIGHT_BODY = 15;
const LINE_HEIGHT_HEADING = 17;

const SECTION_HEADINGS = new Set([
  "PATIENT INFORMATION",
  "CLINICAL INDICATION",
  "PROCEDURE DESCRIPTION",
  "BENEFITS",
  "GENERAL RISKS",
  "PERSONALIZED MEDICAL CONSIDERATIONS",
  "ALTERNATIVES TO TREATMENT",
  "ANESTHESIA DISCLOSURE",
  "POST-OPERATIVE INSTRUCTIONS SUMMARY",
  "JURISDICTION-SPECIFIC LEGAL CLAUSES",
  "NO GUARANTEE STATEMENT",
  "VOLUNTARY AGREEMENT",
  "ENHANCED RISK DISCLOSURE",
  "MINOR CONSENT CLAUSE",
  "SIGNATURES",
  "HIGH-RISK ACKNOWLEDGMENT",
  "AUDIT METADATA"
]);

type PdfPage = {
  commands: string[];
};

type RenderState = {
  pages: PdfPage[];
  page: PdfPage;
  y: number;
};

function escapePdfText(input: string) {
  return input.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function estimateTextWidth(text: string, fontSize: number) {
  return text.length * fontSize * 0.5;
}

function centerX(text: string, fontSize: number) {
  const width = estimateTextWidth(text, fontSize);
  return Math.max(MARGIN_LEFT, (PAGE_WIDTH - width) / 2);
}

function wrapText(text: string, maxWidth: number, fontSize: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [""];

  const maxChars = Math.max(10, Math.floor(maxWidth / (fontSize * 0.5)));
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function drawText(state: RenderState, text: string, x: number, font: "F1" | "F2", size: number) {
  state.page.commands.push(
    `BT /${font} ${size} Tf ${x.toFixed(2)} ${state.y.toFixed(2)} Td (${escapePdfText(text)}) Tj ET`
  );
}

function makeHeader(page: PdfPage, clinicName: string) {
  const logoX = MARGIN_LEFT;
  const logoY = PAGE_HEIGHT - MARGIN_TOP + 7;
  const logoW = 42;
  const logoH = 20;

  page.commands.push(`${logoX} ${logoY - logoH} ${logoW} ${logoH} re S`);
  page.commands.push(
    `BT /${FONT_BOLD} 8 Tf ${(logoX + 9).toFixed(2)} ${(logoY - 13).toFixed(2)} Td (LOGO) Tj ET`
  );
  page.commands.push(
    `BT /${FONT_BOLD} 12 Tf ${centerX(clinicName, 12).toFixed(2)} ${(PAGE_HEIGHT - MARGIN_TOP + 4).toFixed(2)} Td (${escapePdfText(clinicName)}) Tj ET`
  );
  page.commands.push(
    `${MARGIN_LEFT} ${(PAGE_HEIGHT - MARGIN_TOP - 10).toFixed(2)} m ${(PAGE_WIDTH - MARGIN_RIGHT).toFixed(2)} ${(PAGE_HEIGHT - MARGIN_TOP - 10).toFixed(2)} l S`
  );
}

function startPage(pages: PdfPage[], clinicName: string) {
  const page: PdfPage = { commands: [] };
  makeHeader(page, clinicName);
  pages.push(page);
  return page;
}

function ensureSpace(state: RenderState, requiredHeight: number, clinicName: string) {
  if (state.y - requiredHeight >= MARGIN_BOTTOM + 18) return;
  state.page = startPage(state.pages, clinicName);
  state.y = CONTENT_TOP;
}

function addParagraph(
  state: RenderState,
  text: string,
  clinicName: string,
  opts: { font?: "F1" | "F2"; size?: number; indent?: number; lineHeight?: number } = {}
) {
  const font = opts.font ?? FONT_REGULAR;
  const size = opts.size ?? BODY_SIZE;
  const indent = opts.indent ?? 0;
  const lineHeight = opts.lineHeight ?? LINE_HEIGHT_BODY;
  const lines = wrapText(text, CONTENT_WIDTH - indent, size);

  for (const line of lines) {
    ensureSpace(state, lineHeight, clinicName);
    drawText(state, line, MARGIN_LEFT + indent, font, size);
    state.y -= lineHeight;
  }
}

function addHeading(state: RenderState, heading: string, clinicName: string) {
  ensureSpace(state, LINE_HEIGHT_HEADING + 4, clinicName);
  drawText(state, heading, MARGIN_LEFT, FONT_BOLD, HEADING_SIZE);
  state.y -= LINE_HEIGHT_HEADING;
}

function addFooter(pages: PdfPage[], consentId: string, consentVersion: string, generatedTimestamp: Date) {
  const stamp = `Generated: ${generatedTimestamp.toISOString()}`;

  for (let i = 0; i < pages.length; i += 1) {
    const pageNumber = `Page ${i + 1} of ${pages.length}`;
    const left = `Consent ID: ${consentId}`;
    const middle = `Version: ${consentVersion}`;

    pages[i].commands.push(
      `BT /${FONT_REGULAR} ${META_SIZE} Tf ${MARGIN_LEFT.toFixed(2)} ${FOOTER_Y.toFixed(2)} Td (${escapePdfText(left)}) Tj ET`
    );
    pages[i].commands.push(
      `BT /${FONT_REGULAR} ${META_SIZE} Tf ${centerX(middle, META_SIZE).toFixed(2)} ${FOOTER_Y.toFixed(2)} Td (${escapePdfText(middle)}) Tj ET`
    );
    pages[i].commands.push(
      `BT /${FONT_REGULAR} ${META_SIZE} Tf ${(PAGE_WIDTH - MARGIN_RIGHT - estimateTextWidth(pageNumber, META_SIZE)).toFixed(2)} ${FOOTER_Y.toFixed(2)} Td (${escapePdfText(pageNumber)}) Tj ET`
    );

    pages[i].commands.push(
      `BT /${FONT_REGULAR} 8 Tf ${MARGIN_LEFT.toFixed(2)} ${(FOOTER_Y - 11).toFixed(2)} Td (${escapePdfText(stamp)}) Tj ET`
    );
  }
}

function buildPdf(pages: PdfPage[]) {
  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  const kids: string[] = [];
  for (let i = 0; i < pages.length; i += 1) {
    kids.push(`${5 + i * 2} 0 R`);
  }

  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>\nendobj\n`);
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");

  for (let i = 0; i < pages.length; i += 1) {
    const pageId = 5 + i * 2;
    const contentId = 6 + i * 2;
    const stream = pages[i].commands.join("\n");

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

export function renderProfessionalConsentPdf(input: ConsentPdfRenderInput) {
  const clinicName = input.clinicName || "MEDSCOPE ASSIST DENTAL CLINIC";
  const pages: PdfPage[] = [];
  const firstPage = startPage(pages, clinicName);

  const state: RenderState = {
    pages,
    page: firstPage,
    y: CONTENT_TOP
  };

  const lines = input.generatedText.replace(/\r/g, "").split("\n");
  let handledTitle = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      state.y -= 6;
      continue;
    }

    if (!handledTitle && /^Informed Consent for\s+/i.test(line)) {
      ensureSpace(state, 28, clinicName);
      drawText(state, line, centerX(line, TITLE_SIZE), FONT_BOLD, TITLE_SIZE);
      state.y -= 28;
      handledTitle = true;
      continue;
    }

    if (SECTION_HEADINGS.has(line.toUpperCase())) {
      state.y -= 2;
      addHeading(state, line.toUpperCase(), clinicName);
      continue;
    }

    if (/^[-]{5,}$/.test(line)) {
      state.page.commands.push(
        `${MARGIN_LEFT} ${(state.y + 4).toFixed(2)} m ${(PAGE_WIDTH - MARGIN_RIGHT).toFixed(2)} ${(state.y + 4).toFixed(2)} l S`
      );
      state.y -= 8;
      continue;
    }

    if (/^-\s+/.test(line)) {
      const text = line.replace(/^-\s+/, "");
      const wrapped = wrapText(text, CONTENT_WIDTH - 18, BODY_SIZE);
      for (let i = 0; i < wrapped.length; i += 1) {
        ensureSpace(state, LINE_HEIGHT_BODY, clinicName);
        const prefix = i === 0 ? "- " : "  ";
        drawText(state, `${prefix}${wrapped[i]}`, MARGIN_LEFT + 8, FONT_REGULAR, BODY_SIZE);
        state.y -= LINE_HEIGHT_BODY;
      }
      continue;
    }

    if (/^AUDIT METADATA:/i.test(line)) {
      addParagraph(state, line, clinicName, {
        font: FONT_BOLD,
        size: 9,
        lineHeight: 12
      });
      continue;
    }

    addParagraph(state, line, clinicName);
  }

  addFooter(pages, input.consentId, input.consentVersion, input.generatedTimestamp);
  return buildPdf(pages);
}
