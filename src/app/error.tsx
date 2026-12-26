"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-screen place-content-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">Maaf, ada gangguan</h1>
      <p>Silakan coba lagi sebentar lagi.</p>
      <button type="button" onClick={reset} className="btn justify-self-center">Coba Lagi</button>
    </main>
  );
}
