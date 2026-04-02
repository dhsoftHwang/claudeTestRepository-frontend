"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { deleteMyAccount } from "@/lib/api";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import Modal from "@/components/Modal";

export default function MyPage() {
  const { user, logout } = useAuth();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-text-muted">로딩 중...</p>
      </div>
    );
  }

  async function handleDelete() {
    setIsDeleting(true);
    setError("");
    try {
      const res = await deleteMyAccount();
      if (res.status === 200) {
        logout();
      } else if (res.status === 403) {
        setError("관리자 계정은 삭제할 수 없습니다");
        setShowDeleteModal(false);
      } else {
        setError(res.message || "계정 삭제에 실패했습니다");
      }
    } catch {
      setError("서버에 연결할 수 없습니다");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="max-w-screen-xl mx-auto w-full px-6 py-8">
      <h1 className="text-2xl font-semibold text-text-primary mb-6">
        마이페이지
      </h1>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2 mb-4 max-w-lg">
          {error}
        </p>
      )}

      <div className="bg-bg-card border border-border rounded-lg p-8 max-w-lg">
        <dl className="flex flex-col gap-4">
          <div>
            <dt className="text-sm text-text-secondary mb-1">이메일</dt>
            <dd className="text-text-primary">{user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-text-secondary mb-1">이름</dt>
            <dd className="text-text-primary">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-text-secondary mb-1">권한</dt>
            <dd>
              <Badge permission={user.permission} />
            </dd>
          </div>
        </dl>

        <div className="flex gap-3 mt-8">
          {user.permission !== "ADMIN" && (
            <Button
              variant="secondary"
              onClick={() => setShowDeleteModal(true)}
            >
              계정 삭제
            </Button>
          )}
          <Button variant="secondary" onClick={logout}>
            로그아웃
          </Button>
        </div>
      </div>

      <Modal
        isOpen={showDeleteModal}
        title="계정 삭제"
        description="계정을 삭제하면 복구할 수 없습니다. 정말 삭제하시겠습니까?"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
        isConfirming={isDeleting}
      />
    </div>
  );
}
