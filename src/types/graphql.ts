export interface GqlDesignerProfileSummary {
  slug: string | null;
  profileViewsCount: number;
  profileViewsThisWeek: number;
  ratingAvg: number;
  totalReviews: number;
  profileCompleteness: number;
  /**
   * Per-item bool map for the dashboard completeness checklist. Keys
   * mirror the backend's COMPLETENESS_WEIGHTS map. Nullable because
   * the server returns `null` for non-designer users; the FE treats
   * absence as "nothing to show."
   */
  profileCompletenessChecklist: Record<string, boolean> | null;
}

export interface GqlUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  otherNames: string | null;
  fullName: string | null;
  heightCm: number | null;
  phone: string | null;
  email: string | null;
  /** Set once the email is verified. Only selected by the Me query. */
  emailVerifiedAt?: string | null;
  avatarUrl: string | null;
  city: string | null;
  region: string | null;
  countryCode: string | null;
  locationLat: number | null;
  locationLng: number | null;
  addressLine: string | null;
  postalCode: string | null;
  formattedAddress: string | null;
  isVerified: boolean;
  isDesigner: boolean;
  isOnboarded: boolean;
  hasVerifiedWalletAccount: boolean;
  termsAcceptedVersion: string | null;
  tourProgress: Record<string, "completed" | "skipped"> | null;
  /** Selected by the Me query only; true during an admin impersonation. */
  isImpersonated?: boolean;
  impersonatorEmail?: string | null;
  /** Selected by the Me query only; true when the user has a client profile. */
  isClient?: boolean;
  /** Selected by the Me query only: client, designer or organization:<id>. */
  activeContext?: string | null;
  /** Selected by the Me query only; keys of the features switched on for the viewer. */
  features?: string[];
}

export interface GqlLegalVersions {
  termsVersion: string;
  privacyVersion: string;
}

export interface LegalVersionsData {
  legalVersions: GqlLegalVersions;
}

export interface RequestOtpData {
  requestOtp: {
    success: boolean;
    message: string;
  };
}

export interface RequestEmailOtpData {
  requestEmailOtp: {
    success: boolean;
    message: string;
  };
}

/**
 * Surface set when verifyOtp matches a soft-deleted account still inside its
 * 30-day recovery window. Backend does NOT sign the caller in; the caller
 * must choose between `restoreAccount` and `declineRestore`.
 */
export interface GqlPendingRestore {
  /** ISO 8601 timestamp when the account was soft-deleted (window start). */
  deletedAt: string;
  /** ISO 8601 timestamp after which the account is permanently purged. */
  expiresAt: string;
  /** Whole days remaining in the window (floored; 0 once we're inside the final 24h). */
  daysRemaining: number;
}

export interface VerifyOtpData {
  verifyOtp: {
    isNew: boolean;
    /** Orphan orders (parked against this phone by a designer) that were claimed at signup. */
    claimedOrdersCount: number;
    /** Orphan measurements (parked against this phone by a designer) that were claimed at signup. */
    claimedMeasurementsCount: number;
    user: GqlUser;
    /** Populated only when the phone matches a soft-deleted account inside its recovery window. The caller has NOT been signed in. */
    pendingRestore: GqlPendingRestore | null;
    /** True after a legacy phone sign-in by an account with no verified email: ask for one before anything else. */
    requiresEmail?: boolean;
  };
}

export interface VerifyEmailOtpData {
  verifyEmailOtp: {
    isNew: boolean;
    claimedOrdersCount: number;
    claimedMeasurementsCount: number;
    user: GqlUser;
    pendingRestore: GqlPendingRestore | null;
  };
}

export interface RestoreAccountData {
  restoreAccount: {
    isNew: boolean;
    claimedOrdersCount: number;
    claimedMeasurementsCount: number;
    user: GqlUser;
  };
}

export interface DeclineRestoreData {
  declineRestore: boolean;
}

export interface GqlVacation {
  backOn: string | null;
  waitingOrders: number;
}

export interface MyVacationData {
  myVacation: GqlVacation;
}

export interface SetVacationData {
  setVacation: GqlVacation;
}

export interface RequestDataExportData {
  requestDataExport: boolean;
}

export interface DeleteMyAccountData {
  deleteMyAccount: {
    success: boolean;
    immediate: boolean;
    /** Null when `immediate` is true. */
    deletedAt: string | null;
    /** Null when `immediate` is true. After this instant the account is permanently purged. */
    recoverableUntil: string | null;
  };
}

export interface AuthOptionsData {
  authOptions: {
    /** Phone sign-in is still offered to existing phone-only accounts. */
    legacyPhoneLogin: boolean;
  };
}

export interface SocialLoginData {
  socialLogin: {
    isNew: boolean;
    claimedOrdersCount: number;
    claimedMeasurementsCount: number;
    user: GqlUser;
  };
}

export interface BecomeDesignerData {
  becomeDesigner: {
    id: string;
    isDesigner: boolean;
    designerProfile: { id: string } | null;
  };
}

export interface CompleteOnboardingData {
  completeOnboarding: {
    id: string;
    isOnboarded: boolean;
    onboardedAt: string | null;
  };
}

export interface MeData {
  me: GqlUser & { designerProfile?: GqlDesignerProfileSummary | null };
}

export interface LogoutData {
  logout: boolean;
}

// --- Sprint 2: Designer Profiles & Discovery ---

export interface GqlDesignerProfile {
  id: string;
  displayName: string | null;
  slug: string | null;
  bio: string | null;
  specializations: string[] | null;
  pricingMin: number | null;
  pricingMax: number | null;
  portfolioImages: PortfolioImage[] | null;
  equipment: string[] | null;
  ratingAvg: number;
  totalReviews: number;
  ordersCompleted: number;
  activeOrders: number;
  onTimeRate: number;
  responseTimeAvg: number | null;
  isAcceptingOrders: boolean;
  /** The day orders open again while on vacation, else null. */
  backOn?: string | null;
  workshopName: string | null;
  workshopAddress: string | null;
  workshopLat: number | null;
  workshopLng: number | null;
  profileCompleteness: number;
  profileViewsCount: number;
  profileViewsThisWeek: number;
  createdAt: string;
  updatedAt: string;
  // Effective public-visibility map (designer's choices over the
  // privacy-first defaults). Present on the public + edit queries.
  publicVisibility?: DesignerPublicVisibility | null;
  // Off-platform handles. The backend scrubs entries where public is
  // false for non-owner queries, so the FE just trusts what it gets.
  // Owner queries return the full map. Shape: `{platform: {value, public}}`.
  socialLinks?: Record<string, { value: string; public: boolean }> | null;
}

export interface DesignerPublicVisibility {
  bio: boolean;
  pricing: boolean;
  portfolio: boolean;
  experience: boolean;
  stats: boolean;
  city: boolean;
  workshop: boolean;
}

export interface PortfolioImage {
  url: string;
  thumbnail_url: string;
  public_id: string;
  tags: string[];
  caption: string | null;
  order: number;
}

