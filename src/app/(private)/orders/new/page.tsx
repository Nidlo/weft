"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  ArrowLeft,
  ArrowRight,
  CalendarIcon,
  Coins,
  Loader2,
  Scissors,
  Search,
  User,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useAtelierPermission } from "@/lib/hooks/use-atelier-permission";
import { useAuthStore } from "@/lib/stores/auth";
import { activeAtelierId } from "@/lib/context";
import { useBlueprintOptions } from "@/lib/hooks/use-blueprint-options";
import {
  useCreateInternalOrder,
  useSearchClients,
} from "@/lib/hooks/use-orders";
import { extractErrorMessage } from "@/lib/graphql/error-code";
import type { ClientSearchResult } from "@/types/graphql";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { GlassCard } from "@/components/ui/glass-card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import {
  CHIP,
  CHIP_OFF,
  CHIP_ON,
} from "@/app/(private)/onboarding/client/step-interests";
import { GroupLabel } from "@/app/(private)/blueprint/step-garment";

import { GarmentTypeCombobox } from "@/components/orders/garment-type-combobox";
import { FabricTypeCombobox } from "@/components/orders/fabric-type-combobox";
import { AdditionalDetailsCombobox } from "@/components/orders/additional-details-combobox";
import { ReferenceImageUpload } from "@/components/orders/reference-image-upload";
import { MeasurementSelector } from "@/components/orders/measurement-selector";
import { BudgetInput } from "@/components/orders/budget-input";
import { VoiceInput } from "@/components/orders/voice-input";
import { CountryPhoneInput } from "@/components/shared/country-phone-input";

type ClientMode = "none" | "search" | "external";

const EYEBROW = "text-copper text-p2 font-semibold tracking-[0.18em] uppercase";

const CLIENT_MODES: { value: ClientMode; label: string; icon: typeof User }[] =
  [
    { value: "none", label: "No client", icon: UserX },
    { value: "search", label: "Find existing", icon: Search },
    { value: "external", label: "External", icon: UserPlus },
  ];

