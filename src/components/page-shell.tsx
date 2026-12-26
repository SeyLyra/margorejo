export function PageShell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {intro && <p className="mt-1 max-w-2xl text-soft">{intro}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}
