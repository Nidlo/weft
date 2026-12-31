"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { getResponseTimeColor, getResponseTimeLeft } from "@/lib/utils/order";

/**
 * Pending-order response-window countdown ("Designer has 23h left").
 * The order is declined automatically once `respondBy` passes without an
 * answer. Re-renders every minute so the chip stays accurate without
 * surrounding refetches.
 */
export function ResponseCountdown({ respondBy }: { respondBy: string }) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const text = getResponseTimeLeft(respondBy, now);
  const color = getResponseTimeColor(respondBy, now);

  return (
    <span
      className={`inline-flex items-center gap-1 ${color}`}
      role="status"
      aria-live="polite"
    >
      <Clock className="size-3.5" />
      <span>{text}</span>
    </span>
  );
}
