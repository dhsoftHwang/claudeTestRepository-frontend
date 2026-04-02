"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import {
  getResearchers,
  deleteResearcher,
  updatePermission,
} from "@/lib/api";
import Badge from "@/components/Badge";
import Modal from "@/components/Modal";
import { PERMISSION_LABELS, type ResearcherSummary, type Permission } from "@/types";

const PERMISSION_OPTIONS: Permission[] = [
  "ADMIN",
  "DM",
  "CRA",
  "CRC",
  "NOT_APPROVAL",
];

export default function ResearchersPage() {
  const { user } = useAuth();
  const isAdmin = user?.permission === "ADMIN";

  const [researchers, setResearchers] = useState<ResearcherSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<ResearcherSummary | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  async function fetchList() {
    setIsLoading(true);
    setError("");
    try {
      const res = await getResearchers();
      if (res.status === 200 && res.data) {
        setResearchers(res.data);
      } else if (res.status === 403) {
        setError("접근 권한이 없습니다");
      } else {
        setError(res.message || "조회에 실패했습니다");
      }
    } catch {
      setError("서버에 연결할 수 없습니다");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchList();
  }, []);

  async function handlePermissionChange(id: number, newPerm: Permission) {
    setUpdatingId(id);
    setActionMessage("");
    try {
      const res = await updatePermission(id, { permission: newPerm });
      if (res.status === 200) {
        await fetchList();
      } else {
        setActionMessage(res.message || "권한 변경에 실패했습니다");
        await fetchList();
      }
    } catch {
      setActionMessage("서버에 연결할 수 없습니다");
      await fetchList();
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setActionMessage("");
    try {
      const res = await deleteResearcher(deleteTarget.id);
      if (res.status === 200 || res.status === 404) {
        await fetchList();
      } else {
        setActionMessage(res.message || "삭제에 실패했습니다");
      }
    } catch {
      setActionMessage("서버에 연결할 수 없습니다");
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-muted">로딩 중...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-description">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-screen-xl mx-auto w-full px-6 py-8">
      <h1 className="text-2xl font-semibold text-text-primary mb-6">
        연구자 관리
      </h1>

      {actionMessage && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2 mb-4">
          {actionMessage}
        </p>
      )}

      {researchers.length === 0 ? (
        <p className="text-text-description">연구자가 없습니다</p>
      ) : (
        <div className="bg-bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-bg-muted">
                <th className="text-left text-sm font-medium text-text-secondary px-4 py-3">
                  ID
                </th>
                <th className="text-left text-sm font-medium text-text-secondary px-4 py-3">
                  이름
                </th>
                <th className="text-left text-sm font-medium text-text-secondary px-4 py-3">
                  권한
                </th>
                {isAdmin && (
                  <th className="text-left text-sm font-medium text-text-secondary px-4 py-3">
                    관리
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {researchers.map((r) => (
                <tr
                  key={r.id}
                  className="border-t border-border hover:bg-bg-sub transition-colors"
                >
                  <td className="px-4 py-3 text-sm text-text-primary">
                    {r.id}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <Link
                      href={`/researchers/${r.id}`}
                      className="text-text-primary hover:underline"
                    >
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge permission={r.permission} />
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={r.permission}
                          onChange={(e) =>
                            handlePermissionChange(
                              r.id,
                              e.target.value as Permission
                            )
                          }
                          disabled={updatingId === r.id}
                          className="text-sm px-2 py-1 bg-bg-card border border-border rounded-lg focus:outline-none focus:border-border-strong disabled:bg-bg-muted disabled:text-text-muted transition-colors"
                        >
                          {PERMISSION_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                              {PERMISSION_LABELS[p]}
                            </option>
                          ))}
                        </select>

                        {r.id !== user?.id && (
                          <button
                            onClick={() => setDeleteTarget(r)}
                            className="text-sm px-3 py-1 border border-border rounded-lg text-text-description hover:border-border-strong transition-colors"
                          >
                            삭제
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={!!deleteTarget}
        title="연구자 삭제"
        description={`${deleteTarget?.name ?? ""}을(를) 정말 삭제하시겠습니까? 이 작업은 복구할 수 없습니다.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        isConfirming={isDeleting}
      />
    </div>
  );
}
