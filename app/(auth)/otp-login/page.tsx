import Link from "next/link";
import { OtpForm } from "@/components/otp-form";
import { GalleryVerticalEnd } from "lucide-react";

export default function OtpLoginPage() {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <a href="#" className="flex items-center gap-2 self-center font-medium">
          <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
            <GalleryVerticalEnd className="size-4" />
          </div>
          <p>EthioERP Pro</p>
        </a>
        <div className="rounded-lg border bg-card p-6 space-y-4">
          <div className="text-center space-y-1">
            <h1 className="text-xl font-bold">Email OTP Login</h1>
            <p className="text-sm text-muted-foreground">
              Sign in with a verification code
            </p>
          </div>
          <OtpForm />
          <div className="text-center text-sm text-muted-foreground">
            <Link href="/sign-in" className="text-primary hover:underline">
              Use password instead
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
