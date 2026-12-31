/**
 * PDF export. The built-in PDF fonts cover Western scripts only, so documents
 * containing Arabic or other scripts go through the browser's own Save as PDF,
 * which shapes them correctly, instead of producing a broken file.
 */
import { toast } from 'sonner';
import type { jsPDF } from 'jspdf';
import type { BizDocument, Client, Invoice, Settings } from '@/domain/schema';
import { invoicePayments, invoiceView } from '@/domain/finance';
import type { Transaction } from '@/domain/schema';
import { fmtExact as fmtMoney, lineTotal } from '@/domain/money';
import { fmtDay } from '@/domain/dates';

const WIN = /^[\x09\x0a\x0d\x20-\x7e\xa0-\xff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2122]*$/;
export const pdfSafe = (...xs: string[]) => xs.every((x) => WIN.test(x));
const GOLD = [158, 124, 55] as const, INK = [22, 23, 26] as const, MUTE = [100, 102, 110] as const;
const M = 16, W = 210, H = 297;

async function start() {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  return { doc: new jsPDF({ unit: 'mm', format: 'a4' }), autoTable };
}
function mark(doc: jsPDF, x: number, y: number, w: number) {
  const k = w / 192;
  doc.setFillColor(...GOLD);
  const poly = (p: number[][]) => doc.lines(p.slice(1).map((q, i) => [(q[0] - p[i][0]) * k, (q[1] - p[i][1]) * k]), x + p[0][0] * k, y + p[0][1] * k, [1, 1], 'F', true);
  poly([[96, 0], [192, 151.6], [169.4, 151.6], [96, 35.8], [22.6, 151.6], [0, 151.6]]);
  poly([[96, 81.6], [140.3, 151.6], [118.7, 151.6], [96, 115.8], [73.3, 151.6], [51.7, 151.6]]);
}
function text(doc: jsPDF, s: string | string[], x: number, y: number, o: { size?: number; bold?: boolean; color?: readonly [number, number, number]; right?: boolean } = {}) {
  doc.setFont('helvetica', o.bold ? 'bold' : 'normal').setFontSize(o.size ?? 9.5).setTextColor(...(o.color ?? INK));
  doc.text(s, x, y, { align: o.right ? 'right' : 'left', lineHeightFactor: 1.45 });
}
function head(doc: jsPDF, s: Settings, title: string, sub: string) {
  mark(doc, M, M, 11);
  text(doc, s.company, M + 15, M + 4.5, { bold: true, size: 11 });
  const contact = [s.website.replace(/^https?:\/\//, '').replace(/\/$/, ''), s.email, s.phone, s.address].filter(Boolean).join('   ');
  text(doc, doc.splitTextToSize(contact, 95), M + 15, M + 9, { size: 8, color: MUTE });
  text(doc, title, W - M, M + 6, { bold: true, size: 21, right: true });
  text(doc, sub, W - M, M + 12.5, { color: MUTE, right: true });
  doc.setDrawColor(...GOLD).setLineWidth(0.6).line(M, M + 19, W - M, M + 19);
}
function foot(doc: jsPDF, s: Settings) {
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); text(doc, s.company, M, H - 9, { size: 8, color: MUTE }); text(doc, `Page ${i} of ${n}`, W - M, H - 9, { size: 8, color: MUTE, right: true }); }
}
/** Only what is printed on the page decides whether the built-in fonts can write it. */
const letterhead = (s: Settings) => [s.company, s.website, s.email, s.phone, s.address];
const viaPrint = () => { toast.info('This contains Arabic or other non-Latin text. Choose “Save as PDF” in the print window.'); setTimeout(() => print(), 400); };

/** Writes a block of text, continuing on new pages. Returns the next free y. */
function block(doc: jsPDF, s: string, y: number, width = W - 2 * M) {
  doc.setFont('helvetica', 'normal').setFontSize(9.5);
  for (const line of doc.splitTextToSize(s.replaceAll('\r', ''), width) as string[]) {
    if (y > H - 20) { doc.addPage(); y = M + 6; }
    text(doc, line, M, y); y += 4.9;
  }
  return y;
}

