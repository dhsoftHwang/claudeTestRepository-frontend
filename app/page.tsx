"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { getMainRoute } from "@/types";

export default function HomePage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    router.replace(getMainRoute(user.permission));
  }, [isLoading, isAuthenticated, user, router]);

  return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-text-muted">로딩 중...</p>
    </div>
  );
}
