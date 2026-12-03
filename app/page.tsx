import { Suspense } from "react";
import { Home } from "@/components/Home";
import { teamConfig } from "@/lib/server-config";

export default function Page() {
  const team = teamConfig();
  return (
    <Suspense fallback={<main className="min-h-dvh bg-ink" />}>
      <Home teamHost={team?.host ?? null} codeRequired={Boolean(team?.accessCode)} />
    </Suspense>
  );
}
