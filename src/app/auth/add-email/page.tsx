import type { Metadata } from "next";

import { AddEmailForm } from "./add-email-form";

export const metadata: Metadata = {
  title: "Add your email",
  robots: { index: false, follow: false },
};

export default function AddEmailPage() {
  return <AddEmailForm />;
}
