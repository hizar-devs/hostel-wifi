import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#060d1b] p-6 text-center text-slate-100">
      <p className="text-5xl font-semibold text-blue-400">404</p>
      <h1 className="text-xl font-semibold">This page does not exist</h1>
      <p className="max-w-sm text-sm text-slate-400">The link may be old or mistyped.</p>
      <Link href="/" prefetch={false} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">Go to HostelNet</Link>
    </main>
  );
}
