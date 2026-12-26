import "server-only";
import nodemailer from "nodemailer";
import { getSettings } from "./data";

type Result = { via: string; ok: boolean; reason?: string };

async function email(to: string, subject: string, body: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(SMTP_PORT) || 465;
  await nodemailer
    .createTransport({
      host: SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 10000, socketTimeout: 10000,
    })
    .sendMail({ from: SMTP_USER, to, subject, text: body });
}

/** Fonnte: layanan pihak ketiga untuk mengirim WhatsApp. https://docs.fonnte.com */
async function whatsapp(to: string, body: string) {
  const res = await fetch("https://api.fonnte.com/send", {
    method: "POST",
    headers: { Authorization: process.env.FONNTE_TOKEN! },
    body: new URLSearchParams({ target: to, message: body, countryCode: "0" }),
    signal: AbortSignal.timeout(10000),
  });
  const json = (await res.json().catch(() => ({}))) as { status?: boolean; reason?: string };
  if (json.status !== true) throw new Error(json.reason ?? `status ${res.status}`);
}

/** Mengirim ke semua saluran yang alamat dan kuncinya sudah diisi. Tidak pernah melempar error. */
export async function sendAlert(subject: string, body: string): Promise<Result[]> {
  const s = await getSettings();
  const jobs: [string, Promise<void>][] = [];
  if (s.notifyEmail && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
    jobs.push(["email", email(s.notifyEmail, subject, body)]);
  if (s.notifyWhatsapp && process.env.FONNTE_TOKEN) jobs.push(["WhatsApp", whatsapp(s.notifyWhatsapp, `*${subject}*\n${body}`)]);
  return Promise.all(
    jobs.map(([via, job]) =>
      job.then(
        () => ({ via, ok: true }),
        (e: Error) => {
          console.error(`Pemberitahuan ${via} gagal:`, e.message);
          return { via, ok: false, reason: e.message.slice(0, 150) };
        },
      ),
    ),
  );
}

/** Nama, HP, dan keperluan warga sengaja tidak ikut dikirim ke layanan luar. */
export async function notifyNewRequest(type: string) {
  try {
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const site = process.env.SITE_URL || (host && `https://${host}`);
    await sendAlert("Permohonan baru dari warga", `Jenis: ${type}\nBuka ${site ? `${site}/admin/pelayanan` : "dashboard portal RT"} untuk memprosesnya.`);
  } catch (e) {
    console.error("Pemberitahuan gagal:", e);
  }
}
