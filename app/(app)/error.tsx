"use client";

import { EcranErreur } from "@/components/EcranErreur";

export default function ErreurPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <EcranErreur error={error} reset={reset} />;
}
