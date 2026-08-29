import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";

export default function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: { invoice?: string };
}) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <CheckCircle2 className="size-12 text-emerald-500" />
          <h1 className="text-xl font-bold">Payment received</h1>
          <p className="text-sm text-muted-foreground">
            Thank you. Your payment was processed successfully
            {searchParams.invoice ? " and applied to your invoice." : "."}
          </p>
          <Link href="/" className={buttonVariants({ className: "w-full" })}>
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}