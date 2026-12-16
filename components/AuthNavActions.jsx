"use client";

import Link from "next/link";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";

export default function AuthNavActions() {
  return (
    <div className="flex items-center gap-3">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className="btn-outline">
            Log in
          </button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button type="button" className="btn-white">
            Start free
          </button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <Link href="/dashboard" className="btn-outline">
          Dashboard
        </Link>
        <UserButton
          appearance={{
            elements: {
              avatarBox: "h-9 w-9 ring-1 ring-[#1f1e2a]",
            },
          }}
        />
      </Show>
    </div>
  );
}
