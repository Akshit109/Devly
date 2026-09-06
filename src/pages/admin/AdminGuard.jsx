import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { LoaderCircle } from "lucide-react";

import { supabase } from "../../lib/supabase";

export default function AdminGuard() {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setStatus("unauthenticated");
      return;
    }

    const { data, error } = await supabase.rpc("is_admin");

    if (error || data !== true) {
      setStatus("forbidden");
      return;
    }

    setStatus("authorized");
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] text-white">
        <div className="flex items-center gap-3 text-white/40">
          <LoaderCircle
            size={20}
            className="animate-spin"
          />
          Checking admin access...
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (status === "forbidden") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}