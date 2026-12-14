import type { Metadata } from "next";

import { SignInOptions } from "./sign-in-options";

const SIGN_IN_DESCRIPTION =
  "Sign in or create your Nidlo account with Google, Apple or a code sent to your email. No password to remember.";

export const metadata: Metadata = {
  title: "Sign in",
  description: SIGN_IN_DESCRIPTION,
  alternates: {
    canonical: "/auth",
  },
  openGraph: {
    type: "website",
    title: "Sign in to Nidlo",
    description: SIGN_IN_DESCRIPTION,
    url: "/auth",
    siteName: "Nidlo",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sign in to Nidlo",
    description: SIGN_IN_DESCRIPTION,
  },
};

export default function AuthPage() {
  return <SignInOptions />;
}
