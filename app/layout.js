import { ClerkProvider } from "@clerk/nextjs";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: "Mock Mate — Practice the interview before it happens",
  description:
    "An AI interviewer that listens, asks follow-ups from your answers, and shows you what to fix across technical and non-technical roles.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#050608] text-white font-sans selection:bg-[#7064f2]/30 selection:text-white">
        <ClerkProvider
          signInFallbackRedirectUrl="/dashboard"
          signUpFallbackRedirectUrl="/onboarding"
          appearance={{
            variables: {
              colorPrimary: "#7064f2",
              colorBackground: "#0f1219",
              colorForeground: "#ffffff",
              colorMutedForeground: "#8f94a6",
              colorNeutral: "#ffffff",
              colorText: "#ffffff",
              colorTextSecondary: "#8f94a6",
              colorInput: "#0a0b0f",
              colorInputForeground: "#ffffff",
              colorInputBackground: "#0a0b0f",
              colorInputText: "#ffffff",
              borderRadius: "12px",
            },
            elements: {
              cardBox: "shadow-2xl",
              card: "!border !border-[#1f1e2a] !bg-[#0f1219] !text-white",
              headerTitle: "!text-white !font-semibold",
              headerSubtitle: "!text-[#8f94a6]",
              socialButtonsBlockButton:
                "!border !border-[#1f1e2a] !bg-[#0a0b0f] hover:!bg-[#151822] !text-white",
              socialButtonsBlockButtonText: "!text-white !font-medium",
              dividerLine: "!bg-[#1f1e2a]",
              dividerText: "!text-[#8f94a6]",
              formFieldLabel: "!text-[#dee1ea]",
              formFieldInput:
                "!border !border-[#1f1e2a] !bg-[#0a0b0f] !text-white placeholder:!text-[#8f94a6] focus:!border-[#7064f2]",
              formButtonPrimary:
                "!bg-[#7064f2] hover:!bg-[#5f52e8] !text-white !font-medium !shadow-none",
              footer: "!bg-[#0f1219] !border-t !border-[#1f1e2a]",
              footerActionText: "!text-[#8f94a6]",
              footerActionLink: "!text-[#9182f8] hover:!text-white",
              identityPreviewText: "!text-white",
              identityPreviewEditButton: "!text-[#9182f8]",
              formFieldSuccessText: "!text-[#9182f8]",
              alertText: "!text-white",
            },
          }}
        >
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
