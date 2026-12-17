"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock, Mail, Loader2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    if (errorParam === "account_locked") {
      setAuthError(
        "Tài khoản của bạn đã bị vô hiệu hóa hoặc tạm khóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ mở khóa.",
      );
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "admin@emixcoffee.com",
      password: "12345678",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setAuthError(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          setAuthError(
            "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại.",
          );
        } else if (error.message.includes("Email not confirmed")) {
          setAuthError("Email chưa được xác minh. Vui lòng kiểm tra hộp thư.");
        } else {
          setAuthError(
            error.message || "Đăng nhập thất bại. Vui lòng thử lại sau.",
          );
        }
        setIsLoading(false);
        return;
      }

      if (authData?.user) {
        // Fetch user profile role and active status
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, is_active")
          .eq("id", authData.user.id)
          .single();

        // Check if account is locked / inactive
        if (profile && profile.is_active === false) {
          await supabase.auth.signOut();
          setAuthError(
            "Tài khoản của bạn đã bị vô hiệu hóa hoặc tạm khóa. Vui lòng liên hệ Quản trị viên để mở khóa.",
          );
          setIsLoading(false);
          return;
        }

        // Refresh router & navigate
        router.refresh();
        if (profile?.role === "admin") {
          router.push("/dashboard");
        } else {
          router.push("/pos");
        }
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Đã xảy ra lỗi không xác định khi kết nối hệ thống.";
      setAuthError(message);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 sm:p-6 md:p-8">
      {/* Background Subtle Gradient Blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 size-96 bg-amber-200/30 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 size-96 bg-amber-300/20 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo Card Header */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="relative size-20 rounded-3xl overflow-hidden shadow-xl shadow-stone-900/10 mb-4 p-2 flex items-center justify-center bg-white">
            <Image
              src="/assets/logo-v3.png"
              alt="E-MIX Coffee Logo"
              width={160}
              height={160}
              className="object-contain"
              priority
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-display tracking-tight">
            E-MIX COFFEE POS
          </h1>
          <p className="text-stone-500 text-sm mt-1.5 font-medium">
            Đăng nhập tài khoản ca làm việc của bạn
          </p>
        </div>

        {/* Login Form Card */}
        <Card className="p-2 sm:p-4">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl">Đăng Nhập</CardTitle>
            <CardDescription>
              Nhập thông tin nhân viên hoặc quản lý để vào ca
            </CardDescription>
          </CardHeader>

          <CardContent>
            {authError && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200/80 flex items-start gap-3 text-rose-800 animate-in fade-in slide-in-from-top-2 duration-200">
                <AlertCircle className="size-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-sm font-medium leading-relaxed">
                  {authError}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-5"
              noValidate
            >
              {/* Email Field */}
              <div className="space-y-2">
                <Label htmlFor="email">Email Nhân Viên / Quản Lý</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Mail className="size-5" />
                  </div>
                  <Input
                    id="email"
                    type="email"
                    placeholder="nhanvien@emixcoffee.com"
                    disabled={isLoading}
                    {...register("email")}
                    className={`pl-11 ${
                      errors.email
                        ? "border-rose-400 focus-visible:ring-rose-200"
                        : ""
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-rose-600 font-medium pl-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label htmlFor="password">Mật Khẩu</Label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                    <Lock className="size-5" />
                  </div>
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    disabled={isLoading}
                    {...register("password")}
                    className={`pl-11 pr-12 ${
                      errors.password
                        ? "border-rose-400 focus-visible:ring-rose-200"
                        : ""
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-stone-400 hover:text-stone-600 focus:outline-none cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="size-5" />
                    ) : (
                      <Eye className="size-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-rose-600 font-medium pl-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                size="touch"
                disabled={isLoading}
                className="w-full mt-2 font-bold text-base"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-5 animate-spin text-amber-400" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <span>Đăng Nhập Vào Ca</span>
                )}
              </Button>
            </form>

            {/* Quick Demo Credentials Info */}
            <div className="mt-6 pt-5 border-t border-stone-100 text-center">
              <p className="text-xs text-stone-400">
                Hệ thống POS E-Mix Coffee • Hỗ trợ thiết bị POS Touch & Desktop
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <Loader2 className="size-8 animate-spin text-amber-800" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