export interface DesignerCard {
  id: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  displayName: string | null;
  slug: string | null;
  avatarUrl: string | null;
  city: string | null;
  specializations: string[] | null;
  pricingMin: number | null;
  pricingMax: number | null;
  ratingAvg: number;
  totalReviews: number;
  ordersCompleted: number;
  isAcceptingOrders: boolean;
  backOn?: string | null;
  profileCompleteness: number;
  distance: number | null;
}

export interface PaginatorInfo {
  count: number;
  hasMorePages: boolean;
  endCursor: string | null;
}

export interface DesignerConnection {
  data: DesignerCard[];
  paginatorInfo: PaginatorInfo;
}

export interface Specialization {
  id: string;
  name: string;
  slug: string;
  isQuickFilter: boolean;
}

export interface City {
  id: string;
  name: string;
  countryCode: string;
}

export interface FashionInterest {
  id: string;
  name: string;
  slug: string;
  category: string | null;
  isDefault: boolean;
}

export interface AtelierRoleInput {
  name: string;
  permissions: string[];
}

export interface GqlCountry {
  id: string;
  name: string;
  iso2: string;
  phoneCode: string;
  emoji: string | null;
  currency: string | null;
  currencySymbol: string | null;
  isActive: boolean;
  phoneDigits: number | null;
  phoneStartsWithZero: boolean;
  phonePlaceholder: string | null;
}

export interface FashionInterestsData {
  fashionInterests: FashionInterest[];
}

export interface CountriesData {
  countries: GqlCountry[];
}

export interface CompleteClientOnboardingData {
  completeClientOnboarding: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    fullName: string | null;
    email: string | null;
    city: string | null;
    isOnboarded: boolean;
    onboardedAt: string | null;
  };
}

export interface SearchDesignersInput {
  query?: string;
  city?: string;
  specializations?: string[];
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  acceptingOnly?: boolean;
  sortBy?: string;
  lat?: number;
  lng?: number;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  otherNames?: string;
  displayName?: string;
  bio?: string;
  specializations?: string[];
  pricingMin?: number;
  pricingMax?: number;
  city?: string;
  addressLine?: string;
  region?: string;
  postalCode?: string;
  formattedAddress?: string;
  countryCode?: string;
  locationLat?: number;
  locationLng?: number;
  isAcceptingOrders?: boolean;
  equipment?: string[];
  yearsOfExperience?: number;
}

// --- GraphQL Response Types ---

export interface GqlUserWithProfile extends GqlUser {
  countryCode: string | null;
  locationLat: number | null;
  locationLng: number | null;
  designerProfile: GqlDesignerProfile | null;
}

export interface DesignersData {
  designers: DesignerConnection;
}

export interface DesignerData {
  designer: GqlUserWithProfile | null;
}

export interface MyDesignerProfileData {
  me: {
    id: string;
    designerProfile: GqlDesignerProfile | null;
  };
}

export interface SpecializationsData {
  specializations: Specialization[];
}

export interface CitiesData {
  cities: City[];
}

export interface UpdateProfileData {
  updateProfile: GqlDesignerProfile;
}

export interface UpdateAvatarData {
  updateAvatar: GqlUser;
}

export interface AddPortfolioImageData {
  addPortfolioImage: GqlDesignerProfile;
}

export interface RemovePortfolioImageData {
  removePortfolioImage: GqlDesignerProfile;
}

export interface ReorderPortfolioImagesData {
  reorderPortfolioImages: GqlDesignerProfile;
}

// --- Dynamic Lookup Mutations ---

export interface CreateSpecializationData {
  createSpecialization: Specialization;
}

export interface CreateCityData {
  createCity: City;
}

// --- Sprint 3: Blueprint & Measurement ---

export interface BlueprintOption {
  value: string;
  label: string;
}

export interface BlueprintOptions {
  garmentTypes: BlueprintOption[];
  occasions: BlueprintOption[];
  designFields: Record<string, BlueprintOption[]>;
  garmentFields: Record<string, string[]>;
  fabricTypes: BlueprintOption[];
  measurementFields: Record<string, string[]>;
}

export interface BlueprintOptionsData {
  blueprintOptions: BlueprintOptions;
}

export interface MeasurementData {
  upper_body?: Record<string, number | null>;
  lower_body?: Record<string, number | null>;
  vertical?: Record<string, number | null>;
  // Sprint 36 booth-coverage. Style choices, not AI-measured fields;
  // populated only via the manual form (blouse_length, kaba_length,
  // skirt_length, slit_length, dress_length, cape).
  garments?: Record<string, number | null>;
}

/**
 * Canonical mm-integer payload returned by `Measurement.dataMm` /
 * `aiBaselineMm` / `manualOverridesMm`. Same shape as `MeasurementData`
 * but the leaf values are integer millimetres (S1B). The display path
 * still reads `data` + `unit` until S2 switches it; new components can
 * read `dataMm` directly via the helper's `mm` source unit.
 */
export type MeasurementMmData = {
  upper_body?: Record<string, number | null>;
  lower_body?: Record<string, number | null>;
  vertical?: Record<string, number | null>;
  garments?: Record<string, number | null>;
};

