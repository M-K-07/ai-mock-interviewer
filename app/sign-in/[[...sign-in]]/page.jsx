import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

export default function SignInPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#050608] px-4 overflow-hidden">
      <div
        className="ambient-glow"
        style={{ width: 520, height: 260, top: -100, opacity: 0.3 }}
      />
      <Link href="/" className="relative z-10 mb-8">
        <BrandLogo />
      </Link>
      <div className="relative z-10">
        <Suspense
          fallback={
            <div className="surface-card h-[420px] w-[380px] animate-pulse" />
          }
        >
          <SignIn />
        </Suspense>
      </div>
    </div>
  );
}