export async function invoicePdf(inv: Invoice, client: Client | undefined, s: Settings, txns: Transaction[]) {
  if (!pdfSafe(JSON.stringify([inv, client?.name, client?.contact, client?.email, client?.phone, client?.country, letterhead(s)]))) return viaPrint();
  const { doc, autoTable } = await start();
  const v = invoiceView(inv, txns);
  head(doc, s, 'Invoice', inv.number);
  let y = M + 28;
  text(doc, 'Billed to', M, y, { color: MUTE, size: 8.5 });
  text(doc, client?.name ?? 'No client chosen', M, y + 5, { bold: true, size: 11 });
  const lines = client ? [client.contact, client.email, client.phone, client.country].filter(Boolean) : [];
  if (lines.length) text(doc, lines, M, y + 10);
  ([['Issued', inv.issueDate ? fmtDay(inv.issueDate) : 'Not set'], ['Due', inv.dueDate ? fmtDay(inv.dueDate) : 'On receipt'], ['Status', v.status]] as const).forEach(([k, x], i) => { text(doc, k, W - M - 45, y + i * 5.5, { color: MUTE }); text(doc, x, W - M, y + i * 5.5, { right: true }); });
  y += 14 + Math.max(lines.length * 5, 6);
  autoTable(doc, {
    startY: y, margin: { left: M, right: M, bottom: 20 }, theme: 'plain',
    head: [['Description', 'Qty', 'Unit price', 'Amount']], body: inv.items.map((i) => [i.description, String(i.quantity), fmtMoney(i.unitCents), fmtMoney(lineTotal(i.quantity, i.unitCents))]),
    styles: { font: 'helvetica', fontSize: 9.5, textColor: [...INK], cellPadding: { top: 2.6, bottom: 2.6, left: 0, right: 2 }, lineColor: [220, 220, 215], lineWidth: { bottom: 0.2 } },
    headStyles: { textColor: [...MUTE], fontStyle: 'normal' }, columnStyles: { 1: { halign: 'right', cellWidth: 18 }, 2: { halign: 'right', cellWidth: 32 }, 3: { halign: 'right', cellWidth: 34 } },
    didParseCell: (h) => { if (h.section === 'head' && h.column.index) h.cell.styles.halign = 'right'; },
  });
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (y > H - 70) { doc.addPage(); y = M + 6; }
  const rows: [string, number, boolean?][] = [['Subtotal', v.subtotal]];
  if (v.discount) rows.push(['Discount', -v.discount]);
  if (v.tax) rows.push([`Tax (${inv.taxPercent}%)`, v.tax]);
  rows.push(['Total', v.total, true], ['Received', v.received]);
  for (const [k, c, bold] of rows) { text(doc, k, W - M - 70, y, { bold, color: bold ? INK : MUTE }); text(doc, fmtMoney(c), W - M, y, { bold, right: true }); y += 6; }
  doc.setDrawColor(...GOLD).setLineWidth(0.4).line(W - M - 70, y - 2.5, W - M, y - 2.5); y += 4;
  text(doc, 'Balance due', W - M - 70, y, { bold: true, size: 12 }); text(doc, fmtMoney(v.balance), W - M, y, { bold: true, size: 12, right: true }); y += 12;
  const paid = invoicePayments(inv, txns);
  if (paid.length) {
    if (y > H - 38) { doc.addPage(); y = M + 6; }
    text(doc, 'Payments received', M, y, { bold: true });
    autoTable(doc, { startY: y + 2, margin: { left: M, right: M, bottom: 20 }, theme: 'plain', body: paid.map((t) => [fmtDay(t.date), `${t.type === 'Refund' ? 'Refund' : t.category}, ${t.method}`, fmtMoney(t.type === 'Refund' ? -t.amountCents : t.amountCents)]), styles: { font: 'helvetica', fontSize: 9, textColor: [...INK], cellPadding: { top: 1.8, bottom: 1.8, left: 0, right: 0 }, lineColor: [225, 225, 220], lineWidth: { bottom: 0.2 } }, columnStyles: { 0: { cellWidth: 32 }, 2: { halign: 'right', cellWidth: 34 } } });
    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }
  for (const [k, t] of [['Payment instructions', inv.paymentInstructions], ['Notes', inv.notes]]) if (t) { if (y > H - 34) { doc.addPage(); y = M + 6; } text(doc, k, M, y, { bold: true }); y = block(doc, t, y + 5.5) + 4; }
  foot(doc, s);
  doc.save(`${inv.number}.pdf`);
}

export async function documentPdf(x: BizDocument, client: Client | undefined, s: Settings) {
  if (!pdfSafe(JSON.stringify([x, client?.name ?? '', letterhead(s)]))) return viaPrint();
  const { doc } = await start();
  head(doc, s, x.kind, x.number || (x.date ? fmtDay(x.date) : 'Draft'));
  let y = M + 32;
  for (const l of doc.setFont('helvetica', 'bold').setFontSize(17).splitTextToSize(x.title, W - 2 * M) as string[]) { text(doc, l, M, y, { bold: true, size: 17 }); y += 8; }
  const meta = [client && `Prepared for ${client.name}`, x.date && fmtDay(x.date), x.validUntil && `Valid until ${fmtDay(x.validUntil)}`].filter(Boolean).join('   ');
  if (meta) { text(doc, meta, M, y, { color: MUTE }); y += 10; }
  if (x.priceCents) { text(doc, 'Price', M, y, { color: MUTE }); text(doc, fmtMoney(x.priceCents), M, y + 6, { bold: true, size: 13 }); if (x.depositCents) { text(doc, 'Deposit', M + 55, y, { color: MUTE }); text(doc, fmtMoney(x.depositCents), M + 55, y + 6, { bold: true, size: 13 }); } y += 17; }
  const signed = x.kind === 'Agreement', SIGN = 24;
  for (const [i, c] of x.sections.entries()) {
    // Keep the closing section with the signatures, so they never stand alone on a page.
    const lines = signed && i === x.sections.length - 1 ? doc.setFont('helvetica', 'normal').setFontSize(9.5).splitTextToSize(c.body, W - 2 * M).length : 0;
    const closing = lines && lines < 30 ? 11 + lines * 4.9 + SIGN : 0;
    if (y > H - 38 || y + closing > H - 14) { doc.addPage(); y = M + 6; }
    text(doc, c.heading, M, y, { bold: true, size: 11 });
    y = block(doc, c.body, y + 6) + 5;
  }
  if (signed) {
    if (y + SIGN > H - 14) { doc.addPage(); y = M + 6; }
    y += 13;
    doc.setDrawColor(...MUTE).setLineWidth(0.2).line(M, y, M + 78, y).line(W - M - 78, y, W - M, y);
    text(doc, [`${client?.name ?? 'Client'}`, 'Name, signature and date'], M, y + 5, { color: MUTE }); text(doc, [s.company, 'Name, signature and date'], W - M - 78, y + 5, { color: MUTE });
  }
  foot(doc, s);
  doc.save(`${(x.number || x.title).replace(/[^\w-]+/g, '-')}.pdf`);
}
