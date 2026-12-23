"use client";

import { Suspense, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@apollo/client/react";
import { ArrowRight, Phone } from "lucide-react";
import { toast } from "sonner";

import { REQUEST_OTP } from "@/lib/graphql/mutations/auth";
import { GET_COUNTRIES } from "@/lib/graphql/queries/designer";
import { AUTH_OPTIONS } from "@/lib/graphql/queries/auth";
import { serverErrorMessage } from "@/lib/graphql/error-code";
import type {
  AuthOptionsData,
  RequestOtpData,
  CountriesData,
  GqlCountry,
} from "@/types/graphql";
import { useGuestGuard } from "@/lib/hooks/use-guest-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GlassCard } from "@/components/ui/glass-card";
import { Skeleton } from "@/components/ui/skeleton";

const FALLBACK_COUNTRIES: GqlCountry[] = [
  {
    id: "gh",
    name: "Ghana",
    iso2: "GH",
    phoneCode: "233",
    emoji: null,
    currency: "GHS",
    currencySymbol: null,
    isActive: true,
    phoneDigits: 10,
    phoneStartsWithZero: true,
    phonePlaceholder: "024 123 4567",
  },
];

// Captured here so the `?next=` target survives the redirect into
// /auth/verify, which consumes it after sign-in.
const NEXT_STORAGE_KEY = "nidlo:auth:next";

/** Legacy phone sign-in for accounts created with a phone number. */
export function PhoneAuthForm() {
  return (
    <Suspense fallback={null}>
      <PhoneAuthContent />
    </Suspense>
  );
}

function PhoneAuthContent() {
  const { isGuest, isLoading } = useGuestGuard();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState("");
  const [selectedCode, setSelectedCode] = useState("+233");
  const [requestOtp, { loading }] = useMutation(REQUEST_OTP);
  const { data: options } = useQuery<AuthOptionsData>(AUTH_OPTIONS, {
    fetchPolicy: "cache-first",
  });
  const phoneSignInEnded = options?.authOptions.legacyPhoneLogin === false;

  useEffect(() => {
    if (phoneSignInEnded) {
      router.replace("/auth");
    }
  }, [phoneSignInEnded, router]);

  useEffect(() => {
    const next = searchParams?.get("next");
    if (next && typeof window !== "undefined") {
      sessionStorage.setItem(NEXT_STORAGE_KEY, next);
    }
  }, [searchParams]);

  const { data: countriesData } = useQuery<CountriesData>(GET_COUNTRIES, {
    variables: { activeOnly: true },
    fetchPolicy: "cache-first",
  });

  const countries = useMemo(() => {
    const fetched = countriesData?.countries ?? [];
    return fetched.length > 0 ? fetched : FALLBACK_COUNTRIES;
  }, [countriesData]);

  const selectedCountry = useMemo(
    () =>
      countries.find((c) => `+${c.phoneCode}` === selectedCode) ?? countries[0],
    [countries, selectedCode]
  );

  const maxDigits = selectedCountry?.phoneDigits ?? 10;
  const startsWithZero = selectedCountry?.phoneStartsWithZero ?? true;
  const minDigits = startsWithZero ? maxDigits - 1 : maxDigits;

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, "");
    return digits.slice(0, maxDigits);
  };

  const isValidPhone = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (startsWithZero) {
      return (
        (digits.length === maxDigits && digits.startsWith("0")) ||
        (digits.length === minDigits && !digits.startsWith("0"))
      );
    }
    return digits.length === maxDigits;
  };

  const toInternational = (value: string) => {
    const digits = value.replace(/\D/g, "");
    const withoutLeadingZero = digits.startsWith("0")
      ? digits.slice(1)
      : digits;
    return `${selectedCode}${withoutLeadingZero}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!isValidPhone(phone)) {
      const digitHint =
        startsWithZero && minDigits !== maxDigits
          ? `${minDigits} or ${maxDigits}`
          : `${maxDigits}`;
      toast.error(
        `Please enter a valid ${digitHint}-digit ${selectedCountry?.name ?? ""} phone number`
      );
      return;
    }

    const internationalPhone = toInternational(phone);

    try {
      const { data } = await requestOtp({
        variables: { phone: internationalPhone },
      });
      const result = data as RequestOtpData | undefined;

      if (result?.requestOtp.success) {
        toast.success("Verification code sent!");
        // Phone is the primary login credential. Keep it out of URLs,
        // browser history, Referer headers, and access logs. sessionStorage
        // is per-tab and clears on close; the verify page reads it once.
        sessionStorage.setItem("nidlo:auth:pendingPhone", internationalPhone);
        // Mark channel + clear any stale email marker from a previous
        // session that hopped over to the email path. Keeps the verify
        // page from dispatching the wrong mutation.
        sessionStorage.setItem("nidlo:auth:pendingChannel", "phone");
        sessionStorage.removeItem("nidlo:auth:pendingEmail");
        router.push("/auth/verify");
      } else {
        toast.error(result?.requestOtp.message || "Failed to send code");
      }
    } catch (error) {
      toast.error(
        serverErrorMessage(error, "We couldn't send the code. Try again.")
      );
    }
  };

  if (isLoading || !isGuest || phoneSignInEnded) {
    return (
      <GlassCard variant="solid" className="p-8">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-2 h-4 w-64" />
        <Skeleton className="mt-8 h-12 w-full" />
        <Skeleton className="mt-3 h-12 w-full" />
        <Skeleton className="mt-6 h-px w-full" />
        <Skeleton className="mt-6 h-12 w-full" />
        <Skeleton className="mt-3 h-12 w-full" />
      </GlassCard>
    );
  }

  const placeholder =
    selectedCountry?.phonePlaceholder ??
    (startsWithZero ? "024 123 4567" : "90 12 34 56");

  return (
    <GlassCard variant="solid" className="p-8">
      <header className="mb-7">
        <h1 className="text-display text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          Sign in with your phone
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm">
          For accounts created with a phone number. We&apos;ll text you a
          6-digit code, then ask you to add an email for next time.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label
          htmlFor="phone-input"
          className="text-muted-foreground block text-[11px] font-semibold tracking-[0.16em] uppercase"
        >
          Phone number
        </label>
        <div className="flex gap-2">
          <Select value={selectedCode} onValueChange={setSelectedCode}>
            <SelectTrigger className="border-border bg-background/60 h-12! w-32 shrink-0 rounded-xl text-sm font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c.iso2} value={`+${c.phoneCode}`}>
                  {c.emoji ?? ""} +{c.phoneCode}{" "}
                  <span className="text-muted-foreground">{c.iso2}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <Phone
              className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              id="phone-input"
              type="tel"
              placeholder={placeholder}
              value={phone}
              onChange={(e) => setPhone(formatPhone(e.target.value))}
              maxLength={maxDigits}
              autoFocus
              autoComplete="tel"
              inputMode="numeric"
              className="bg-background/60 h-12 rounded-xl pl-9 text-base font-medium tabular-nums"
            />
          </div>
        </div>
        <Button
          type="submit"
          variant="luxe"
          size="lg"
          className="w-full"
          disabled={!isValidPhone(phone)}
          loading={loading}
          loadingLabel="Sending..."
        >
          Send verification code
          <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </form>

      <p className="text-muted-foreground mt-6 text-center text-xs">
        New to Nidlo, or no SMS?{" "}
        <Link
          href="/auth"
          className="text-foreground/80 font-medium underline-offset-4 hover:underline"
        >
          Use Google, Apple or email
        </Link>
      </p>

      <p className="text-muted-foreground mt-7 text-center text-xs">
        By continuing you agree to our{" "}
        <a
          href="/terms"
          className="text-foreground/80 font-medium underline-offset-4 hover:underline"
        >
          Terms
        </a>{" "}
        and{" "}
        <a
          href="/privacy"
          className="text-foreground/80 font-medium underline-offset-4 hover:underline"
        >
          Privacy
        </a>
        .
      </p>
    </GlassCard>
  );
}
