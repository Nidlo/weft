import type { Metadata } from "next";

import { EmailAuthForm } from "./email-form";

const SIGN_IN_DESCRIPTION =
  "Sign in or create your Nidlo account with your email. One-time passcode, no password to remember.";

export const metadata: Metadata = {
  title: "Sign in with email",
  description: SIGN_IN_DESCRIPTION,
  alternates: {
    canonical: "/auth/email",
  },
  openGraph: {
    type: "website",
    title: "Sign in to Nidlo with email",
    description: SIGN_IN_DESCRIPTION,
    url: "/auth/email",
    siteName: "Nidlo",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sign in to Nidlo with email",
    description: SIGN_IN_DESCRIPTION,
  },
};

export default function EmailAuthPage() {
  return <EmailAuthForm />;
}