export interface GqlMeasurement {
  id: string;
  label: string;
  /**
   * Canonical mm-integer payload. The only persisted measurement values
   * post-S1c; display layers convert through `formatMeasurement(mm, "mm",
   * displayUnit)`.
   */
  dataMm: MeasurementMmData;
  aiBaselineMm: MeasurementMmData | null;
  manualOverridesMm: MeasurementMmData;
  /**
   * User-corrected MediaPipe landmark positions captured from the
   * editable LandmarkOverlay (S2.5b). Null on manual rows or AI rows
   * where the user didn't touch the overlay.
   */
  landmarksNormalized: Landmarks | null;
  /**
   * Read-time URL for the AI-extracted source photo: a signed Laravel
   * route, the stable CDN URL, or a short-lived signed URL depending on
   * where the server stored it. Null on manual rows or failed uploads.
   */
  photoUrl: string | null;
  confirmedAt: string | null;
  source: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MyMeasurementsData {
  myMeasurements: GqlMeasurement[];
}

export interface CreateMeasurementData {
  createMeasurement: GqlMeasurement;
}

export interface UpdateMeasurementData {
  updateMeasurement: GqlMeasurement;
}

export interface DeleteMeasurementData {
  deleteMeasurement: boolean;
}

export interface SetDefaultMeasurementData {
  setDefaultMeasurement: GqlMeasurement;
}

export interface ResetMeasurementFieldData {
  resetMeasurementField: GqlMeasurement;
}

export type RescanTier = "auto" | "prompt" | "reject";

export interface GqlMeasurementSnapshot {
  id: string;
  dataMm: MeasurementMmData;
  sourceKind: string;
  notes: string | null;
  recordedAt: string;
}

export interface MeasurementHistoryData {
  measurementHistory: GqlMeasurementSnapshot[];
}

export interface MeasurementFieldRef {
  section: string;
  field: string;
}

export interface MeasurementFieldDelta {
  section: string;
  field: string;
  baselineMm: number | null;
  proposedMm: number | null;
  deltaMm: number | null;
  tier: RescanTier;
}

export interface ApplyRescanInput {
  data: MeasurementData;
  unit?: string;
  confirmedFields?: MeasurementFieldRef[];
}

export interface ApplyRescanResult {
  measurement: GqlMeasurement;
  deltas: MeasurementFieldDelta[];
  applied: MeasurementFieldRef[];
  rejected: MeasurementFieldRef[];
}

export interface ApplyRescanData {
  applyMeasurementRescan: ApplyRescanResult;
}

/**
 * Per-landmark normalized 0-1 coordinates returned from the AI service
 * (S2.5). Names match the MediaPipe pose taxonomy (e.g. "left_shoulder",
 * "right_hip"). `null` when the upstream service is the legacy Flask path
 * (Live-Measurements-Api) that doesn't emit pose data.
 */
export interface PoseLandmark {
  x: number;
  y: number;
  visibility: number;
}

export type Landmarks = Record<string, PoseLandmark>;

export interface ExtractAiMeasurementsResult {
  data: MeasurementData;
  landmarks: Landmarks | null;
  /** Cached URL when the disk returns one (ImageKit); null for local + s3 (those are computed at read time). */
  photoUrl: string | null;
  /**
   * Structured signals about the AI run (FS-NIDLO-VALID-03). Empty when
   * nothing degraded. Currently emitted: `'validators_disagree'` when
   * the rule validator and Claude validator disagreed on `is_valid`.
   * Render a "Manual review recommended" badge when this array is
   * non-empty.
   */
  degradedModes: string[];
}

export type ScanJobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "image_rejected";

export type ScanJobErrorCategory =
  | "image_quality"
  | "upstream_unavailable"
  | "upstream_error"
  | "claude_failed"
  | "unknown";

/**
 * One AI body-scan attempt, created by the `extractAiMeasurements`
 * mutation and polled via `MEASUREMENT_SCAN_JOB` until terminal. Sprint
 * 33b will push the same payload over Reverb so polling becomes a fallback.
 */
export interface MeasurementScanJob {
  id: string;
  status: ScanJobStatus;
  errorCategory: ScanJobErrorCategory | null;
  errorMessage: string | null;
  /** Populated only when `status === "completed"`. */
  result: ExtractAiMeasurementsResult | null;
}

export interface ExtractAiMeasurementsData {
  extractAiMeasurements: Pick<MeasurementScanJob, "id" | "status">;
}

export interface MeasurementScanJobData {
  measurementScanJob: MeasurementScanJob | null;
}

export interface CreateMeasurementInput {
  label: string;
  unit?: string;
  data: MeasurementData;
  source?: string;
  /** User-corrected landmark coordinates from the editable overlay (S2.5b). */
  landmarks?: Landmarks;
  /** Completed AI scan whose stored photo the measurement uses; the server takes the photo from it. */
  scanJobId?: string;
}

export interface UpdateMeasurementInput {
  label?: string;
  unit?: string;
  data?: MeasurementData;
  /** User-corrected landmark coordinates from the editable LandmarkOverlay. Replaces `landmarks_normalized` on the row when present; omit to leave unchanged. */
  landmarks?: Landmarks;
}

export interface BlueprintData {
  garment_type: string;
  garment_type_other?: string;
  occasion: string;
  design_details?: Record<string, string | string[]>;
  additional_details?: string[];
  free_text?: string;
  reference_images?: string[];
  /**
   * ImageKit publicIds paired index-by-index with reference_images.
   * Lets the server clean assets up when the order is cancelled or
   * the reference list is edited later.
   */
  reference_image_public_ids?: string[];
  fabric_type: string;
  fabric_type_other?: string;
  fabric_colour?: string;
  fabric_colour_hex?: string;
  client_providing_fabric?: boolean;
  fabric_notes?: string;
}

export interface GqlOrder {
  id: string;
  clientId: string | null;
  designerId: string;
  measurementId: string | null;
  blueprint: BlueprintData;
  status: string;
  /** Null when the viewer's atelier role hides the price. */
  budgetMin: number | null;
  budgetMax: number | null;
  /** The open offer's price, for order cards. */
  counterPrice: number | null;
  declineReason: string | null;
  /** When the designer has to answer by; null once they have, or the order moved on. */
  respondBy?: string | null;
  confirmedPrice: number | null;
  deadline: string;
  deadlineStart: string | null;
  isRush: boolean;
  isInternal: boolean;
  notes: string | null;
  clientPhone: string | null;
  /** Digits for a wa.me link; only set for the order's designer. */
  clientWhatsappNumber?: string | null;
  clientName: string | null;
  clientDisplayName: string | null;
  hasLinkedClient: boolean;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  paymentSummary?: GqlPaymentSummary | null;
  paymentSchedule?: GqlPaymentScheduleItem[];
  /** Which of see_price, see_cost_book, see_materials, see_comments the viewer holds. */
  viewerCan?: OrderViewerKey[];
  /** Per-member access on an atelier order; empty unless the viewer manages roles. */
  memberAccess?: GqlOrderMemberAccess[];
}

export type OrderViewerKey =
  | "see_price"
  | "see_cost_book"
  | "see_materials"
  | "see_comments";

export interface GqlOrderMemberAccess {
  userId: string;
  name: string;
  roleName: string | null;
  permissions: OrderViewerKey[];
  overrides: { permission: OrderViewerKey; allowed: boolean }[];
}

export type PaymentScheduleStage =
  | "at_confirmation"
  | "at_fabric_ready"
  | "at_cutting"
  | "at_sewing"
  | "at_finishing"
  | "at_ready"
  | "at_delivered";

export const PAYMENT_SCHEDULE_STAGES: PaymentScheduleStage[] = [
  "at_confirmation",
  "at_fabric_ready",
  "at_cutting",
  "at_sewing",
  "at_finishing",
  "at_ready",
  "at_delivered",
];

export const PAYMENT_SCHEDULE_STAGE_LABEL: Record<
  PaymentScheduleStage,
  string
> = {
  at_confirmation: "On confirmation",
  at_fabric_ready: "Once fabric is ready",
  at_cutting: "When cutting starts",
  at_sewing: "When sewing starts",
  at_finishing: "During finishing",
  at_ready: "When the garment is ready",
  at_delivered: "On delivery",
};

export interface GqlPaymentScheduleItem {
  id: string;
  orderId: string;
  stage: PaymentScheduleStage;
  stageLabel: string;
  percentX100: number | null;
  amountPesewas: number | null;
  position: number;
}

export interface PaymentScheduleItemInput {
  stage: PaymentScheduleStage;
  percentX100?: number | null;
  amountPesewas?: number | null;
}

export interface SetPaymentScheduleInput {
  orderId: string;
  items: PaymentScheduleItemInput[];
}

export interface SetPaymentScheduleData {
  setPaymentSchedule: GqlOrderDetail;
}

export type PaymentLinkStatusValue = "active" | "used" | "revoked";

export interface GqlPaymentLink {
  id: string;
  orderId: string;
  scheduleItemId: string | null;
  label: string;
  amountPesewas: number;
  /** Nidlo service fee added on top of amountPesewas. 0 means no surcharge configured for this country. */
  surchargeAmountPesewas: number;
  /** Customer-facing total: amountPesewas + surchargeAmountPesewas. */
  totalChargedPesewas: number;
  /** Designer's display name (or full name fallback), so the public /pay/:token page can render route-specific Open Graph metadata. Null only when the order chain is missing the designer. */
  designerDisplayName: string | null;
  token: string;
  status: PaymentLinkStatusValue;
  statusLabel: string;
  usedAt: string | null;
  createdAt: string;
  paymentId: string | null;
}

export interface CreatePaymentLinkInput {
  orderId: string;
  scheduleItemId?: string | null;
  fullBalance?: boolean | null;
  label?: string | null;
}

export interface CreatePaymentLinkData {
  createPaymentLink: GqlPaymentLink;
}

export interface RevokePaymentLinkData {
  revokePaymentLink: GqlPaymentLink;
}

export interface PaymentLinkByTokenData {
  paymentLinkByToken: GqlPaymentLink | null;
}

export interface VerifyPaymentLinkPaymentData {
  verifyPaymentLinkPayment: GqlPaymentLink | null;
}

/** A member given an atelier order; the row with no releasedAt is the current one. */
export interface GqlOrderAssignment {
  id: string;
  assigneeId: string;
  assigneeName: string;
  assignedByName: string | null;
  instructions: string;
  createdAt: string;
  releasedAt: string | null;
  /** Someone from outside the order's atelier, or on an order outside any atelier. */
  external: boolean;
  /** The order's own stage this covers; with a null stage, the whole order. */
  stepId?: string | null;
  /** The production status this covers, on an order using Nidlo's stages. */
  stage?: string | null;
  /** The assignment this was handed off from; its instructions are the note. */
  handedFromId?: string | null;
}

/**
 * One line of an order's team timeline. Amounts, item names and notes the
 * viewer may not see come back null; money is pesewas as digits, dates
 * YYYY-MM-DD, a budget "min, max".
 */
export interface GqlOrderActivityEntry {
  id: string;
  kind: string;
  actorName: string | null;
  createdAt: string;
  subject: string | null;
  before: string | null;
  after: string | null;
  note: string | null;
  hidden: boolean;
}

/** A member the viewer can hand the next stage to. */
export interface GqlHandOffCandidate {
  userId: string;
  name: string;
}

/** A pending invite for a designer from outside to work on one order. */
export interface GqlOrderCollaboratorInvite {
  id: string;
  contact: string;
  instructions: string;
  expiresAt: string;
  /** Only in the reply that creates the invite. */
  link: string | null;
}

/** What the invitee sees before accepting an order invite. */
export interface GqlOrderCollaboratorInvitePreview {
  inviterName: string;
  garment: string;
  instructions: string;
  atelierName: string | null;
}

export interface GqlMyWorkItem extends GqlOrderAssignment {
  order: Pick<GqlOrder, "id" | "status" | "blueprint" | "deadline">;
}

export type OrderOfferState =
  | "open"
  | "accepted"
  | "declined"
  | "countered"
  | "closed";

export interface GqlOrderOffer {
  id: string;
  /** Null on old offers, which all came from the designer. */
  authorId: string | null;
  amount: number;
  /** Null when the offer keeps the order's deadline. */
  deadline: string | null;
  message: string | null;
  state: OrderOfferState;
  createdAt: string;
}

export interface GqlOrderDisputeEvidence {
  id: string;
  url: string;
  note: string | null;
  uploadedByName: string | null;
}

/** A problem reported on a delivered order; Nidlo decides the outcome. */
export interface GqlOrderDispute {
  id: string;
  status: "open" | "investigating" | "resolved" | "closed";
  /** Null until Nidlo decides. */
  resolution:
    | "refund"
    | "partial_refund"
    | "no_action"
    | "favor_designer"
    | "favor_client"
    | null;
  /** In pesewas; only for a partial refund. */
  amount: number | null;
  /** Null when Nidlo support opened it, as is openedByName. */
  reason: string | null;
  openedByName: string | null;
  openedAt: string;
  canAddEvidence: boolean;
  /** Oldest first. */
  evidence: GqlOrderDisputeEvidence[];
}

export interface GqlOrderDetail extends GqlOrder {
  viewerCanReportProblem?: boolean;
  /** The latest problem reported; null for anyone but the client, the designer and the atelier owner. */
  dispute?: GqlOrderDispute | null;
  /** Null for a personal order, or once the atelier has closed. */
  atelierId?: string | null;
  /** Oldest first; empty when the viewer's atelier role hides the price. */
  offers: GqlOrderOffer[];
  client: GqlUser | null;
  designer: GqlUserWithProfile;
  measurement: GqlMeasurement | null;
  updates: GqlOrderUpdate[];
  /** The order's own stages; empty for orders on Nidlo's stages. */
  steps?: GqlOrderStep[];
  currentStepId?: string | null;
  /** Who has worked on this order, oldest first; null for anyone outside its team. */
  assignments?: GqlOrderAssignment[] | null;
  /** True when the viewer may put people on this order or take them off. */
  viewerCanAssign?: boolean;
  handOffTo?: GqlHandOffCandidate[];
  /** The check-in on the current stage waiting for review; the order can't move on until it is reviewed. */
  pendingCheckIn?: GqlOrderUpdate | null;
  viewerCanCheckIn?: boolean;
  /** Every change and logged call, newest first; null unless the viewer is on the order's team. */
  activity?: GqlOrderActivityEntry[] | null;
  /** Pending outside invites; null unless the viewer may put people on the order. */
  collaboratorInvites?: GqlOrderCollaboratorInvite[] | null;
  items: GqlOrderItem[];
  /** @deprecated alias for items, kept for one release. */
  materials: GqlOrderItem[];
  garmentEases: GqlOrderGarmentEase[];
  payments: GqlPayment[];
  payouts: GqlPayout[];
  externalPayments: GqlExternalPayment[];
  paymentSummary: GqlPaymentSummary | null;
  paymentSchedule: GqlPaymentScheduleItem[];
  paymentLinks: GqlPaymentLink[];
  conversation: { id: string } | null;
  review: GqlReview | null;
}

export interface GqlOrderGarmentEase {
  id: string;
  orderId: string;
  section: string;
  field: string;
  /** Signed mm offset. Positive = extra room, negative = take in. */
  deltaMm: number;
  note: string | null;
  createdBy: GqlUser | null;
  createdAt: string;
  updatedAt: string;
}

export interface SetOrderGarmentEaseInput {
  orderId: string;
  section: string;
  field: string;
  /** Pass deltaMm directly... */
  deltaMm?: number;
  /** ...OR (delta + unit) for cm/inches input. */
  delta?: number;
  unit?: "cm" | "inches";
  note?: string | null;
}

export interface SetOrderGarmentEaseData {
  setOrderGarmentEase: GqlOrderGarmentEase;
}

export interface ClearOrderGarmentEaseData {
  clearOrderGarmentEase: boolean;
}

/** One of an order's own production stages, or of a stage template. */
export interface GqlOrderStep {
  id: string;
  name: string;
  position: number;
  /** The production status the stage counts as. */
  mapsTo: string;
}

export interface GqlStageTemplate {
  id: string;
  name: string;
  isDefault: boolean;
  steps: GqlOrderStep[];
}

export interface StageTemplateInput {
  name: string;
  steps: { name: string; mapsTo: string }[];
}

export interface GqlOrderUpdate {
  id: string;
  orderId: string;
  fromStatus: string;
  toStatus: string;
  notes: string | null;
  photos: string[] | null;
  /** The stage this update moved to, for orders on their own stages. */
  step?: { name: string } | null;
  /** Stages a production start jumped over: status values, or step ids on the order's own stages. */
  skipped?: string[];
  /** check_in, approval or change_request for the team's check-ins; null for a status move. */
  kind?: "check_in" | "approval" | "change_request" | null;
  /** Null when Nidlo made the change itself. */
  updatedBy: GqlUser | null;
  createdAt: string;
}

export interface GqlOrderItemMetadata {
  label: string;
  value: string;
}

export interface GqlOrderItem {
  id: string;
  orderId: string;
  itemType: string;
  name: string;
  description: string | null;
  metadata: GqlOrderItemMetadata[] | null;
  /** Null when the viewer's atelier role hides the cost book. */
  unitCost: number | null;
  quantity: number;
  totalCost: number | null;
  isPurchased: boolean;
  createdAt: string;
}

/**
 * @deprecated schema rename; alias kept so any in-flight imports compile
 * during the one-release back-compat window. New code should import GqlOrderItem.
 */
export type GqlOrderMaterial = GqlOrderItem;

export interface GqlProfitSummary {
  /** Canonical name post-rename. */
  totalItemCost: number;
  /** @deprecated alias for totalItemCost, kept for one release. */
  totalMaterialCost: number;
  confirmedPrice: number;
  profit: number;
  marginPercent: number;
  /** Canonical name post-rename. */
  itemCount: number;
  /** @deprecated alias for itemCount, kept for one release. */
  materialCount: number;
  purchasedCount: number;
}

export interface OrderConnection {
  data: GqlOrder[];
  paginatorInfo: PaginatorInfo;
}

export interface CreateOrderInput {
  designerId: string;
  /** Order from this atelier; the order then belongs to the atelier. */
  atelierId?: string;
  measurementId?: string;
  blueprint: BlueprintData;
  budgetMin: number;
  budgetMax: number;
  deadline: string;
  notes?: string;
}

export interface CreateOrderData {
  createOrder: GqlOrder;
}

export interface UploadReferenceImageData {
  uploadReferenceImage: {
    url: string;
    thumbnailUrl: string;
    publicId: string;
  };
}

export interface CreateBlueprintOptionData {
  createBlueprintOption: BlueprintOption;
}

// --- Sprint 4: Orders & Booking ---

export interface MyOrdersData {
  myOrders: OrderConnection;
}

export interface OrderDetailData {
  order: GqlOrderDetail;
}

export interface OrderTimelineData {
  orderTimeline: GqlOrderUpdate[];
}

export interface OrderProfitSummaryData {
  orderProfitSummary: GqlProfitSummary;
}

export interface RespondToOrderInput {
  orderId: string;
  action: "accept" | "decline";
  /** Required when action = "accept". The amount the designer is agreeing to charge. */
  acceptedPrice?: number;
  declineReason?: string;
}

export interface ProposeOrderPriceInput {
  orderId: string;
  amount: number;
  /** ISO date. Left out to keep the order's deadline. */
  deadline?: string;
  message?: string;
}

export interface ProposeOrderPriceData {
  proposeOrderPrice: GqlOrder;
}

export interface UpdateOrderStatusInput {
  orderId: string;
  status: string;
  /** For an order on its own stages: the stage being moved to. */
  stepId?: string;
  notes?: string;
  /** Up to 5 progress photos. Apollo's UploadHttpLink ships them as multipart; the backend caps at 5 and rejects mime mismatches. */
  photos?: File[];
  /**
   * Set by the FE after the designer confirms a "deposit not recorded"
   * dialog. Tells the backend to bypass the deposit gate and record the
   * override on the order_updates audit row. Default false; clients
   * never set this without an explicit user confirmation.
   */
  acceptUnpaidDeposit?: boolean;
}

export interface AddMaterialInput {
  orderId: string;
  name: string;
  unitCost: number;
  quantity?: number;
}

export interface RespondToOrderData {
  respondToOrder: GqlOrder;
}

export interface UpdateOrderStatusData {
  updateOrderStatus: GqlOrder;
}

export interface CancelOrderData {
  cancelOrder: GqlOrder;
}

export interface ConfirmDeliveryData {
  confirmDelivery: GqlOrder;
}

export interface PauseOrderData {
  pauseOrder: GqlBlueprintDraft;
}

export interface ResumeOrderInput {
  orderId: string;
  /** ISO 8601 date string (Y-m-d). Must be in the future. */
  deadline: string;
  blueprint?: BlueprintData;
  budgetMin?: number;
  budgetMax?: number;
  note?: string;
}

export interface ResumeOrderData {
  resumeOrder: GqlOrder;
}

export interface AddItemInput {
  orderId: string;
  itemType?: string;
  name: string;
  description?: string;
  metadata?: GqlOrderItemMetadata[];
  unitCost: number;
  quantity?: number;
}

export interface AddItemData {
  addItem: GqlOrderItem;
}

export interface TogglePurchasedData {
  togglePurchased: GqlOrderItem;
}

export interface RemoveItemData {
  removeItem: boolean;
}

// --- Client Search ---

export interface ClientSearchResult {
  /** Null for walk-in rows (orders the designer parked with no linked user yet). */
  id: string | null;
  /** "user" for rows backed by a real users record, "walkin" for parked external orders. */
  kind: "user" | "walkin";
  fullName: string | null;
  phone: string | null;
  email: string | null;
  avatarUrl: string | null;
  city: string | null;
  /** Parked phone for walk-ins; null for linked users. */
  pendingPhone: string | null;
  /** Parked email for walk-ins; null for linked users. */
  pendingEmail: string | null;
}

export interface SearchClientsData {
  searchClients: ClientSearchResult[];
}

// --- Sprint 4B: Internal Orders ---

export interface CreateInternalOrderInput {
  garmentType: string;
  clientId?: string;
  clientPhone?: string;
  clientEmail?: string;
  clientName?: string;
  budgetMin: number;
  budgetMax: number;
  deadline: string;
  deadlineStart?: string;
  notes?: string;
  fabricTypes?: string[];
  additionalDetails?: string[];
  description?: string;
  referenceImages?: string[];
  referenceImagePublicIds?: string[];
  measurementId?: string;
  blueprint?: Partial<BlueprintData>;
  /** Client-generated UUID per submission for idempotent retry-safe creates. */
  clientRequestId?: string;
}

export interface CreateInternalOrderData {
  createInternalOrder: GqlOrder;
}

export interface UpdateOrderInput {
  orderId: string;
  garmentType?: string;
  budgetMin?: number;
  budgetMax?: number;
  /** Designer-only direct write to the agreed price (pesewas). Server rejects this field from clients; clients use proposeOrderPrice instead. */
  confirmedPrice?: number | null;
  deadline?: string;
  deadlineStart?: string;
  notes?: string;
  description?: string;
  referenceImages?: string[];
  referenceImagePublicIds?: string[];
  fabricTypes?: string[];
  additionalDetails?: string[];
  measurementId?: string;
  clientId?: string;
  clientName?: string;
  clientPhone?: string;
}

export interface UpdateOrderData {
  updateOrder: GqlOrder;
}

export interface ClientMeasurementsData {
  clientMeasurements: GqlMeasurement[];
}

// --- Sprint 5: Messaging ---

export interface GqlConversationParticipant {
  id: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  avatarUrl: string | null;
}

export type GqlConversationKind = "client" | "team";

export interface GqlConversation {
  id: string;
  orderId: string;
  kind: GqlConversationKind;
  designerId: string;
  clientId: string | null;
  lastMessageAt: string | null;
  order: {
    id: string;
    blueprint: { garment_type?: string } | null;
    status: string;
  };
  designer: GqlConversationParticipant;
  /** The designer's return date while on vacation. Null in a team chat. */
  designerBackOn?: string | null;
  client: GqlConversationParticipant | null;
  latestMessage: GqlMessage | null;
  unreadCount: number;
}

export interface GqlMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string | null;
  mediaUrl: string | null;
  mediaType: string | null;
  readAt: string | null;
  createdAt: string;
  sender: GqlConversationParticipant;
}

