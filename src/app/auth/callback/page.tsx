"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";

let exchange: Promise<string> | undefined;
function finishLogin() {
  return (exchange ??= (async () => {
    const client = getSupabase();
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    // Remove the one-time code from browser history immediately.
    window.history.replaceState(null, "", "/auth/callback");
    if (!client || !code || params.has("error")) {
      return "Đăng nhập chưa hoàn tất. Vui lòng quay về trang chủ và thử lại.";
    }
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (error)
      return "Không thể đăng nhập. Vui lòng thử lại trên cùng trình duyệt.";
    window.location.replace("/");
    return "";
  })().catch(() => "Không thể kết nối dịch vụ đăng nhập."));
}
export default function AuthCallback() {
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void finishLogin().then((message) => {
      if (active) setError(message);
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="notice">
      <h1>{error || "Đang đăng nhập…"}</h1>
      <Link className="btn" href="/">
        Về trang chủ
      </Link>
    </div>
  );
}
