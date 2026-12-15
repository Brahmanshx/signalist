import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center px-4 py-12">
      <Link
        className="mb-8 text-xl font-semibold tracking-tight"
        href="/"
        aria-label="Signalist home"
      >
        Signalist<span className="text-accent">.</span>
      </Link>
      {children}
    </main>
  );
}
