export const dynamic = "force-dynamic";

export default async function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="text-5xl font-black text-emerald-700">404</h1>
      <p className="mt-3 text-sm text-slate-600">Questa pagina non esiste.</p>
    </div>
  );
}
