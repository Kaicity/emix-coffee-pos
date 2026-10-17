import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AccessDeniedProps {
  title?: string;
  message?: string;
  backHref?: string;
  backLabel?: string;
}

export default function AccessDenied({
  title = "Quyền Truy Cập Bị Giới Hạn",
  message = "Bạn không có quyền truy cập",
  backHref = "/pos",
  backLabel = "Quay lại Bán hàng (POS)",
}: AccessDeniedProps) {
  return (
    <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-6 text-center">
      <div className="size-16 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-700 mb-4 shadow-xs">
        <ShieldAlert className="size-8" />
      </div>
      <h2 className="text-xl font-bold text-stone-900">
        {title}
      </h2>
      <p className="mt-2 text-sm text-stone-500 max-w-md">
        {message}
      </p>
      <div className="mt-6">
        <Button
          asChild
          className="bg-amber-600 hover:bg-amber-700 text-white font-medium"
        >
          <Link href={backHref}>{backLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
