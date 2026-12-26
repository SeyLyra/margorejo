import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import { db } from "./db";

export type LetterData = {
  head: string; place: string; date: string; chief: string; logoId: string;
  fields: [string, string][]; purpose: string;
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const letterNumber = (seq: number, code: string, year: number, month: number) =>
  `${String(seq).padStart(3, "0")}/${code}/${ROMAN[month - 1]}/${year}`;

async function logoBytes(id: string) {
  const file = id ? await db.fileAsset.findUnique({ where: { id }, select: { data: true, mime: true } }) : null;
  if (file && file.mime !== "image/webp") return { data: file.data, png: file.mime === "image/png" };
  return { data: await readFile(join(process.cwd(), "public", "logo.png")), png: true };
}

export async function renderLetter(title: string, number: string, d: LetterData) {
  const pdf = await PDFDocument.create();
  const [regular, bold] = [await pdf.embedFont(StandardFonts.TimesRoman), await pdf.embedFont(StandardFonts.TimesRomanBold)];
  pdf.setTitle(`${title} ${number}`);
  const W = 595.28, H = 841.89, L = 70, R = W - 70, SIZE = 12, LEAD = 18;
  let page = pdf.addPage([W, H]);
  let y = H - 60;

  const allowed = new Set(regular.getCharacterSet());
  // Huruf di luar font standar diganti "?" supaya PDF tetap jadi.
  const clean = (s: string) => [...s.normalize("NFC")].map((c) => (allowed.has(c.codePointAt(0)!) ? c : "?")).join("");
  const wrap = (s: string, font: PDFFont, width: number) => {
    const lines: string[] = [];
    let line = "";
    for (let word of clean(s).split(/ +/)) {
      while (font.widthOfTextAtSize(word, SIZE) > width) {
        let n = word.length;
        while (font.widthOfTextAtSize(word.slice(0, n), SIZE) > width) n--;
        if (line) { lines.push(line); line = ""; }
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, SIZE) <= width) line = next;
      else { lines.push(line); line = word; }
    }
    return [...lines, line];
  };
  const room = (need: number) => { if (y - need < 60) { page = pdf.addPage([W, H]); y = H - 70; } };
  const center = (s: string, font: PDFFont, size: number, x0 = L, x1 = R) => {
    const t = clean(s);
    page.drawText(t, { x: x0 + (x1 - x0 - font.widthOfTextAtSize(t, size)) / 2, y, font, size });
  };
  const paragraph = (s: string) => {
    for (const part of s.split("\n"))
      for (const [i, line] of wrap(part, regular, R - L - 30).entries()) {
        room(LEAD);
        page.drawText(line, { x: L + (i === 0 ? 30 : 0), y, font: regular, size: SIZE });
        y -= LEAD;
      }
    y -= 6;
  };

  const { data, png } = await logoBytes(d.logoId);
  const img = png ? await pdf.embedPng(data) : await pdf.embedJpg(data);
  const size = img.scaleToFit(62, 74);
  page.drawImage(img, { x: L, y: H - 120, ...size });
  for (const line of d.head.split("\n").slice(0, 4)) { center(line, bold, 13, L + 60, R); y -= 18; }
  y = Math.min(y, H - 120) - 8;
  page.drawLine({ start: { x: L, y }, end: { x: R, y }, thickness: 2 });
  page.drawLine({ start: { x: L, y: y - 3 }, end: { x: R, y: y - 3 }, thickness: 0.7 });
  y -= 38;

  const heading = title.toUpperCase();
  center(heading, bold, 14);
  const tw = bold.widthOfTextAtSize(clean(heading), 14);
  page.drawLine({ start: { x: (W - tw) / 2, y: y - 3 }, end: { x: (W + tw) / 2, y: y - 3 }, thickness: 1, color: rgb(0, 0, 0) });
  y -= 20;
  center(`Nomor: ${number}`, regular, SIZE);
  y -= 34;

  paragraph("Yang bertanda tangan di bawah ini, Ketua RT, menerangkan bahwa:");
  for (const [label, value] of d.fields)
    for (const [i, line] of wrap(value, regular, R - L - 170).entries()) {
      room(LEAD);
      if (i === 0) { page.drawText(label, { x: L + 30, y, font: regular, size: SIZE }); page.drawText(":", { x: L + 155, y, font: regular, size: SIZE }); }
      page.drawText(line, { x: L + 168, y, font: regular, size: SIZE });
      y -= LEAD;
    }
  y -= 8;
  paragraph("adalah benar warga di lingkungan RT kami.");
  paragraph(`Surat ini dibuat untuk keperluan: ${d.purpose}`);
  paragraph("Demikian surat ini dibuat dengan sebenarnya agar dapat dipergunakan sebagaimana mestinya.");

  room(150);
  y -= 14;
  const mid = W / 2 + 20;
  center(`${d.place}, ${d.date}`, regular, SIZE, mid, R);
  y -= LEAD;
  center("Mengetahui, Ketua RW", regular, SIZE, L, mid - 40);
  center("Ketua RT", regular, SIZE, mid, R);
  y -= 80;
  center("(..............................)", regular, SIZE, L, mid - 40);
  center(d.chief || "(..............................)", bold, SIZE, mid, R);
  return pdf.save();
}
