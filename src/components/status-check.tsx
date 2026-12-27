"use client";
import { startTransition, useActionState } from "react";
import { checkRequest } from "@/actions/public";
import { Badge, Field } from "./ui";

export function StatusCheck() {
  const [state, dispatch, pending] = useActionState(checkRequest, null);
  const r = state?.found;
  return (
    <>
      <form
        action={dispatch}
        onSubmit={(e) => {
          e.preventDefault(); // isian tetap ada setelah dicek
          const fd = new FormData(e.currentTarget);
          startTransition(() => dispatch(fd));
        }}
        className="grid gap-3"
      >
        <Field label="Kode pelacakan"><input name="code" className="input uppercase" required maxLength={20} placeholder="SR-2026-000001" autoComplete="off" /></Field>
        <Field label="NIK"><input name="nik" className="input" required inputMode="numeric" maxLength={16} pattern="[0-9]{16}" title="16 angka" autoComplete="off" /></Field>
        <button className="btn" disabled={pending}>{pending ? "Mohon tunggu…" : "Cek Status"}</button>
      </form>
      {state?.error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
      {r && (
        <div role="status" className="mt-4 grid gap-1 border-t border-line pt-4 text-sm">
          <p><Badge value={r.status} /></p>
          <strong>{r.type}</strong>
          <p className="text-soft">Diajukan {r.date}</p>
          {r.number && <p>Nomor surat: <strong>{r.number}</strong></p>}
          {r.note && <p className="mt-1 whitespace-pre-line">Catatan RT: {r.note}</p>}
          {r.url && (
            <>
              <div className="mt-2 flex flex-wrap gap-2">
                <a className="btn" href={r.url} target="_blank">Lihat Surat PDF</a>
                <a className="btn-light" href={`${r.url}?unduh=1`}>Unduh PDF</a>
              </div>
              <p className="text-xs text-soft">Tautan berlaku 5 menit. Kalau sudah habis, klik Cek Status lagi.</p>
            </>
          )}
        </div>
      )}
    </>
  );
}
