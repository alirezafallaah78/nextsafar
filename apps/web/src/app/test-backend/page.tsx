import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "debug", robots: { index: false, follow: false } };

export default function TestBackendPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
  return (
    <div className="ns-container py-10 text-sm" dir="ltr">
      <h1 className="text-lg font-bold mb-4">Backend debug (dev only)</h1>
      <p><strong>NEXT_PUBLIC_API_URL:</strong> {apiUrl}</p>
    </div>
  );
}
