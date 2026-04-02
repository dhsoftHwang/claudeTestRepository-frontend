"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { signup } from "@/lib/api";
import { getMainRoute } from "@/types";
import Input from "@/components/Input";
import Button from "@/components/Button";

export default function SignupPage() {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      router.replace(getMainRoute(user.permission));
    }
  }, [isAuthenticated, user, router]);

  if (isAuthenticated && user) return null;

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!email.trim()) {
      next.email = "이메일을 입력하세요";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = "올바른 이메일 형식을 입력하세요";
    }
    if (!password.trim()) next.password = "비밀번호를 입력하세요";
    if (!name.trim()) next.name = "이름을 입력하세요";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await signup({ email, password, name });
      if (res.status === 201) {
        router.push("/login");
      } else if (res.status === 409) {
        setErrors({ email: "이미 사용 중인 이메일입니다" });
      } else {
        setServerError(res.message || "회원가입에 실패했습니다");
      }
    } catch {
      setServerError("서버에 연결할 수 없습니다");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-bg-card border border-border rounded-lg p-8">
        <h1 className="text-2xl font-semibold text-text-primary mb-6">
          회원가입
        </h1>

        {serverError && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2 mb-4">
            {serverError}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="이메일"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="이메일을 입력하세요"
            error={errors.email}
          />
          <Input
            label="비밀번호"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="비밀번호를 입력하세요"
            error={errors.password}
          />
          <Input
            label="이름"
            type="text"
            value={name}
            onChange={setName}
            placeholder="이름을 입력하세요"
            error={errors.name}
          />
          <Button
            type="submit"
            isLoading={isSubmitting}
            className="w-full mt-2"
          >
            회원가입
          </Button>
        </form>

        <p className="text-sm text-text-description text-center mt-6">
          이미 계정이 있으신가요?{" "}
          <Link
            href="/login"
            className="text-text-description hover:text-text-primary transition-colors underline"
          >
            로그인
          </Link>
        </p>
      </div>
    </div>
  );
}
