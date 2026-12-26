"use client";
import { startTransition, useActionState } from "react";
import type { FormState } from "@/lib/form";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/** Form yang menampilkan pesan dan tidak menghapus isian ketika ada kesalahan. */
export function ActionForm({ action, submit, children, className = "grid gap-4" }: {
  action: Action; submit: string; children: React.ReactNode; className?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  return (
    <form
      action={dispatch}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        startTransition(() => dispatch(fd));
      }}
      className={className}
    >
      {children}
      {state?.error && <p role="alert" className="col-span-full rounded-lg bg-red-50 whitespace-pre-line px-3 py-2 text-sm text-red-800">{state.error}</p>}
      {state?.success && <p role="status" className="col-span-full rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{state.success}</p>}
      {state?.code && (
        <p className="col-span-full text-sm">
          {state.codeLabel}: <strong className="ml-1 text-lg tracking-wider select-all">{state.code}</strong>
        </p>
      )}
      <div className="col-span-full"><button className="btn" disabled={pending}>{pending ? "Mohon tunggu…" : submit}</button></div>
    </form>
  );
}

/** Tombol satu klik (hapus, setujui, dll) dengan konfirmasi opsional. */
export function ActionButton({ action, id, fields, confirmText, className = "btn-light", children }: {
  action: Action; id: number; fields?: Record<string, string>; confirmText?: string; className?: string; children: React.ReactNode;
}) {
  const [state, dispatch, pending] = useActionState(action, null);
  return (
    <form action={dispatch} className="inline" onSubmit={(e) => { if (confirmText && !confirm(confirmText)) e.preventDefault(); }}>
      <input type="hidden" name="id" value={id} />
      {Object.entries(fields ?? {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={className} disabled={pending}>{children}</button>
      {state?.error && <span role="alert" className="block text-xs text-red-700">{state.error}</span>}
      {state?.success && <span role="status" className="mt-1 block text-xs text-green-800">{state.success}</span>}
      {state?.code && <span className="block text-sm">{state.codeLabel}: <strong className="select-all">{state.code}</strong></span>}
    </form>
  );
}

export function PrintButton() {
  return <button type="button" className="btn print:hidden" onClick={() => window.print()}>Cetak / Simpan PDF</button>;
}