export interface GqlMessagePage {
  data: GqlMessage[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface SendMessageInput {
  conversationId?: string;
  orderId?: string;
  body?: string;
  mediaUrl?: string;
}

export interface MyConversationsData {
  myConversations: GqlConversation[];
}

export interface ConversationMessagesData {
  conversationMessages: GqlMessagePage;
}

export interface SendMessageData {
  sendMessage: GqlMessage;
}

export interface MarkMessagesReadData {
  markMessagesRead: boolean;
}

export interface UnreadMessagesCountData {
  unreadMessagesCount: number;
}

export interface StartConversationData {
  startConversation: { id: string };
}

export interface StartTeamConversationData {
  startTeamConversation: { id: string };
}

// --- Sprint 6: Payments ---

export type PaymentTypeValue = "deposit" | "balance" | "refund";
export type PaymentMethodValue =
  | "card"
  | "momo_mtn"
  | "momo_vodafone"
  | "momo_airteltigo";
export type PaymentStatusValue = "pending" | "success" | "failed" | "refunded";
export type PaymentProviderValue = "moolre" | "paystack";

export interface GqlPayment {
  id: string;
  orderId: string;
  /** Null for anonymous payments initiated via a public payment link (Slice 3b). */
  payerId: string | null;
  /** Set for payments that originated from a designer-issued payment link. */
  paymentLinkId?: string | null;
  amount: number;
  currency: string;
  type: PaymentTypeValue;
  method: PaymentMethodValue;
  status: PaymentStatusValue;
  reference: string;
  provider: PaymentProviderValue;
  providerReference: string | null;
  providerStatus: string | null;
  paidAt: string | null;
  /** ISO 8601 timestamp set when payment is refunded; null otherwise. */
  refundedAt: string | null;
  /** Optional human reason recorded when the refund was issued. */
  refundReason: string | null;
  createdAt: string;
}

export interface GqlPaymentInitiation {
  payment: GqlPayment;
  authorizationUrl: string | null;
  isMomo: boolean;
  requiresOtp: boolean;
  sessionId: string | null;
}

export type PaymentInstallmentStatus = "paid" | "partial" | "unpaid";

export interface GqlPaymentSummaryInstallment {
  scheduleItemId: string;
  stage: PaymentScheduleStage;
  stageLabel: string;
  amountPesewas: number;
  paidPesewas: number;
  /** Still owed on this installment, computed by the server. */
  owedPesewas: number;
  status: PaymentInstallmentStatus;
}

export interface GqlPaymentSummary {
  depositStatus: PaymentStatusValue | null;
  balanceStatus: PaymentStatusValue | null;
  depositAmount: number | null;
  balanceAmount: number | null;
  totalPaidGateway: number;
  totalPaidExternal: number;
  totalPaid: number;
  amountRemaining: number;
  depositOwed: number;
  balanceOwed: number;
  isFullyPaid: boolean;
  /** Per-installment progress in stage order. Empty for legacy orders with no schedule. */
  installments: GqlPaymentSummaryInstallment[];
}

export interface InitiatePaymentInput {
  orderId: string;
  type: "deposit" | "balance";
  method: PaymentMethodValue;
  callbackUrl: string;
  phone?: string;
  otp?: string;
  sessionId?: string;
  idempotencyKey?: string;
  /** Pay one schedule installment instead of the full deposit/balance bucket. */
  scheduleItemId?: string;
}

export interface InitiatePaymentData {
  initiatePayment: GqlPaymentInitiation;
}

export interface InitiatePaymentByLinkInput {
  token: string;
  method: PaymentMethodValue;
  /** Optional - the hosted checkout also asks for it. */
  phone?: string;
  /** Where the customer's browser lands after the hosted checkout closes (success or cancel). */
  redirectUrl?: string;
  idempotencyKey?: string;
}

export interface InitiatePaymentByLinkData {
  initiatePaymentByLink: GqlPaymentInitiation;
}

export interface PaymentStatusData {
  paymentStatus: GqlPayment | null;
}

export interface OrderPaymentsData {
  orderPayments: GqlPayment[];
}

// --- Sprint 6b: Payouts ---

export type PayoutStatusValue =
  | "pending"
  | "processing"
  | "success"
  | "failed"
  | "wallet_pending"
  | "refunded";

export interface GqlPayout {
  id: string;
  paymentId: string;
  designerId: string;
  orderId: string;
  grossAmount: number;
  platformFee: number;
  feeRate: number;
  netAmount: number;
  provider: PaymentProviderValue | null;
  status: PayoutStatusValue;
  reference: string;
  providerReference: string | null;
  recipientPhone: string | null;
  recipientNetwork: string | null;
  recipientName: string | null;
  transferredAt: string | null;
  createdAt: string;
}

export interface RequestPayoutData {
  requestPayout: GqlPayout;
}

// --- Sprint 7: Reviews & Ratings ---

export interface GqlReviewPhoto {
  url: string;
  thumbnail_url: string;
  public_id: string;
}

export interface GqlReview {
  id: string;
  orderId: string;
  reviewerId: string;
  designerId: string;
  rating: number;
  comment: string | null;
  photos: GqlReviewPhoto[] | null;
  designerResponse: string | null;
  designerRespondedAt: string | null;
  createdAt: string;
  reviewer: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    fullName: string | null;
    avatarUrl: string | null;
  };
}

export interface GqlRatingBreakdown {
  five: number;
  four: number;
  three: number;
  two: number;
  one: number;
}

export interface ReviewConnection {
  data: GqlReview[];
  paginatorInfo: PaginatorInfo;
}

export interface SubmitReviewInput {
  orderId: string;
  rating: number;
  comment?: string;
  photos?: File[];
}

export interface SubmitReviewData {
  submitReview: GqlReview;
}

export interface RespondToReviewData {
  respondToReview: {
    id: string;
    designerResponse: string;
    designerRespondedAt: string;
  };
}

export interface DesignerReviewsData {
  designerReviews: ReviewConnection;
}

export interface RatingBreakdownData {
  ratingBreakdown: GqlRatingBreakdown;
}

// --- Sprint 8: Wallets & External Payments ---

export type MomoNetworkValue = "mtn" | "telecel" | "at";

export interface GqlWalletAccount {
  id: string;
  /** Null for an atelier's payout account. */
  userId: string | null;
  type: string;
  accountNumber: string;
  accountName: string;
  bankCode: string | null;
  network: MomoNetworkValue | null;
  networkLabel: string | null;
  isPrimary: boolean;
  isVerified: boolean;
  verifiedAt: string | null;
  createdAt: string;
}

export interface GqlResolvedAccount {
  accountName: string;
  accountNumber: string;
}

/** `app` for payout-routed money, `offline` for confirmed externals. */
export type EarningsBreakdownSource = "app" | "offline";

export interface GqlEarningsBreakdownItem {
  source: EarningsBreakdownSource;
  payoutId: string;
  orderId: string;
  grossPesewas: number;
  feePesewas: number;
  netPesewas: number;
  status: PayoutStatusValue;
  transferredAt: string | null;
  createdAt: string;
}

export interface GqlEarningsSummary {
  ordersCount: number;
  grossPesewas: number;
  feePesewas: number;
  netPesewas: number;
  paidOutPesewas: number;
  awaitingPayoutSetupPesewas: number;
  offlineGrossPesewas: number;
  offlineCount: number;
  breakdown: GqlEarningsBreakdownItem[];
}

export interface MyEarningsSummaryData {
  myEarningsSummary: GqlEarningsSummary;
}

export type EarningsBucket =
  | "APP_PAID_OUT"
  | "APP_AWAITING_PAYOUT"
  | "OFFLINE_CONFIRMED"
  | "OFFLINE_PENDING"
  | "UNPAID";

export const EARNINGS_BUCKETS: EarningsBucket[] = [
  "APP_PAID_OUT",
  "APP_AWAITING_PAYOUT",
  "OFFLINE_CONFIRMED",
  "OFFLINE_PENDING",
  "UNPAID",
];

export interface GqlBucketStats {
  count: number;
  netPesewas: number;
}

export interface GqlEarningsBucketSummary {
  bucket: EarningsBucket;
  thisMonth: GqlBucketStats;
  allTime: GqlBucketStats;
}

export interface GqlEarningsActivityItem {
  id: string;
  bucket: EarningsBucket;
  orderId: string;
  netPesewas: number;
  dateIso: string;
  requiresAction: boolean;
}

export interface GqlDesignerEarningsDashboard {
  buckets: GqlEarningsBucketSummary[];
  recent: GqlEarningsActivityItem[];
}

export interface DesignerEarningsDashboardData {
  designerEarningsDashboard: GqlDesignerEarningsDashboard;
}

export interface ResolveMomoAccountData {
  resolveMomoAccount: GqlResolvedAccount;
}

export interface AddWalletAccountData {
  addWalletAccount: GqlWalletAccount;
}

export interface SetWalletPrimaryData {
  setWalletPrimary: GqlWalletAccount;
}

export interface RemoveWalletAccountData {
  removeWalletAccount: boolean;
}

export interface MyWalletAccountsData {
  myWalletAccounts: GqlWalletAccount[];
}

export type ExternalPaymentMethodValue =
  | "cash"
  | "direct_momo"
  | "bank_transfer"
  | "other";

export type ExternalPaymentStatusValue = "pending" | "confirmed" | "rejected";

export interface GqlExternalPayment {
  id: string;
  orderId: string;
  recordedBy: string;
  confirmedBy: string | null;
  amount: number;
  method: ExternalPaymentMethodValue;
  methodLabel: string;
  status: ExternalPaymentStatusValue;
  statusLabel: string;
  paidAt: string;
  notes: string | null;
  rejectionReason: string | null;
  proofImages: Array<{
    url: string;
    fileId?: string;
    thumbnailUrl?: string;
  }> | null;
  createdAt: string;
}

export interface RecordExternalPaymentData {
  recordExternalPayment: GqlExternalPayment;
}

export interface ConfirmExternalPaymentData {
  confirmExternalPayment: GqlExternalPayment;
}

export interface RejectExternalPaymentData {
  rejectExternalPayment: GqlExternalPayment;
}

// --- Sprint 8: Notifications ---

export interface GqlNotification {
  id: string;
  type: string;
  typeLabel: string;
  typeIcon: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  actionUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export type NotificationCategoryKey =
  | "ORDERS"
  | "PAYMENTS"
  | "MESSAGES"
  | "REMINDERS"
  | "TEAM"
  | "MARKETING";

export type NotificationChannelKey =
  | "IN_APP"
  | "PUSH"
  | "EMAIL"
  | "SMS"
  | "TELEGRAM"
  | "WHATSAPP";

export interface NotificationCell {
  channel: NotificationChannelKey;
  enabled: boolean;
  /** False when the channel can't reach the user yet. */
  available: boolean;
}

export interface NotificationRow {
  category: NotificationCategoryKey;
  label: string;
  /** Notification type slugs filed under this category. */
  types: string[];
  cells: NotificationCell[];
}

export interface NotificationMatrix {
  rows: NotificationRow[];
  /** "HH:MM" 24h start of quiet-hours window. null when not set. */
  quietHoursStart: string | null;
  /** "HH:MM" 24h end of quiet-hours window. null when not set. */
  quietHoursEnd: string | null;
}

export interface NotificationConnection {
  data: GqlNotification[];
  paginatorInfo: PaginatorInfo;
}

export interface MyNotificationsData {
  myNotifications: NotificationConnection;
}

export interface UnreadNotificationsCountData {
  unreadNotificationsCount: number;
}

export interface NotificationMatrixData {
  notificationMatrix: NotificationMatrix;
}

export interface MarkNotificationReadData {
  markNotificationRead: { id: string; readAt: string | null };
}

export interface MarkAllNotificationsReadData {
  markAllNotificationsRead: boolean;
}

export interface SetNotificationPreferenceData {
  setNotificationPreference: NotificationRow;
}

export interface UpdateQuietHoursData {
  updateQuietHours: boolean;
}

export interface RegisterFcmTokenData {
  registerFcmToken: boolean;
}

// --- Verification Documents ---

export type DocumentTypeValue =
  | "national_id"
  | "business_registration"
  | "certificate"
  | "portfolio_proof"
  | "other";

export type DocumentStatusValue = "pending" | "approved" | "rejected";

export interface GqlVerificationDocument {
  id: string;
  type: DocumentTypeValue;
  documentUrl: string;
  status: DocumentStatusValue;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface MyVerificationDocumentsData {
  myVerificationDocuments: GqlVerificationDocument[];
}

export interface UploadVerificationDocumentData {
  uploadVerificationDocument: GqlVerificationDocument;
}

export interface DeleteVerificationDocumentData {
  deleteVerificationDocument: boolean;
}

// =====================================================================
// Style classification (Anthropic Fitscan)
// =====================================================================

export type BodyShape =
  | "rectangle"
  | "hourglass"
  | "pear"
  | "inverted_triangle"
  | "oval";

export interface GqlStyleProfile {
  bodyShape: BodyShape;
  bodyShapeConfidence: number;
  flatteringSilhouettes: string[];
  colorPalette: string[];
  fabricRecommendations: string[];
  recommendedSpecializations: string[];
  summary: string;
  fromFallback: boolean;
  generatedAt: string;
}

export interface MyStyleProfileData {
  myStyleProfile: GqlStyleProfile | null;
}

export interface GenerateStyleProfileData {
  generateStyleProfile: GqlStyleProfile;
}

// ── Blueprint Draft (pre-order collaboration) ────────────────────────

export type DraftParty = "client" | "designer";

export type BlueprintDraftStatus =
  | "draft"
  | "shared"
  | "revised"
  | "accepted"
  | "converted"
  | "withdrawn"
  | "declined";

export interface GqlBlueprintDraftRevision {
  id: string;
  authorId: string;
  authorRole: DraftParty;
  blueprint: BlueprintData;
  budgetMin: number | null;
  budgetMax: number | null;
  proposedDeadline: string | null;
  message: string | null;
  createdAt: string;
  author?: GqlUser | null;
}

export interface GqlBlueprintDraft {
  id: string;
  initiatorId: string;
  initiatorRole: DraftParty;
  clientId: string;
  designerId: string;
  blueprint: BlueprintData;
  budgetMin: number | null;
  budgetMax: number | null;
  proposedDeadline: string | null;
  status: BlueprintDraftStatus;
  currentTurn: DraftParty;
  convertedOrderId: string | null;
  pausedFromOrderId: string | null;
  createdAt: string;
  updatedAt: string;
  client?: GqlUser | null;
  designer?: GqlUser | null;
  initiator?: GqlUser | null;
  convertedOrder?: { id: string; status: string } | null;
  pausedFromOrder?: { id: string; status: string } | null;
  revisions?: GqlBlueprintDraftRevision[];
}

export interface MyBlueprintDraftsData {
  myBlueprintDrafts: GqlBlueprintDraft[];
}

export interface BlueprintDraftDetailData {
  blueprintDraft: GqlBlueprintDraft | null;
}

export interface CreateBlueprintDraftInput {
  counterpartyId: string;
  initiatorRole: DraftParty;
  blueprint: BlueprintData;
  budgetMin?: number;
  budgetMax?: number;
  proposedDeadline?: string;
  message?: string;
}

export interface CreateBlueprintDraftData {
  createBlueprintDraft: GqlBlueprintDraft;
}

export interface ReviseBlueprintDraftInput {
  draftId: string;
  blueprint: BlueprintData;
  budgetMin?: number;
  budgetMax?: number;
  proposedDeadline?: string;
  message?: string;
}

export interface ReviseBlueprintDraftData {
  reviseBlueprintDraft: GqlBlueprintDraft;
}

export interface AcceptBlueprintDraftData {
  acceptBlueprintDraft: GqlBlueprintDraft;
}

export interface ConvertBlueprintDraftToOrderData {
  convertBlueprintDraftToOrder: {
    id: string;
    status: string;
    clientId: string;
    designerId: string;
  };
}

export interface CloseBlueprintDraftData {
  closeBlueprintDraft: { id: string; status: BlueprintDraftStatus };
}

export interface GqlContextOption {
  kind: "client" | "designer" | "organization";
  id: string | null;
  name: string;
  logoUrl: string | null;
}

export interface MyContextsData {
  myContexts: GqlContextOption[];
}

export interface GqlAtelier {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  city: string | null;
  countryCode: string;
  isOwner: boolean;
  /** Permission keys the viewer holds; only the single-atelier query asks for it. */
  viewerPermissions?: string[];
}

export interface AtelierInput {
  name: string;
  description?: string | null;
  city?: string | null;
  countryCode?: string | null;
}

export interface GqlAtelierRole {
  id: string;
  name: string;
  permissions: string[];
  isDefault: boolean;
}

/** One change to roles, permissions or membership in an atelier. */
export interface GqlAtelierActivity {
  id: string;
  action:
    | "member_role_changed"
    | "role_created"
    | "role_updated"
    | "role_deleted"
    | "order_permission_changed"
    | "ownership_transferred"
    | "member_invited"
    | "member_joined"
    | "member_removed"
    | "member_left";
  actorName: string | null;
  memberName: string | null;
  oldRole: string | null;
  newRole: string | null;
  roleName: string | null;
  permission: string | null;
  allowed: boolean | null;
  orderId: string | null;
  createdAt: string;
}

/** A person in an atelier, as the other members see them. */
export interface GqlAtelierMember {
  userId: string;
  name: string;
  avatarUrl: string | null;
  roleId: string | null;
  roleName: string | null;
  isOwner: boolean;
  isYou: boolean;
  joinedAt: string | null;
  skills: string[];
  availability: MemberAvailability;
  awayUntil: string | null;
  openWork: number;
}

export type MemberAvailability = "available" | "busy" | "away";

export interface GqlAtelierMemberInsight {
  userId: string;
  name: string;
  started: number;
  openNow: number;
  finished: number;
  avgStepHours: number | null;
  /** 0 to 1; null when nothing finished in the range. */
  onTimeRate: number | null;
  changesRequested: number;
}

export type AtelierFinanceList =
  | "PAYMENTS"
  | "OFFLINE"
  | "REFUNDS"
  | "PAID_OUT"
  | "PAYOUTS_WAITING"
  | "COSTS";

export interface GqlAtelierFinanceTotal {
  list: AtelierFinanceList;
  count: number;
  totalPesewas: number;
}

export interface GqlAtelierFinanceEntry {
  id: string;
  orderId: string;
  orderReference: string | null;
  /** The garment, or the item's name for a cost. */
  label: string;
  amountPesewas: number;
  /** The platform fee already taken off a payout; null on other lists. */
  feePesewas: number | null;
  /** Why a payout isn't there yet; null on other lists. */
  status: string | null;
  date: string;
}

export interface GqlAtelierFinanceEntryPage {
  entries: GqlAtelierFinanceEntry[];
  hasMore: boolean;
}

export type AtelierInvitationStatus =
  | "pending"
  | "used"
  | "revoked"
  | "expired";

export interface GqlAtelierInvitation {
  id: string;
  /** The email or phone it was sent to; null for an open link. */
  contact: string | null;
  roleName: string;
  status: AtelierInvitationStatus;
  createdAt: string;
  expiresAt: string;
}

export interface GqlAtelierInvitePreview {
  atelierName: string;
  atelierLogoUrl: string | null;
  roleName: string;
}

/** An atelier's public page: only what anyone may see. */
export interface GqlAtelierShowroom {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  city: string | null;
  countryCode: string;
  isAcceptingOrders: boolean;
  backOn?: string | null;
  members: {
    displayName: string;
    avatarUrl: string | null;
    designerSlug: string;
    isOwner: boolean;
  }[];
  portfolio: {
    url: string;
    thumbnailUrl: string | null;
    caption: string | null;
  }[];
  ratingAvg: number;
  totalReviews: number;
  reviews: GqlReview[];
}

export interface GqlSavedAtelier {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  city: string | null;
}

export interface SavedProfileIdsData {
  savedProfileIds: string[];
}

export interface SavedProfilesData {
  savedProfiles: {
    designers: DesignerCard[];
    ateliers: GqlSavedAtelier[];
  };
}
