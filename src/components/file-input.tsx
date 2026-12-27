"use client";
import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";

const ACCEPT = { image: "image/jpeg,image/png,image/webp", document: ".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.webp" };

/**
 * Kalau `direct`, file dikirim langsung ke Vercel Blob begitu dipilih, lalu formulir
 * hanya membawa alamatnya. Kalau tidak, file ikut formulir seperti biasa.
 */
export function FileInput({ name, kind, max, direct, required }: { name: string; kind: "image" | "document"; max: number; direct: boolean; required?: boolean }) {
  const latest = useRef(0);
  const [value, setValue] = useState("");
  const [info, setInfo] = useState<{ text: string; error?: boolean } | null>(null);

  async function pick(input: HTMLInputElement) {
    const turn = ++latest.current;
    const file = input.files?.[0];
    // Pesan di setCustomValidity menahan formulir supaya tidak terkirim sebelum file selesai.
    const show = (text: string, error?: boolean, block = "") => { setInfo(text ? { text, error } : null); input.setCustomValidity(block); };
    setValue("");
    if (!file) return show("");
    if (file.size > max) return show(`File terlalu besar. Maksimal ${max / 1024 / 1024} MB.`, true, "File terlalu besar.");
    if (!direct) return show("");
    show("Mengunggah… 0%", false, "Tunggu, file masih diunggah.");
    const path = `berkas/${crypto.randomUUID()}`;
    try {
      await upload(path, file, {
        access: "private", handleUploadUrl: "/api/unggah", clientPayload: kind,
        onUploadProgress: (p) => { if (turn === latest.current) setInfo({ text: `Mengunggah… ${Math.round(p.percentage)}%` }); },
      });
      if (turn !== latest.current) return;
      setValue(JSON.stringify({ path, name: file.name }));
      show("File siap. Klik tombol simpan.");
    } catch {
      if (turn === latest.current) show("File gagal diunggah. Periksa internet, lalu pilih filenya lagi.", true, "File gagal diunggah.");
    }
  }

  return (
    <>
      <input type="file" name={direct ? undefined : name} data-file={name} accept={ACCEPT[kind]} required={required} className="input" onChange={(e) => pick(e.currentTarget)} />
      {direct && <input type="hidden" name={name} value={value} />}
      {info && <span role={info.error ? "alert" : "status"} className={`text-xs font-normal ${info.error ? "text-red-700" : "text-green-800"}`}>{info.text}</span>}
    </>
  );
}
