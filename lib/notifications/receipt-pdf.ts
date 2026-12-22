import { PDFDocument, PageSizes, StandardFonts, rgb } from 'pdf-lib';
import type { AlertDetails } from './resend';

const navy = rgb(0.03, 0.11, 0.25);
const teal = rgb(0.03, 0.37, 0.36);
const muted = rgb(0.29, 0.36, 0.45);
const white = rgb(1, 1, 1);

export async function receiptPdf(reference: string, details: AlertDetails, bank: AlertDetails | null) {
  // Avoid timestamps in the file so retries with the same Resend key have identical bytes.
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.setTitle('Justificante de solicitud de reserva · ' + reference);
  doc.setAuthor('Casavivienda');
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const supported = new Set(regular.getCharacterSet());
  const [width, height] = PageSizes.A4;
  const margin = 36;
  const valueX = 233;
  const maxWidth = width - margin - valueX - 12;

  function wrap(value: string) {
    const lines: string[] = [];
    let line = '';
    for (const char of value.normalize('NFC').replace(/\s+/gu, ' ').trim()) {
      const glyph = supported.has(char.codePointAt(0)!) ? char : '?';
      if (bold.widthOfTextAtSize(line + glyph, 10) > maxWidth) {
        const split = line.lastIndexOf(' ');
        lines.push(split > 0 ? line.slice(0, split) : line);
        line = split > 0 ? line.slice(split + 1) : '';
      }
      line += glyph;
    }
    lines.push(line);
    return lines;
  }

  function newPage() {
    const page = doc.addPage(PageSizes.A4);
    page.drawRectangle({ x: 0, y: height - 106, width, height: 106, color: navy });
    page.drawText('Casavivienda', { x: margin, y: height - 38, font: bold, size: 15, color: rgb(0.98, 0.85, 0.51) });
    page.drawText(reference, { x: width - margin - bold.widthOfTextAtSize(reference, 11), y: height - 38, font: bold, size: 11, color: white });
    page.drawText('Justificante de solicitud de reserva', { x: margin, y: height - 80, font: bold, size: 23, color: white });
    page.drawText('Este documento acredita el registro de la solicitud. No acredita el pago.', { x: margin, y: 36, font: regular, size: 10, color: muted });
    page.drawText(String(doc.getPageCount()), { x: width - margin - 10, y: 36, font: bold, size: 10, color: teal });
    return page;
  }

  let page = newPage();
  let y = height - 130;
  function section(title: string, fields: AlertDetails) {
    function heading() {
      page.drawText(title, { x: margin, y: y - 14, font: bold, size: 14, color: teal });
      y -= 25;
    }
    if (y < 125) {
      page = newPage();
      y = height - 130;
    }
    heading();
    for (const [label, value] of Object.entries(fields)) {
      if (value == null) continue;
      const lines = wrap(String(value));
      const highlight = label === 'Importe de reserva' || label === 'IBAN';
      while (lines.length) {
        if (y < 90 || (lines.length < 10 && y - 12 - lines.length * 14 < 60)) {
          page = newPage();
          y = height - 130;
          heading();
        }
        const chunk = lines.splice(0, Math.floor((y - 72) / 14));
        const rowHeight = 12 + 14 * chunk.length;
        page.drawRectangle({ x: margin, y: y - rowHeight, width: width - margin * 2, height: rowHeight - 1,
          color: highlight ? rgb(0.87, 0.95, 0.93) : rgb(0.96, 0.97, 0.98) });
        page.drawText(label, { x: margin + 10, y: y - 17, font: bold, size: 9, color: muted });
        page.drawText(chunk.join('\n'), { x: valueX, y: y - 17, font: highlight ? bold : regular, size: 10, lineHeight: 14, color: navy });
        y -= rowHeight;
      }
    }
    y -= 18;
  }

  section('Datos de la solicitud', details);
  if (bank) section('Datos bancarios para su transferencia', bank);
  return { filename: `Casavivienda-${reference}.pdf`, contentType: 'application/pdf', content: await doc.saveAsBase64() };
}
