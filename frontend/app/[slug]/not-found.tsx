import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-medium">Note unavailable</h1>
      <p className="text-neutral-500">This note may not exist or is no longer available.</p>
      <Link href="/" className="text-sm text-violet-600 hover:underline">
        Back to home
      </Link>
    </div>
  );
}
