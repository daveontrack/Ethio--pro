import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { XCircle } from "lucide-react";

export default function PaymentFailurePage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <XCircle className="size-12 text-rose-500" />
          <h1 className="text-xl font-bold">Payment not completed</h1>
          <p className="text-sm text-muted-foreground">
            The payment was cancelled or could not be processed. No charge was made.
          </p>
          <Link href="/" className={buttonVariants({ variant: "outline", className: "w-full" })}>
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}