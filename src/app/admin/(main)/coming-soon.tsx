// まだ作っていないページに表示する、仮の中身です（7-B・7-Cで作ります）。
export function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">{title}</h1>
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
        <p className="mb-1 font-medium">準備中です</p>
        <p>{description}</p>
      </div>
    </section>
  );
}
