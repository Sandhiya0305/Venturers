"use client";

import { ErrorHandler } from "@/components/error-handler";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ErrorHandler />
      {children}
    </>
  );
}
