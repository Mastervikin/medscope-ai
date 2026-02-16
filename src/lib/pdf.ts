function escapePdfText(input: string) {
  return input.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars = 95) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars) {
      if (current) {
        lines.push(current);
      }
      current = word;
    } else {
      current = next;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines.length ? lines : [""];
}

export function renderPlainTextPdf(title: string, bodyText: string) {
  const lines: string[] = [];
  lines.push(title.toUpperCase());
  lines.push("");

  for (const rawLine of bodyText.split(/\r?\n/)) {
    const line = rawLine.trimEnd();

    if (!line) {
      lines.push("");
      continue;
    }

    const wrapped = wrapLine(line);
    for (const wrappedLine of wrapped) {
      lines.push(wrappedLine);
    }
  }

  const pageHeight = 792;
  const marginTop = 740;
  const lineHeight = 15;
  const commands: string[] = ["BT", "/F1 11 Tf", `50 ${marginTop} Td`];

  let currentY = marginTop;
  for (let i = 0; i < lines.length; i += 1) {
    const line = escapePdfText(lines[i]);
    commands.push(`(${line}) Tj`);

    if (i < lines.length - 1) {
      currentY -= lineHeight;
      if (currentY <= 50) {
        break;
      }
      commands.push("T*");
    }
  }

  commands.push("ET");

  const stream = commands.join("\n");

  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 ${pageHeight}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push(`5 0 obj\n<< /Length ${Buffer.byteLength(stream, "utf8")} >>\nstream\n${stream}\nendstream\nendobj\n`);

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += object;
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
