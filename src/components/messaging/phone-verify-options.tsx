"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { CircleCheck, Loader2, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VerifiedContactField } from "@/components/shared/verified-contact-field";
import {
  START_TELEGRAM_LINK,
  START_WHATSAPP_VERIFICATION,
} from "@/lib/graphql/mutations/messaging";
import { PHONE_STATUS_QUERY } from "@/lib/graphql/queries/messaging";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import { useAuthStore } from "@/lib/stores/auth";

type ChatApp = "TELEGRAM" | "WHATSAPP";

interface PhoneStatus {
  me: { id: string; phone: string | null; phoneVerifiedAt: string | null };
  contactChannels: Array<{
    id: string;
    app: string;
    displayHandle: string;
    verifiedAt: string | null;
  }>;
}

const POLL_MS = 3000;
const WAIT_MS = 10 * 60 * 1000;
const ALLOWED_PREFIX: Record<ChatApp, string> = {
  TELEGRAM: "https://t.me/",
  WHATSAPP: "https://wa.me/",
};
const APP_LABEL: Record<ChatApp, string> = {
  TELEGRAM: "Telegram",
  WHATSAPP: "WhatsApp",
};

/**
 * Verifies the user's phone through a free Telegram contact share or a
 * WhatsApp message, with a paid code as the fallback. The server confirms
 * asynchronously, so the screen polls the phone status while it waits.
 */
export function PhoneVerifyOptions() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const [waitingFor, setWaitingFor] = useState<ChatApp | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const announced = useRef(false);

  const { data } = useQuery<PhoneStatus>(PHONE_STATUS_QUERY, {
    fetchPolicy: "cache-and-network",
  });
  const [startTelegram, { loading: telegramLoading }] =
    useMutation(START_TELEGRAM_LINK);
  const [startWhatsapp, { loading: whatsappLoading }] = useMutation(
    START_WHATSAPP_VERIFICATION
  );

  const channels = data?.contactChannels ?? [];
  const connected = (app: ChatApp) =>
    channels.find((c) => c.app === app && c.verifiedAt);
  const phone = data?.me.phoneVerifiedAt ? data.me.phone : null;
  const confirmed = waitingFor !== null && !!phone && !!connected(waitingFor);
  const isWaiting = waitingFor !== null && !confirmed;

  useEffect(() => {
    if (!confirmed || announced.current) return;
    announced.current = true;
    if (user && phone) setUser({ ...user, phone });
    toast.success("Phone number verified.");
  }, [confirmed, phone, user, setUser]);

  const handleTimeout = useCallback(() => {
    setWaitingFor(null);
    setTimedOut(true);
  }, []);

  const start = async (app: ChatApp) => {
    setTimedOut(false);
    announced.current = false;
    try {
      const { data: result } =
        app === "TELEGRAM" ? await startTelegram() : await startWhatsapp();
      const link = (
        result as Record<string, { url?: string } | undefined> | undefined
      )?.[
        app === "TELEGRAM" ? "startTelegramLink" : "startWhatsappVerification"
      ];
      const url = link?.url ?? "";
      if (!url.startsWith(ALLOWED_PREFIX[app])) {
        toast.error(`We couldn't open ${APP_LABEL[app]}. Try again.`);
        return;
      }
      const opened = window.open(url, "_blank");
      if (opened) {
        opened.opener = null;
      } else {
        window.location.assign(url);
      }
      setWaitingFor(app);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  return (
    <div className="space-y-5">
      <ul className="text-p1 space-y-2">
        <StatusRow
          label="Phone"
          value={phone}
          done="Verified"
          empty="Not verified yet"
        />
        {(["TELEGRAM", "WHATSAPP"] as const).map((app) => (
          <StatusRow
            key={app}
            label={APP_LABEL[app]}
            value={connected(app)?.displayHandle ?? null}
            done="Connected"
            empty="Not connected"
          />
        ))}
      </ul>

      {isWaiting ? (
        <WaitingForConfirmation
          onCancel={() => setWaitingFor(null)}
          onTimeout={handleTimeout}
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => start("TELEGRAM")}
            disabled={telegramLoading}
          >
            <Send className="h-4 w-4" aria-hidden />
            Connect Telegram
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => start("WHATSAPP")}
            disabled={whatsappLoading}
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Verify on WhatsApp
          </Button>
        </div>
      )}

      {timedOut && (
        <p className="text-status-error text-p1" role="alert">
          Didn&apos;t work? Try again.
        </p>
      )}

      {showCode ? (
        <VerifiedContactField
          channel="PHONE"
          current={phone}
          label="Phone number"
          hint="We'll send a code by WhatsApp, Telegram or SMS."
          onVerified={(contact) =>
            user && setUser({ ...user, phone: contact.phone ?? user.phone })
          }
        />
      ) : (
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring text-p1 rounded-sm underline outline-none focus-visible:ring-2"
          onClick={() => setShowCode(true)}
        >
          Get a code instead
        </button>
      )}
    </div>
  );
}

/**
 * Polls the phone status while mounted, so leaving the page or getting
 * confirmed (which unmounts it) stops the polling.
 */
function WaitingForConfirmation({
  onCancel,
  onTimeout,
}: {
  onCancel: () => void;
  onTimeout: () => void;
}) {
  useQuery<PhoneStatus>(PHONE_STATUS_QUERY, {
    fetchPolicy: "network-only",
    pollInterval: POLL_MS,
  });

  useEffect(() => {
    const timer = setTimeout(onTimeout, WAIT_MS);
    return () => clearTimeout(timer);
  }, [onTimeout]);

  return (
    <div
      role="status"
      className="bg-secondary text-p1 flex items-center gap-3 rounded-lg px-4 py-3"
    >
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span className="flex-1">Waiting for confirmation...</span>
      <button
        type="button"
        className="text-muted-foreground hover:text-foreground focus-visible:ring-ring text-p2 rounded-sm underline outline-none focus-visible:ring-2"
        onClick={onCancel}
      >
        Cancel
      </button>
    </div>
  );
}

function StatusRow({
  label,
  value,
  done,
  empty,
}: {
  label: string;
  value: string | null;
  done: string;
  empty: string;
}) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="font-medium">{label}</span>
      {value ? (
        <span className="text-muted-foreground flex min-w-0 items-center gap-2">
          <span className="truncate">{value}</span>
          <Badge variant="success">
            <CircleCheck aria-hidden />
            {done}
          </Badge>
        </span>
      ) : (
        <Badge variant="neutral">{empty}</Badge>
      )}
    </li>
  );
}
