import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, rgb, StandardFonts, type PDFFont } from "pdf-lib";
import type { Prisma, Household, Resident } from "@/generated/prisma/client";
import { GENDER_LABEL } from "./constants";
import { getSettings } from "./data";
import { db } from "./db";
import { UserError } from "./form";
import { fmtDate, toDateInput } from "./format";
import { openFile } from "./upload";

export type LetterData = {
  head: string; place: string; date: string; chief: string; logoId: string;
  fields: [string, string][]; purpose: string;
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const letterNumber = (seq: number, code: string, year: number, month: number) =>
  `${String(seq).padStart(3, "0")}/${code}/${ROMAN[month - 1]}/${year}`;

/**
 * Menerbitkan nomor surat. Dipanggil di dalam transaksi; antreannya membuat nomor
 * selalu urut dan satu permohonan tidak mendapat dua surat otomatis.
 */
export async function issueLetter(
  tx: Prisma.TransactionClient,
  v: { resident: Resident & { household: Household }; title: string; purpose: string; createdBy: string; requestId?: number | null; number?: string; once?: boolean },
) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(4005)`;
  if (v.once && v.requestId) {
    const existing = await tx.letter.findFirst({ where: { requestId: v.requestId }, orderBy: { id: "desc" } });
    if (existing) return existing;
  }
  const [s, chief] = await Promise.all([
    getSettings(),
    db.official.findFirst({ where: { archived: false, position: { equals: "Ketua RT", mode: "insensitive" } }, orderBy: { order: "asc" } }),
  ]);
  const now = new Date(), r = v.resident;
  if (!r.nik) throw new UserError(`NIK ${r.name} belum diisi. Lengkapi dulu di Data Kependudukan.`);
  const [year, month] = toDateInput(now).split("-").map(Number);
  const data: LetterData = {
    head: s.letterHead, place: s.letterPlace, date: fmtDate(now), chief: chief?.name ?? "", logoId: s.logoId, purpose: v.purpose,
    fields: [
      ["Nama", r.name],
      ["NIK", r.nik],
      ["No. KK", r.household.noKK ?? "-"],
      [r.birthPlace ? "Tempat, tgl lahir" : "Tanggal lahir", `${r.birthPlace ? `${r.birthPlace}, ` : ""}${r.birthDate ? fmtDate(r.birthDate) : "-"}`],
      ["Jenis kelamin", GENDER_LABEL[r.gender]],
      ["Pekerjaan", r.job ?? "-"],
      ["Alamat", r.household.address],
    ],
  };
  const seq = ((await tx.letter.aggregate({ where: { year }, _max: { seq: true } }))._max.seq ?? 0) + 1;
  const number = v.number || letterNumber(seq, s.letterCode, year, month);
  return tx.letter.create({ data: { year, seq, number, title: v.title, name: r.name, data, requestId: v.requestId, createdBy: v.createdBy } });
}

export async function letterResponse(letter: { title: string; number: string; data: unknown }, download = false) {
  const pdf = await renderLetter(letter.title, letter.number, letter.data as LetterData);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="Surat-${letter.number.replace(/[^A-Za-z0-9]+/g, "-")}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

async function logoBytes(id: string) {
  const file = id ? await db.fileAsset.findUnique({ where: { id }, select: { data: true, blobPath: true, mime: true } }) : null;
  const body = file && file.mime !== "image/webp" ? await openFile(file) : null;
  if (body) return { data: new Uint8Array(await new Response(body).arrayBuffer()), png: file!.mime === "image/png" };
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
  for (const line of d.head.split("\n").slice(0, 4)) {
    const width = bold.widthOfTextAtSize(clean(line), 14);
    center(line, bold, Math.min(14, (14 * (R - L - 90)) / width), L + 70, R);
    y -= 20;
  }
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

  paragraph("Yang bertanda tangan di bawah ini menerangkan bahwa:");
  for (const [label, value] of [...d.fields, ["Keperluan", d.purpose]])
    for (const [i, line] of value.split("\n").flatMap((v) => wrap(v, regular, R - L - 170)).entries()) {
      room(LEAD);
      if (i === 0) { page.drawText(label, { x: L + 30, y, font: regular, size: SIZE }); page.drawText(":", { x: L + 155, y, font: regular, size: SIZE }); }
      page.drawText(line, { x: L + 168, y, font: regular, size: SIZE });
      y -= LEAD;
    }
  y -= 8;
  paragraph("Berdasarkan permohonan yang telah diperiksa, RT 004 / RW 005 Dukuh Margorejo menerbitkan surat ini untuk dipergunakan sebagaimana mestinya.");

  room(150);
  y -= 14;
  const mid = W / 2 + 20;
  center(`${d.place}, ${d.date}`, regular, SIZE, mid, R);
  y -= LEAD;
  center("Ketua RT 004 / RW 005", regular, SIZE, mid, R);
  y -= 80;
  center(d.chief || "(..............................)", bold, SIZE, mid, R);
  return pdf.save();
}
