"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
    } else {
      setError("Mauvais mot de passe");
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[85dvh] flex-col justify-center px-8">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-leaf text-4xl shadow-lg shadow-leaf/30">🍝</div>
      <h1 className="mt-5 text-4xl font-extrabold tracking-tight">Bouffe</h1>
      <p className="mt-1 text-[15px] text-muted">Le carnet de recettes de la maison.</p>
      <form
        className="mt-8 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          className="w-full rounded-xl border border-line bg-card px-4 py-3.5 outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/15"
        />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy || !password}>
          Entrer
        </Button>
      </form>
    </main>
  );
}
