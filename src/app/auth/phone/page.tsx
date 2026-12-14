import type { Metadata } from "next";

import { PhoneAuthForm } from "./phone-form";

const SIGN_IN_DESCRIPTION =
  "Sign in to a Nidlo account created with a phone number.";

export const metadata: Metadata = {
  title: "Sign in",
  description: SIGN_IN_DESCRIPTION,
  alternates: {
    canonical: "/auth",
  },
  robots: { index: false, follow: true },
  openGraph: {
    type: "website",
    title: "Sign in to Nidlo",
    description: SIGN_IN_DESCRIPTION,
    url: "/auth/phone",
    siteName: "Nidlo",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sign in to Nidlo",
    description: SIGN_IN_DESCRIPTION,
  },
};

export default function PhoneAuthPage() {
  return <PhoneAuthForm />;
}
