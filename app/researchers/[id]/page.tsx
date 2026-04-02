"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getResearcher } from "@/lib/api";
import Badge from "@/components/Badge";
import type { Researcher } from "@/types";

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ResearcherDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [researcher, setResearcher] = useState<Researcher | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isNaN(id)) {
      setError("잘못된 연구자 ID입니다");
      setIsLoading(false);
      return;
    }

    let timer: ReturnType<typeof setTimeout>;

    async function fetchData() {
      setIsLoading(true);
      try {
        const res = await getResearcher(id);
        if (res.status === 200 && res.data) {
          setResearcher(res.data);
        } else if (res.status === 404) {
          setError("연구자를 찾을 수 없습니다");
          timer = setTimeout(() => router.push("/researchers"), 2000);
        } else {
          setError(res.message || "조회에 실패했습니다");
        }
      } catch {
        setError("서버에 연결할 수 없습니다");
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();

    return () => clearTimeout(timer);
  }, [id, router]);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-muted">로딩 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center flex-col gap-4">
        <p className="text-text-description">{error}</p>
        <Link
          href="/researchers"
          className="text-sm text-text-description hover:text-text-primary transition-colors underline"
        >
          목록으로 돌아가기
        </Link>
      </div>
    );
  }

  if (!researcher) return null;

  return (
    <div className="max-w-screen-xl mx-auto w-full px-6 py-8">
      <Link
        href="/researchers"
        className="text-sm text-text-description hover:text-text-primary transition-colors mb-6 inline-block"
      >
        ← 목록으로 돌아가기
      </Link>

      <div className="bg-bg-card border border-border rounded-lg p-8 max-w-2xl">
        <h1 className="text-2xl font-semibold text-text-primary mb-6">
          연구자 상세 정보
        </h1>

        <dl className="flex flex-col gap-4">
          <div>
            <dt className="text-sm text-text-secondary mb-1">이메일</dt>
            <dd className="text-text-primary">{researcher.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-text-secondary mb-1">이름</dt>
            <dd className="text-text-primary">{researcher.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-text-secondary mb-1">권한</dt>
            <dd>
              <Badge permission={researcher.permission} />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-text-secondary mb-1">가입일</dt>
            <dd className="text-text-primary">
              {formatDate(researcher.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-text-secondary mb-1">수정일</dt>
            <dd className="text-text-primary">
              {formatDate(researcher.updatedAt)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
