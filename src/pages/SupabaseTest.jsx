import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Testing Supabase...");

  useEffect(() => {
    async function testConnection() {
      const { error } = await supabase
        .from("profiles")
        .select("id")
        .limit(1);

      if (error) {
        console.log("Supabase response:", error);

        if (
          error.code === "42P01" ||
          error.message?.includes("profiles")
        ) {
          setStatus(
            "SUPABASE CONNECTED — PROFILES TABLE NOT CREATED YET"
          );
        } else {
          setStatus(`Supabase error: ${error.message}`);
        }

        return;
      }

      setStatus("SUPABASE CONNECTED");
    }

    testConnection();
  }, []);

  return (
    <main className="min-h-screen bg-[#0A0A0A] text-white flex items-center justify-center px-6">
      <div className="w-full max-w-xl border border-white/10 bg-[#090909] p-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-white/40">
          Devly Backend
        </p>

        <h1 className="text-3xl font-black italic uppercase">
          {status}
        </h1>

        <div className="mt-6 h-px bg-white/10" />

        <p className="mt-5 text-sm text-white/50">
          Supabase will handle authentication, database, storage,
          realtime messaging and security.
        </p>
      </div>
    </main>
  );
}