export default function NewOrderPage() {
  const router = useRouter();
  const storedUser = useAuthStore((s) => s.user);
  const inAtelier = activeAtelierId(storedUser) !== null;
  const { user, isReady } = useAuthGuard({
    requireOnboarded: true,
    requireDesigner: !inAtelier,
    designerRedirectTo: "/dashboard",
  });
  const atelierOrders = useAtelierPermission(user, "create_orders");
  const { options, loading: optionsLoading } = useBlueprintOptions();
  const { createInternalOrder, loading: submitting } = useCreateInternalOrder();
  const {
    searchClients,
    results: clientResults,
    loading: searchingClients,
  } = useSearchClients();

  // Garment state
  const [garmentType, setGarmentType] = useState("");
  const [selectedFabrics, setSelectedFabrics] = useState<string[]>([]);
  const [selectedDetails, setSelectedDetails] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [referenceImagePublicIds, setReferenceImagePublicIds] = useState<
    string[]
  >([]);

  // Budget & timeline
  const [budgetMinGhs, setBudgetMinGhs] = useState("");
  const [budgetMaxGhs, setBudgetMaxGhs] = useState("");
  const [deadlineStart, setDeadlineStart] = useState<Date | undefined>(
    undefined
  );
  const [deadline, setDeadline] = useState<Date | undefined>(undefined);
  const [deadlineStartOpen, setDeadlineStartOpen] = useState(false);
  const [deadlineOpen, setDeadlineOpen] = useState(false);
  const [notes, setNotes] = useState("");

  // Client state
  const [clientMode, setClientMode] = useState<ClientMode>("none");
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [clientSearchQuery, setClientSearchQuery] = useState("");
  const [selectedClient, setSelectedClient] =
    useState<ClientSearchResult | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  // Measurement
  const [measurementId, setMeasurementId] = useState<string | undefined>(
    undefined
  );
  const [submitted, setSubmitted] = useState(false);

  // Idempotency: one UUID per form mount so the 419/CSRF retryLink and any
  // accidental double-submission re-hits the same row server-side instead
  // of creating duplicate orders. Re-minted only after a successful nav.
  const clientRequestIdRef = useRef<string>(crypto.randomUUID());

  // Debounce client search
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleClientSearch = useCallback(
    (value: string) => {
      setClientSearchQuery(value);
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
      searchTimeoutRef.current = setTimeout(() => {
        searchClients(value);
      }, 300);
    },
    [searchClients]
  );

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, []);

  const atelierRefused =
    inAtelier && isReady && !atelierOrders.loading && !atelierOrders.allowed;
  useEffect(() => {
    if (atelierRefused) router.replace("/orders");
  }, [atelierRefused, router]);

  if (!isReady || !user || atelierOrders.loading || atelierRefused) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl space-y-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-5 w-96" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  const budgetMinValid = parseFloat(budgetMinGhs) > 0;
  const budgetMaxValid = parseFloat(budgetMaxGhs) > 0;
  const budgetValid =
    budgetMinValid &&
    budgetMaxValid &&
    parseFloat(budgetMinGhs) <= parseFloat(budgetMaxGhs);
  // External mode now allows either phone or email (or both) - the rule is
  // "at least one handle so we know who this order is for". "no client"
  // and search-selected stay unchanged.
  const externalHasHandle =
    clientMode !== "external" ||
    clientName.trim() !== "" ||
    clientPhone.trim() !== "" ||
    clientEmail.trim() !== "";
  const errors = submitted
    ? {
        garment: garmentType ? undefined : "Choose a garment type.",
        budgetMin: budgetMinValid ? undefined : "Enter a minimum budget.",
        budgetMax: budgetMaxValid ? undefined : "Enter a maximum budget.",
        deadline: deadline ? undefined : "Pick a completion deadline.",
        client: externalHasHandle
          ? undefined
          : "Add a name, phone or email for the client.",
      }
    : {};
  const firstInvalidId = !garmentType
    ? "garment-type"
    : !budgetMinValid
      ? "budget-min"
      : !budgetValid
        ? "budget-max"
        : !deadline
          ? "deadline"
          : !externalHasHandle
            ? "clientName"
            : null;

  const handleSelectClient = (client: ClientSearchResult) => {
    // Walk-in rows (id == null) are this designer's own past External
    // orders. Selecting one drops into External mode with the parked
    // contact prefilled so the designer can review/edit before submit.
    if (client.id === null) {
      setClientMode("external");
      setSelectedClient(null);
      setClientName(client.fullName ?? "");
      setClientPhone(client.pendingPhone ?? "");
      setClientEmail(client.pendingEmail ?? "");
      setClientSearchOpen(false);
      setClientSearchQuery("");
      return;
    }

    setSelectedClient(client);
    setClientSearchOpen(false);
    setClientSearchQuery("");
  };

  const clearSelectedClient = () => {
    setSelectedClient(null);
    setClientSearchQuery("");
    setMeasurementId(undefined);
  };

  const handleVoiceTranscript = (text: string) => {
    setDescription((prev) => (prev ? prev + " " + text : text));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    if (firstInvalidId) {
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    const budgetMinPesewas = Math.round(parseFloat(budgetMinGhs) * 100);
    const budgetMaxPesewas = Math.round(parseFloat(budgetMaxGhs) * 100);

    try {
      const result = await createInternalOrder({
        garmentType,
        clientId: selectedClient?.id ?? undefined,
        clientName:
          clientMode === "external" && clientName.trim()
            ? clientName.trim()
            : undefined,
        clientPhone:
          clientMode === "external" && clientPhone.trim()
            ? clientPhone.trim()
            : undefined,
        clientEmail:
          clientMode === "external" && clientEmail.trim()
            ? clientEmail.trim()
            : undefined,
        budgetMin: budgetMinPesewas,
        budgetMax: budgetMaxPesewas,
        deadline: deadline!.toISOString(),
        deadlineStart: deadlineStart?.toISOString(),
        notes: notes.trim() || undefined,
        fabricTypes: selectedFabrics.length > 0 ? selectedFabrics : undefined,
        additionalDetails:
          selectedDetails.length > 0 ? selectedDetails : undefined,
        description: description.trim() || undefined,
        referenceImages:
          referenceImages.length > 0 ? referenceImages : undefined,
        referenceImagePublicIds:
          referenceImagePublicIds.length > 0
            ? referenceImagePublicIds
            : undefined,
        measurementId: measurementId ?? undefined,
        clientRequestId: clientRequestIdRef.current,
      });

      // Guard: a truthy result with no id means the server response was
      // malformed (cache hydration miss, schema drift, partial payload).
      // Surface that as an error instead of routing to /orders/undefined,
      // which is what designers reported as "nothing happens".
      if (!result?.id) {
        toast.error(
          "Order was sent but the server response was incomplete. Please check your orders list before retrying."
        );
        return;
      }

      toast.success("Order created successfully");
      // Rotate the idempotency key only after we know the order landed,
      // so a 419-retry on a slow network still hits the same row.
      clientRequestIdRef.current = crypto.randomUUID();
      router.push(`/orders/${result.id}`);
    } catch (err) {
      // S-13: show the backend's friendly validation message ("Enter the
      // client's phone in full international format...") instead of the
      // old generic "Failed to create order" copy. Network errors fall
      // back to a friendly default.
      toast.error(
        extractErrorMessage(err, "Couldn't create the order. Please try again.")
      );
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const linkedClientId = selectedClient?.id ?? null;

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <Link
            href="/orders"
            className="text-p1 text-muted-foreground hover:text-foreground focus-visible:ring-ring focus-visible:ring-offset-background inline-flex min-h-11 items-center gap-1.5 rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to orders
          </Link>
          <header className="mt-2">
            <p className={EYEBROW}>Studio</p>
            <h1 className="text-display text-h1 mt-2">New order</h1>
            <p className="text-p1 text-muted-foreground mt-2">
              Create a new order - for a walk-in client, an external customer,
              or a brief without a client yet.
            </p>
          </header>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {/* Garment Details */}
          <FormSection eyebrow="Brief" title="Garment details" icon={Scissors}>
            <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
              <Field
                htmlFor="garment-type"
                label="Garment type"
                required
                error={errors.garment}
              >
                {optionsLoading ? (
                  <Skeleton className="h-11 w-full rounded-lg" />
                ) : (
                  <GarmentTypeCombobox
                    options={options?.garmentTypes ?? []}
                    value={garmentType}
                    onChange={setGarmentType}
                  />
                )}
              </Field>

              <Field htmlFor="fabric-types" label="Fabric types">
                {optionsLoading ? (
                  <Skeleton className="h-11 w-full rounded-lg" />
                ) : (
                  <FabricTypeCombobox
                    options={options?.fabricTypes ?? []}
                    selected={selectedFabrics}
                    onChange={setSelectedFabrics}
                  />
                )}
              </Field>

              <Field htmlFor="additional-details" label="Additional details">
                {optionsLoading ? (
                  <Skeleton className="h-11 w-full rounded-lg" />
                ) : (
                  <AdditionalDetailsCombobox
                    options={options?.designFields?.additional_detail ?? []}
                    selected={selectedDetails}
                    onChange={setSelectedDetails}
                  />
                )}
              </Field>

              <div className="space-y-2">
                <Field
                  htmlFor="description"
                  label="Description"
                  hint="Include any details about materials, style, or fit."
                >
                  <Textarea
                    placeholder="Describe the garment in detail - fabric, style, beading, special requests... You can also dictate via the mic."
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="resize-none"
                  />
                </Field>
                <div className="flex justify-end">
                  <VoiceInput onTranscript={handleVoiceTranscript} />
                </div>
              </div>

              <div className="space-y-2">
                <GroupLabel id="reference-images-label">
                  Reference images
                </GroupLabel>
                <div role="group" aria-labelledby="reference-images-label">
                  <ReferenceImageUpload
                    images={referenceImages}
                    onChange={setReferenceImages}
                    publicIds={referenceImagePublicIds}
                    onPublicIdsChange={setReferenceImagePublicIds}
                  />
                </div>
              </div>
            </GlassCard>
          </FormSection>

          {/* Budget + Timeline */}
          <FormSection eyebrow="Pricing" title="Budget & timeline" icon={Coins}>
            <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
              <BudgetInput
                minGhs={budgetMinGhs}
                maxGhs={budgetMaxGhs}
                onMinChange={setBudgetMinGhs}
                onMaxChange={setBudgetMaxGhs}
                minError={errors.budgetMin}
                maxError={errors.budgetMax}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Popover
                  open={deadlineStartOpen}
                  onOpenChange={setDeadlineStartOpen}
                >
                  <Field htmlFor="deadline-start" label="Estimated start">
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "text-p1 h-11 w-full justify-start text-left",
                          !deadlineStart && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon
                          className="text-copper size-4 shrink-0"
                          aria-hidden
                        />
                        {deadlineStart
                          ? format(deadlineStart, "MMM d, yyyy")
                          : "Pick a start date"}
                      </Button>
                    </PopoverTrigger>
                  </Field>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={deadlineStart}
                      onSelect={(date) => {
                        setDeadlineStart(date);
                        setDeadlineStartOpen(false);
                      }}
                      disabled={(date) => date < today}
                    />
                  </PopoverContent>
                </Popover>

                <Popover open={deadlineOpen} onOpenChange={setDeadlineOpen}>
                  <Field
                    htmlFor="deadline"
                    label="Completion deadline"
                    required
                    error={errors.deadline}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          "text-p1 h-11 w-full justify-start text-left",
                          !deadline && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon
                          className="text-copper size-4 shrink-0"
                          aria-hidden
                        />
                        {deadline
                          ? format(deadline, "MMM d, yyyy")
                          : "Pick a deadline"}
                      </Button>
                    </PopoverTrigger>
                  </Field>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={deadline}
                      onSelect={(date) => {
                        setDeadline(date);
                        setDeadlineOpen(false);
                      }}
                      disabled={(date) =>
                        date < today ||
                        (deadlineStart ? date < deadlineStart : false)
                      }
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <Field htmlFor="notes" label="Notes">
                <Textarea
                  placeholder="Order instructions, fitting schedule, special requirements..."
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="resize-none"
                />
              </Field>
            </GlassCard>
          </FormSection>

          {/* Client */}
          <FormSection eyebrow="Recipient" title="Client" icon={User}>
            <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
              {/* Client mode pills */}
              <GroupLabel id="client-mode-label">
                Who is this order for?
              </GroupLabel>
              <div
                role="group"
                aria-labelledby="client-mode-label"
                className="-mt-3 flex flex-wrap gap-2"
              >
                {CLIENT_MODES.filter(
                  (mode) => !inAtelier || mode.value !== "search"
                ).map((mode) => {
                  const Icon = mode.icon;
                  const isActive = clientMode === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setClientMode(mode.value);
                        if (mode.value === "none") {
                          clearSelectedClient();
                          setClientName("");
                          setClientPhone("");
                          setClientEmail("");
                        } else if (mode.value === "search") {
                          setClientName("");
                          setClientPhone("");
                          setClientEmail("");
                        } else {
                          clearSelectedClient();
                        }
                      }}
                      className={cn(
                        CHIP,
                        "inline-flex items-center gap-1.5",
                        isActive ? CHIP_ON : CHIP_OFF
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden />
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              {/* Search existing client */}
              {clientMode === "search" && (
                <div className="space-y-2">
                  {selectedClient ? (
                    <GlassCard variant="ghost" className="p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="bg-secondary text-foreground ring-border flex size-10 items-center justify-center rounded-full ring-1">
                            <User className="size-4" aria-hidden />
                          </div>
                          <div className="min-w-0">
                            <p className="text-p1 font-medium">
                              {selectedClient.fullName ?? "Unknown"}
                            </p>
                            <p className="text-p2 text-muted-foreground truncate">
                              {[selectedClient.phone, selectedClient.city]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11"
                          aria-label="Clear selected client"
                          onClick={clearSelectedClient}
                        >
                          <X aria-hidden />
                        </Button>
                      </div>
                    </GlassCard>
                  ) : (
                    <Popover
                      open={clientSearchOpen}
                      onOpenChange={setClientSearchOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          role="combobox"
                          aria-expanded={clientSearchOpen}
                          className="text-p1 text-muted-foreground h-11 w-full justify-start"
                        >
                          <Search className="text-copper size-4" aria-hidden />
                          Search your existing clients...
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-(--radix-popover-trigger-width) p-0"
                        align="start"
                      >
                        <Command shouldFilter={false}>
                          <CommandInput
                            placeholder="Name, phone, or email..."
                            value={clientSearchQuery}
                            onValueChange={handleClientSearch}
                          />
                          <CommandList>
                            {searchingClients && (
                              <div className="flex items-center justify-center py-4">
                                <Loader2
                                  className="text-muted-foreground size-4 animate-spin"
                                  aria-label="Searching"
                                />
                              </div>
                            )}
                            {!searchingClients &&
                              clientSearchQuery.length >= 2 &&
                              clientResults.length === 0 && (
                                <CommandEmpty>
                                  <span className="text-p1 block font-medium">
                                    No match among your clients
                                  </span>
                                  <span className="text-p2 text-muted-foreground mt-1 block">
                                    This only searches clients you&apos;ve
                                    worked with before. For a new client, use
                                    the External tab above.
                                  </span>
                                </CommandEmpty>
                              )}
                            {clientResults.length > 0 && (
                              <CommandGroup>
                                {clientResults.map((client, index) => {
                                  const isWalkIn = client.kind === "walkin";
                                  // Walk-ins have no users.id, so fall back
                                  // to a synthetic key derived from the
                                  // parked handles + index.
                                  const rowKey =
                                    client.id ??
                                    `walkin:${client.pendingPhone ?? ""}:${client.pendingEmail ?? ""}:${index}`;
                                  return (
                                    <CommandItem
                                      key={rowKey}
                                      value={rowKey}
                                      onSelect={() =>
                                        handleSelectClient(client)
                                      }
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className="bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-full">
                                          <User
                                            className="size-3.5"
                                            aria-hidden
                                          />
                                        </div>
                                        <div className="min-w-0">
                                          <p className="text-p1 font-medium">
                                            {client.fullName ?? "Unknown"}
                                            {isWalkIn && (
                                              <Badge
                                                variant="neutral"
                                                className="ml-2"
                                              >
                                                Walk-in
                                              </Badge>
                                            )}
                                          </p>
                                          <p className="text-p2 text-muted-foreground truncate">
                                            {[
                                              client.phone,
                                              client.email,
                                              client.city,
                                            ]
                                              .filter(Boolean)
                                              .join(" · ")}
                                          </p>
                                        </div>
                                      </div>
                                    </CommandItem>
                                  );
                                })}
                              </CommandGroup>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  )}
                </div>
              )}

              {/* External client manual entry */}
              {clientMode === "external" && (
                <div className="space-y-3">
                  <p className="text-p2 text-muted-foreground">
                    Add at least one of name, phone, or email so we know who
                    this order is for. Either phone or email is enough on its
                    own.
                  </p>
                  <Field
                    htmlFor="clientName"
                    label="Client name"
                    error={errors.client}
                  >
                    <Input
                      placeholder="e.g. Kwame Mensah"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="h-11"
                    />
                  </Field>
                  <Field
                    htmlFor="clientPhone"
                    label="Client phone"
                    hint="Pick the country, then the local number. They receive SMS updates and auto-claim this order when they sign up with the same number."
                  >
                    <CountryPhoneInput
                      id="clientPhone"
                      value={clientPhone}
                      onChange={setClientPhone}
                    />
                  </Field>
                  <Field
                    htmlFor="clientEmail"
                    label="Client email"
                    hint="Used when the client signed up with email instead of a phone. They auto-claim this order when they sign up with the same email."
                  >
                    <Input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="e.g. ama@example.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="h-11"
                    />
                  </Field>
                </div>
              )}

              {clientMode === "none" && (
                <p className="text-p1 text-muted-foreground">
                  You can add client details later from the order page.
                </p>
              )}

              {/* Three measurement paths share one component:
                    (1) linked in-system client → their saved measurements
                    (2) walk-in with phone → inline-take parks against phone
                        (claimed at signup via linkOrphansByPhone)
                    (3) no client at all → designer's own body vault
                        (samples / prototypes / drafts). Same selector,
                    different list - the backend's MeasurementAccessGuard
                    validates the chosen ID against the order context. */}
              {inAtelier ? (
                <p className="text-p1 text-muted-foreground">
                  This order goes to {atelierOrders.atelier?.name}. Add
                  measurements from the order once it&apos;s created.
                </p>
              ) : (
                <MeasurementSelector
                  clientId={linkedClientId ?? null}
                  pendingClientPhone={
                    !linkedClientId && clientMode === "external"
                      ? clientPhone.trim() || null
                      : null
                  }
                  value={measurementId}
                  onChange={setMeasurementId}
                />
              )}
            </GlassCard>
          </FormSection>

          {/* Submit */}
          <Button
            type="submit"
            size="lg"
            className="w-full gap-1.5"
            loading={submitting}
            loadingLabel="Creating order..."
          >
            Create order
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </form>
      </div>
    </AppShell>
  );
}

interface FormSectionProps {
  eyebrow: string;
  title: string;
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}

function FormSection({
  eyebrow,
  title,
  icon: Icon,
  children,
}: FormSectionProps) {
  return (
    <section>
      <header className="mb-4">
        <p className={EYEBROW}>{eyebrow}</p>
        <h2 className="text-display text-h3 mt-1.5 flex items-center gap-2">
          {Icon && <Icon className="text-foreground/80 size-5" aria-hidden />}
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}
