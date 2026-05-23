"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useQuery, useMutation } from "@apollo/client/react";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Scissors,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthGuard } from "@/lib/hooks/use-auth-guard";
import { useAutosave } from "@/lib/hooks/use-autosave";
import { useAuthStore } from "@/lib/stores/auth";
import { useSpecializations } from "@/lib/hooks/use-specializations";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/glass-card";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { LocationPicker } from "@/components/shared/location-picker";
import { ImageEditor } from "@/components/shared/image-editor";
import { SocialLinksEditor } from "@/components/profile/social-links-editor";
import {
  parseSocialLinks,
  type SocialLinksMap,
} from "@/lib/utils/social-links";
import { useImageEditor } from "@/lib/hooks/use-image-editor";
import {
  UPDATE_MY_INFO,
  UPDATE_AVATAR,
  UPDATE_PROFILE,
  ADD_PORTFOLIO_IMAGE,
  REMOVE_PORTFOLIO_IMAGE,
} from "@/lib/graphql/mutations/profile";
import { MY_DESIGNER_PROFILE } from "@/lib/graphql/queries/designer";
import { ME_QUERY } from "@/lib/graphql/queries/auth";
import type {
  AddPortfolioImageData,
  DesignerPublicVisibility,
  MyDesignerProfileData,
  PortfolioImage,
  RemovePortfolioImageData,
} from "@/types/graphql";
import type { LocationData } from "@/types/location";
import { cn } from "@/lib/utils";

interface DesignerFormState {
  displayName: string;
  bio: string;
  specializations: string[];
  pricingMin: string;
  pricingMax: string;
  isAcceptingOrders: boolean;
  workshopName: string;
  workshopLocation: LocationData | null;
  visibility: DesignerPublicVisibility;
  socialLinks: SocialLinksMap;
}

// Privacy-first defaults, must mirror DesignerProfile::
// DEFAULT_PUBLIC_VISIBILITY on the backend. Used until the API hands us
// the designer's saved map.
const DEFAULT_VISIBILITY: DesignerPublicVisibility = {
  bio: true,
  pricing: true,
  portfolio: true,
  experience: true,
  stats: true,
  city: true,
  workshop: false,
};

// The toggle rows, in display order. Copy is client-facing and frames
// each choice around what a prospective client sees.
const VISIBILITY_ROWS: {
  key: keyof DesignerPublicVisibility;
  label: string;
  description: string;
}[] = [
  {
    key: "bio",
    label: "About / bio",
    description: "Your story and what makes your work yours.",
  },
  {
    key: "pricing",
    label: "Price range",
    description: "The typical price band clients can expect.",
  },
  {
    key: "portfolio",
    label: "Portfolio",
    description: "Your gallery of recent work.",
  },
  {
    key: "experience",
    label: "Years of experience",
    description: "How long you've been doing this.",
  },
  {
    key: "stats",
    label: "Track record",
    description: "Orders completed, on-time rate, response time.",
  },
  {
    key: "city",
    label: "City",
    description: "Your general city. Never your exact address.",
  },
  {
    key: "workshop",
    label: "Studio name & address",
    description:
      "Your shop's name, street address, and map pin. Off by default. Only turn on if you're happy for anyone to see where your studio is.",
  },
];

const emptyDesigner: DesignerFormState = {
  displayName: "",
  bio: "",
  specializations: [],
  pricingMin: "",
  pricingMax: "",
  isAcceptingOrders: true,
  workshopName: "",
  workshopLocation: null,
  visibility: DEFAULT_VISIBILITY,
  socialLinks: {},
};

/**
 * Studio location lat/lng of (0, 0) is the magic value we use when seeding a
 * `LocationData` from just the stored `workshopAddress` string - there's no
 * realistic Ghanaian point at (0, 0), so we use it to detect "the user hasn't
 * actually moved the pin in this session yet" and skip forwarding lat/lng on
 * save (mirrors how the personal-location LocationPicker is seeded).
 */
const isFreshLocationPick = (loc: LocationData | null): boolean =>
  !!loc && (loc.lat !== 0 || loc.lng !== 0);

// Now that the personal LocationPicker is seeded with the saved pin (not
// 0/0), "has a pin" no longer means "user just moved it". Dirty = the
// in-memory pin differs from the saved one. Epsilon because lat/lng
// round-trip through decimal(10,8)/(11,8) columns.
const COORD_EPSILON = 1e-6;
const locationPinMoved = (
  loc: LocationData | null,
  savedLat: number | null | undefined,
  savedLng: number | null | undefined
): boolean => {
  if (!loc || (loc.lat === 0 && loc.lng === 0)) return false;
  return (
    Math.abs(loc.lat - (savedLat ?? 0)) > COORD_EPSILON ||
    Math.abs(loc.lng - (savedLng ?? 0)) > COORD_EPSILON
  );
};

export default function ProfileEditPage() {
  const { user, isReady } = useAuthGuard({ requireOnboarded: true });
  const setUser = useAuthStore((s) => s.setUser);

  // Account basics
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [otherNames, setOtherNames] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState<LocationData | null>(null);

  // Designer-only fields
  const [designer, setDesigner] = useState<DesignerFormState>(emptyDesigner);
  // Snapshot of the designer state at hydration - used for dirty-detection.
  const [designerSnapshot, setDesignerSnapshot] =
    useState<DesignerFormState>(emptyDesigner);

  // Track which user.id we've already seeded the form from (React 19 idiom:
  // derive state from props by setting state during render when the source
  // changes).
  const [seededFromUserId, setSeededFromUserId] = useState<
    string | undefined
  >();
  const [designerHydrated, setDesignerHydrated] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  // Timestamps drive transient "Saved · just now" affordances. Cleared by
  // the user editing again (which sets isDirty back to true).
  const [avatarJustSavedAt, setAvatarJustSavedAt] = useState<number | null>(
    null
  );
  const [personalInfoJustSavedAt, setPersonalInfoJustSavedAt] = useState<
    number | null
  >(null);
  const [designerProfileJustSavedAt, setDesignerProfileJustSavedAt] = useState<
    number | null
  >(null);
  const [studioJustSavedAt, setStudioJustSavedAt] = useState<number | null>(
    null
  );
  const [visibilityJustSavedAt, setVisibilityJustSavedAt] = useState<
    number | null
  >(null);
  const [socialLinksJustSavedAt, setSocialLinksJustSavedAt] = useState<
    number | null
  >(null);

  // Hydrate the edit form from the OWNER's own record, never the public
  // designer(slug:) path. The old slug-keyed query silently blanked the
  // entire form (designer fields, studio, portfolio) and hid the
  // view-as-client link whenever the slug was null/stale (fresh
  // designer, stale persisted authStore, half-deployed backend). The
  // `me` resolver returns the full unscrubbed profile for the owner, so
  // this works for any authenticated designer regardless of slug.
  const {
    data: designerData,
    loading: designerLoading,
    error: designerError,
    refetch: refetchDesigner,
  } = useQuery<MyDesignerProfileData>(MY_DESIGNER_PROFILE, {
    skip: !user?.isDesigner,
    fetchPolicy: "cache-and-network",
  });
  const ownProfile = designerData?.me?.designerProfile ?? null;
  // Prefer the freshly-fetched slug; fall back to the persisted authStore
  // so the view-as-client link still resolves on the very first paint.
  const publicSlug = ownProfile?.slug ?? user?.designerProfile?.slug ?? null;
  const { specializations: allSpecs, loading: specsLoading } =
    useSpecializations();

  const [updateMyInfo, { loading: savingInfo }] = useMutation(UPDATE_MY_INFO, {
    refetchQueries: [{ query: ME_QUERY }],
  });
  const [updateProfile, { loading: savingProfile }] = useMutation<{
    updateProfile: { id: string; slug: string | null };
  }>(UPDATE_PROFILE, {
    // Re-pull ME (header/authStore) AND the owner profile so the form
    // reflects the saved values without a manual reload. No slug needed.
    refetchQueries: [{ query: ME_QUERY }, { query: MY_DESIGNER_PROFILE }],
  });
  const [updateAvatar, { loading: uploadingAvatar }] = useMutation<{
    updateAvatar: { id: string; avatarUrl: string | null };
  }>(UPDATE_AVATAR, {
    refetchQueries: [{ query: ME_QUERY }],
  });

  // Portfolio mutations refetch the owner profile (no slug → no empty-slug
  // rejection, and it can't blank the form). The mutation response also
  // returns the updated portfolioImages so the cache is consistent either
  // way.
  const [addPortfolioImage] = useMutation<AddPortfolioImageData>(
    ADD_PORTFOLIO_IMAGE,
    { refetchQueries: [{ query: MY_DESIGNER_PROFILE }] }
  );
  const [removePortfolioImage, { loading: removingImage }] =
    useMutation<RemovePortfolioImageData>(REMOVE_PORTFOLIO_IMAGE, {
      refetchQueries: [{ query: MY_DESIGNER_PROFILE }],
    });

  // Portfolio upload state - mirrors StepPortfolio pattern
  const portfolioInputRef = useRef<HTMLInputElement>(null);
  const [portfolioUploading, setPortfolioUploading] = useState(false);
  const [portfolioDragOver, setPortfolioDragOver] = useState(false);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const [portfolioLightboxIndex, setPortfolioLightboxIndex] = useState<
    number | null
  >(null);
  interface FailedUpload {
    id: string;
    file: File;
    reason: string;
  }
  const [portfolioFailed, setPortfolioFailed] = useState<FailedUpload[]>([]);
  // Two editor instances so avatar + portfolio uploads don't share
  // state. Both are free-crop: forcing 1:1 on avatars frustrated
  // designers who wanted to ship the full photo as-is. The avatar UI
  // components use object-cover so any aspect renders fine.
  const avatarEditor = useImageEditor();
  const portfolioEditor = useImageEditor();

  if (user && user.id !== seededFromUserId) {
    setSeededFromUserId(user.id);
    setFirstName(user.firstName ?? "");
    setLastName(user.lastName ?? "");
    setOtherNames(user.otherNames ?? "");
    setEmail(user.email ?? "");
    // Restore the full saved location, not just the city. The backend
    // persists lat/lng + the structured address; the old code rebuilt
    // LocationData from `user.city` alone, so the map pin and street
    // address vanished on every reopen and the user had to re-pick.
    // Mirrors the workshop-location hydration below: a non-zero pin or
    // any stored address text counts as a real saved location.
    const hasStoredLocation =
      !!user.locationLat ||
      !!user.locationLng ||
      !!user.formattedAddress ||
      !!user.city;
    setLocation(
      hasStoredLocation
        ? {
            lat: user.locationLat ?? 0,
            lng: user.locationLng ?? 0,
            formattedAddress: user.formattedAddress ?? user.city ?? "",
            city: user.city ?? null,
            region: user.region ?? null,
            country: null,
            countryCode: user.countryCode ?? null,
            postalCode: user.postalCode ?? null,
            addressLine: user.addressLine ?? null,
          }
        : null
    );
  }

  // Hydrate designer fields the same way as `seededFromUserId` above -
  // setState during render (guarded by a one-shot flag) is the React 19
  // idiom for deriving state from props/queries without an effect.
  if (!designerHydrated && ownProfile) {
    const profile = ownProfile;
    const hasStoredWorkshop =
      !!profile.workshopAddress ||
      profile.workshopLat !== null ||
      profile.workshopLng !== null;
    const seed: DesignerFormState = {
      displayName: profile.displayName ?? "",
      bio: profile.bio ?? "",
      specializations: profile.specializations ?? [],
      pricingMin:
        profile.pricingMin !== null && profile.pricingMin !== undefined
          ? String(Math.round(profile.pricingMin / 100))
          : "",
      pricingMax:
        profile.pricingMax !== null && profile.pricingMax !== undefined
          ? String(Math.round(profile.pricingMax / 100))
          : "",
      isAcceptingOrders: profile.isAcceptingOrders,
      workshopName: profile.workshopName ?? "",
      workshopLocation: hasStoredWorkshop
        ? {
            lat: profile.workshopLat ?? 0,
            lng: profile.workshopLng ?? 0,
            formattedAddress: profile.workshopAddress ?? "",
            city: null,
            region: null,
            country: null,
            countryCode: null,
            postalCode: null,
            addressLine: null,
          }
        : null,
      // Layer the saved map over the privacy-first defaults so a key the
      // API doesn't return yet still has a sane value.
      visibility: {
        ...DEFAULT_VISIBILITY,
        ...(profile.publicVisibility ?? {}),
      },
      socialLinks: parseSocialLinks(profile.socialLinks),
    };
    setDesigner(seed);
    setDesignerSnapshot(seed);
    setDesignerHydrated(true);
  }

  // Per-section dirty detection. Three independent sections each save
  // through their OWN button so the user can change one block without
  // touching the others - feedback from Snad: "I want to just change my
  // designer profile, I don't want to scroll down to one global Save".
  const personalInfoDirty =
    !!user &&
    ((firstName.trim() || null) !== (user.firstName ?? null) ||
      (lastName.trim() || null) !== (user.lastName ?? null) ||
      (otherNames.trim() || null) !== (user.otherNames ?? null) ||
      (email.trim() || null) !== (user.email ?? null) ||
      (location?.city ?? null) !== (user.city ?? null) ||
      // A genuinely moved pin counts as dirty even if the city label is
      // unchanged (a nearby point can share a city but differ in
      // region/address/coords).
      locationPinMoved(location, user.locationLat, user.locationLng));

  const designerProfileDirty =
    designerHydrated &&
    (designer.displayName !== designerSnapshot.displayName ||
      designer.bio !== designerSnapshot.bio ||
      designer.pricingMin !== designerSnapshot.pricingMin ||
      designer.pricingMax !== designerSnapshot.pricingMax ||
      designer.isAcceptingOrders !== designerSnapshot.isAcceptingOrders ||
      designer.specializations.length !==
        designerSnapshot.specializations.length ||
      designer.specializations.some(
        (s) => !designerSnapshot.specializations.includes(s)
      ));

  const studioDirty =
    designerHydrated &&
    (designer.workshopName !== designerSnapshot.workshopName ||
      // Address-string change counts as dirty even if the user hasn't moved
      // the pin (e.g. they typed a search query). A fresh pin pick (non-zero
      // lat/lng) always counts as dirty.
      (designer.workshopLocation?.formattedAddress ?? null) !==
        (designerSnapshot.workshopLocation?.formattedAddress ?? null) ||
      isFreshLocationPick(designer.workshopLocation));

  const visibilityDirty =
    designerHydrated &&
    VISIBILITY_ROWS.some(
      ({ key }) => designer.visibility[key] !== designerSnapshot.visibility[key]
    );

  // Social links: compare the JSON shape directly. Backend normalizes on
  // save so a typed "@adwoa" vs the stored "adwoa" would otherwise look
  // dirty forever; the dirty flag is purely "user touched the form
  // since the last save" so deep-equality on the local shape is fine.
  const socialLinksDirty =
    designerHydrated &&
    JSON.stringify(designer.socialLinks) !==
      JSON.stringify(designerSnapshot.socialLinks);

  // Used only by the autosave-draft hook so refreshes don't lose typed work.
  const anyDirty =
    personalInfoDirty || designerProfileDirty || studioDirty || visibilityDirty;

  // "Saved · just now" affordances per section. Each section shows its own
  // confirmation for ~5s after a successful save; re-editing flips the
  // dirty flag so the affordance becomes contextually irrelevant.
  const SAVED_NOTICE_MS = 5000;
  const avatarRecentlySaved =
    avatarJustSavedAt !== null &&
    Date.now() - avatarJustSavedAt < SAVED_NOTICE_MS;
  const personalInfoRecentlySaved =
    !personalInfoDirty &&
    personalInfoJustSavedAt !== null &&
    Date.now() - personalInfoJustSavedAt < SAVED_NOTICE_MS;
  const designerProfileRecentlySaved =
    !designerProfileDirty &&
    designerProfileJustSavedAt !== null &&
    Date.now() - designerProfileJustSavedAt < SAVED_NOTICE_MS;
  const studioRecentlySaved =
    !studioDirty &&
    studioJustSavedAt !== null &&
    Date.now() - studioJustSavedAt < SAVED_NOTICE_MS;
  const visibilityRecentlySaved =
    !visibilityDirty &&
    visibilityJustSavedAt !== null &&
    Date.now() - visibilityJustSavedAt < SAVED_NOTICE_MS;
  const socialLinksRecentlySaved =
    !socialLinksDirty &&
    socialLinksJustSavedAt !== null &&
    Date.now() - socialLinksJustSavedAt < SAVED_NOTICE_MS;

  // Force a re-render once each "just saved" window expires so the affordance
  // disappears. Cheap setTimeouts - no polling loop.
  useEffect(() => {
    if (avatarJustSavedAt === null) return;
    const elapsed = Date.now() - avatarJustSavedAt;
    if (elapsed >= SAVED_NOTICE_MS) return;
    const id = window.setTimeout(
      () => setAvatarJustSavedAt(null),
      SAVED_NOTICE_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [avatarJustSavedAt]);

  useEffect(() => {
    if (personalInfoJustSavedAt === null) return;
    const elapsed = Date.now() - personalInfoJustSavedAt;
    if (elapsed >= SAVED_NOTICE_MS) return;
    const id = window.setTimeout(
      () => setPersonalInfoJustSavedAt(null),
      SAVED_NOTICE_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [personalInfoJustSavedAt]);

  useEffect(() => {
    if (designerProfileJustSavedAt === null) return;
    const elapsed = Date.now() - designerProfileJustSavedAt;
    if (elapsed >= SAVED_NOTICE_MS) return;
    const id = window.setTimeout(
      () => setDesignerProfileJustSavedAt(null),
      SAVED_NOTICE_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [designerProfileJustSavedAt]);

  useEffect(() => {
    if (studioJustSavedAt === null) return;
    const elapsed = Date.now() - studioJustSavedAt;
    if (elapsed >= SAVED_NOTICE_MS) return;
    const id = window.setTimeout(
      () => setStudioJustSavedAt(null),
      SAVED_NOTICE_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [studioJustSavedAt]);

  useEffect(() => {
    if (visibilityJustSavedAt === null) return;
    const elapsed = Date.now() - visibilityJustSavedAt;
    if (elapsed >= SAVED_NOTICE_MS) return;
    const id = window.setTimeout(
      () => setVisibilityJustSavedAt(null),
      SAVED_NOTICE_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [visibilityJustSavedAt]);

  useEffect(() => {
    if (socialLinksJustSavedAt === null) return;
    const elapsed = Date.now() - socialLinksJustSavedAt;
    if (elapsed >= SAVED_NOTICE_MS) return;
    const id = window.setTimeout(
      () => setSocialLinksJustSavedAt(null),
      SAVED_NOTICE_MS - elapsed
    );
    return () => window.clearTimeout(id);
  }, [socialLinksJustSavedAt]);

  // Autosave draft so a refresh / session expiry doesn't lose work
  // (per docs/journeys/05-failure-modes.md §1.1).
  const { restored: draftRestored, clear: clearDraft } = useAutosave(
    `nidlo:draft:profile:${user?.id ?? "anon"}`,
    { firstName, lastName, otherNames, email, location, designer },
    { enabled: anyDirty }
  );

  // One-shot toast prompt if a draft was saved from a prior session.
  useEffect(() => {
    if (!draftRestored || !user) return;
    const sameAccount =
      draftRestored.firstName === (user.firstName ?? "") &&
      draftRestored.lastName === (user.lastName ?? "") &&
      draftRestored.otherNames === (user.otherNames ?? "") &&
      draftRestored.email === (user.email ?? "") &&
      (draftRestored.location?.city ?? null) === (user.city ?? null);
    if (sameAccount) return;
    toast("Resume editing?", {
      description: "We saved your unsaved changes from last time.",
      action: {
        label: "Resume",
        onClick: () => {
          setFirstName(draftRestored.firstName);
          setLastName(draftRestored.lastName);
          setOtherNames(draftRestored.otherNames);
          setEmail(draftRestored.email ?? "");
          setLocation(draftRestored.location ?? null);
          if (draftRestored.designer) {
            setDesigner(draftRestored.designer);
          }
        },
      },
      duration: 10_000,
    });
  }, [draftRestored, user]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    // Reset input so picking the same file twice still fires onChange.
    e.target.value = "";

    const edited = await avatarEditor.openEditor(picked);
    if (!edited) return;

    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result as string);
    reader.readAsDataURL(edited);

    try {
      const { data } = await updateAvatar({ variables: { file: edited } });
      if (data?.updateAvatar) {
        setUser({ ...user!, avatarUrl: data.updateAvatar.avatarUrl });
        setAvatarJustSavedAt(Date.now());
        toast.success("Photo saved");
      }
    } catch {
      toast.error("Couldn't upload that photo. Try again.");
      setAvatarPreview(null);
    }
  };

  const MAX_PORTFOLIO = 20;
  const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const MAX_FILE_SIZE = 10 * 1024 * 1024;

  const currentImages: PortfolioImage[] = ownProfile?.portfolioImages ?? [];

  const uploadPortfolioFile = async (
    file: File
  ): Promise<{ ok: true } | { ok: false; reason: string }> => {
    try {
      const { data } = await addPortfolioImage({ variables: { file } });
      if (data?.addPortfolioImage) return { ok: true };
      return { ok: false, reason: "Server didn't return the updated profile." };
    } catch (err) {
      // S-13: never surface raw GraphQL / Apollo error strings to the user.
      // They contain SDL field names ("Cannot query field workshopName on
      // type DesignerProfile") that are alarming and useless to a designer.
      // Keep technical detail in dev console only.
      if (typeof console !== "undefined") {
        console.error("Portfolio upload failed:", err);
      }
      return {
        ok: false,
        reason:
          "Couldn't upload that photo. Try a different file, or refresh the page and try again.",
      };
    }
  };

  const handlePortfolioFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = MAX_PORTFOLIO - currentImages.length;
    const toUpload = Array.from(files).slice(0, remaining);
    if (toUpload.length === 0) {
      toast.error(`Maximum ${MAX_PORTFOLIO} images allowed`);
      return;
    }
    setPortfolioUploading(true);
    try {
      for (const file of toUpload) {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          setPortfolioFailed((prev) => [
            ...prev,
            {
              id: `${file.name}-${Date.now()}`,
              file,
              reason: "Only JPEG, PNG, and WebP are accepted.",
            },
          ]);
          continue;
        }
        if (file.size > MAX_FILE_SIZE) {
          setPortfolioFailed((prev) => [
            ...prev,
            {
              id: `${file.name}-${Date.now()}`,
              file,
              reason: "File exceeds the 10 MB limit.",
            },
          ]);
          continue;
        }
        const edited = await portfolioEditor.openEditor(file);
        if (edited === null) break;

        const result = await uploadPortfolioFile(edited);
        if (!result.ok) {
          setPortfolioFailed((prev) => [
            ...prev,
            {
              id: `${file.name}-${Date.now()}`,
              file: edited,
              reason: result.reason,
            },
          ]);
        }
      }
    } finally {
      setPortfolioUploading(false);
      if (portfolioInputRef.current) portfolioInputRef.current.value = "";
    }
  };

  const handlePortfolioRetry = async (entry: FailedUpload) => {
    const result = await uploadPortfolioFile(entry.file);
    if (result.ok) {
      setPortfolioFailed((prev) => prev.filter((f) => f.id !== entry.id));
    } else {
      setPortfolioFailed((prev) =>
        prev.map((f) =>
          f.id === entry.id ? { ...f, reason: result.reason } : f
        )
      );
    }
  };

  const handleRemovePortfolioImage = async (index: number) => {
    setRemovingIndex(index);
    try {
      await removePortfolioImage({ variables: { index } });
    } catch (err) {
      if (typeof console !== "undefined") {
        console.error("Portfolio remove failed:", err);
      }
      toast.error("Couldn't remove that photo. Try again.");
    } finally {
      setRemovingIndex(null);
    }
  };

  const toggleSpec = (slug: string) => {
    setDesigner((d) =>
      d.specializations.includes(slug)
        ? { ...d, specializations: d.specializations.filter((s) => s !== slug) }
        : { ...d, specializations: [...d.specializations, slug] }
    );
  };

  /** Save the Personal Information section only (calls updateMyInfo). */
  const handleSavePersonalInfo = async () => {
    if (!user || !personalInfoDirty) return;
    try {
      const input: Record<string, unknown> = {
        firstName: firstName.trim() || null,
        lastName: lastName.trim() || null,
        otherNames: otherNames.trim() || null,
        email: email.trim() || null,
      };
      if (location) {
        input.city = location.city;
        input.region = location.region;
        input.postalCode = location.postalCode;
        input.formattedAddress = location.formattedAddress;
        input.countryCode = location.countryCode;
        input.addressLine = location.addressLine;
        // Only forward lat/lng for fresh map picks (lat 0/0 means we
        // synthesised the LocationData from the stored city string).
        if (isFreshLocationPick(location)) {
          input.locationLat = location.lat;
          input.locationLng = location.lng;
        }
      }
      await updateMyInfo({ variables: { input } });
      setUser({
        ...user,
        firstName: firstName.trim() || null,
        lastName: lastName.trim() || null,
        otherNames: otherNames.trim() || null,
        email: email.trim() || null,
        // Mirror the full saved location into the store, not just city.
        // Otherwise a same-session revisit to /profile/edit re-hydrates
        // from stale region/pin/address - the exact "saved it but the
        // map is blank again" complaint, just one navigation later.
        city: location?.city ?? user.city,
        region: location ? location.region : user.region,
        countryCode: location ? location.countryCode : user.countryCode,
        postalCode: location ? location.postalCode : user.postalCode,
        addressLine: location ? location.addressLine : user.addressLine,
        formattedAddress: location
          ? location.formattedAddress
          : user.formattedAddress,
        locationLat:
          location && isFreshLocationPick(location)
            ? location.lat
            : user.locationLat,
        locationLng:
          location && isFreshLocationPick(location)
            ? location.lng
            : user.locationLng,
      });
      // Clear only the personal-info portion of the autosave draft by
      // re-running the autosave with current state once dirty has cleared.
      clearDraft();
      setPersonalInfoJustSavedAt(Date.now());
      toast.success("Personal info saved");
    } catch (err) {
      if (typeof console !== "undefined") {
        console.error("Save personal info failed:", err);
      }
      toast.error("Couldn't save your personal info. Try again.");
    }
  };

  /** Save the Designer Profile section (shop details, NOT studio fields). */
  const handleSaveDesignerProfile = async () => {
    if (!user || !user.isDesigner || !designerProfileDirty) return;
    const min = parsePricing(designer.pricingMin);
    const max = parsePricing(designer.pricingMax);
    if (min !== null && max !== null && min > max) {
      toast.error("Minimum price must be less than or equal to maximum");
      return;
    }
    try {
      await updateProfile({
        variables: {
          input: {
            displayName: designer.displayName.trim() || null,
            bio: designer.bio.trim() || null,
            specializations: designer.specializations,
            pricingMin: min,
            pricingMax: max,
            isAcceptingOrders: designer.isAcceptingOrders,
          },
        },
      });
      // Snapshot only the profile slice of designer state - leave the
      // workshop fields untouched so a pending studio edit isn't silently
      // marked clean by this save.
      setDesignerSnapshot((prev) => ({
        ...prev,
        displayName: designer.displayName,
        bio: designer.bio,
        specializations: designer.specializations,
        pricingMin: designer.pricingMin,
        pricingMax: designer.pricingMax,
        isAcceptingOrders: designer.isAcceptingOrders,
      }));
      clearDraft();
      setDesignerProfileJustSavedAt(Date.now());
      toast.success("Designer profile saved");
    } catch (err) {
      if (typeof console !== "undefined") {
        console.error("Save designer profile failed:", err);
      }
      toast.error("Couldn't save your designer profile. Try again.");
    }
  };

  /** Save the Studio Location section only (workshop_* fields). */
  const handleSaveStudio = async () => {
    if (!user || !user.isDesigner || !studioDirty) return;
    try {
      const input: Record<string, unknown> = {
        workshopName: designer.workshopName.trim() || null,
      };
      if (designer.workshopLocation) {
        input.workshopAddress =
          designer.workshopLocation.formattedAddress || null;
        if (isFreshLocationPick(designer.workshopLocation)) {
          input.workshopLat = designer.workshopLocation.lat;
          input.workshopLng = designer.workshopLocation.lng;
        }
      } else {
        // User cleared the studio - null everything so search stops using it.
        input.workshopAddress = null;
        input.workshopLat = null;
        input.workshopLng = null;
      }
      await updateProfile({ variables: { input } });
      setDesignerSnapshot((prev) => ({
        ...prev,
        workshopName: designer.workshopName,
        workshopLocation: designer.workshopLocation,
      }));
      clearDraft();
      setStudioJustSavedAt(Date.now());
      toast.success("Studio location saved");
    } catch (err) {
      if (typeof console !== "undefined") {
        console.error("Save studio location failed:", err);
      }
      toast.error("Couldn't save your studio location. Try again.");
    }
  };

  /** Save the public-visibility toggles (publicVisibility map only). */
  const handleSaveVisibility = async () => {
    if (!user || !user.isDesigner || !visibilityDirty) return;
    try {
      await updateProfile({
        variables: { input: { publicVisibility: designer.visibility } },
      });
      setDesignerSnapshot((prev) => ({
        ...prev,
        visibility: designer.visibility,
      }));
      clearDraft();
      setVisibilityJustSavedAt(Date.now());
      toast.success("Visibility settings saved");
    } catch (err) {
      if (typeof console !== "undefined") {
        console.error("Save visibility failed:", err);
      }
      toast.error("Couldn't save your visibility settings. Try again.");
    }
  };

  /** Save the social-links map (handles + per-link public flag). */
  const handleSaveSocialLinks = async () => {
    if (!user || !user.isDesigner || !socialLinksDirty) return;
    try {
      await updateProfile({
        variables: { input: { socialLinks: designer.socialLinks } },
      });
      setDesignerSnapshot((prev) => ({
        ...prev,
        socialLinks: designer.socialLinks,
      }));
      clearDraft();
      setSocialLinksJustSavedAt(Date.now());
      toast.success("Social links saved");
    } catch (err) {
      if (typeof console !== "undefined") {
        console.error("Save social links failed:", err);
      }
      toast.error("Couldn't save your social links. Try again.");
    }
  };

  if (!isReady || !user) {
    return (
      <AppShell>
        <div className="mx-auto max-w-lg space-y-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </AppShell>
    );
  }

  const displayAvatar = avatarPreview ?? user.avatarUrl;

  return (
    <AppShell>
      <div className="mx-auto max-w-lg space-y-7">
        <div>
          <Link
            href="/profile"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to profile
          </Link>
          <header data-tour-id="profileEdit.header" className="mt-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Account
            </p>
            <h1 className="text-display mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
              Edit profile
            </h1>
          </header>
        </div>

        {/* Avatar */}
        <GlassCard
          data-tour-id="profileEdit.avatar"
          variant="solid"
          className="flex flex-col items-center gap-4 p-6"
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingAvatar}
            aria-label={uploadingAvatar ? "Uploading avatar" : "Change avatar"}
            className="group bg-secondary ring-background relative size-28 overflow-hidden rounded-full shadow-(--shadow-2) ring-2 transition-shadow hover:shadow-(--shadow-glow) disabled:cursor-wait"
          >
            {displayAvatar ? (
              // FileReader data URL preview is unoptimisable by next/image.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayAvatar}
                alt="Avatar"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <User className="text-muted-foreground h-12 w-12" aria-hidden />
              </div>
            )}
            {uploadingAvatar ? (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm"
              >
                <Loader2 className="h-7 w-7 animate-spin text-white" />
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Camera className="h-7 w-7 text-white" aria-hidden />
              </div>
            )}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            aria-label="Upload avatar image"
            className="hidden"
            onChange={handleAvatarChange}
          />
          <p
            className={cn(
              "text-xs",
              avatarRecentlySaved
                ? "text-status-success font-medium"
                : "text-muted-foreground"
            )}
          >
            {avatarCaption(uploadingAvatar, avatarRecentlySaved)}
          </p>
        </GlassCard>

        {/* Account basics */}
        <section data-tour-id="profileEdit.identity">
          <header className="mb-4">
            <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
              Identity
            </p>
            <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Personal information
            </h2>
            <p className="text-muted-foreground mt-1 text-xs">
              Your private contact + delivery address. Saves with the button at
              the bottom of this section.
            </p>
          </header>
          <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName" className="text-sm">
                  First name <span className="text-status-error">*</span>
                </Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Adwoa"
                  className="h-11"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-sm">
                  Last name <span className="text-status-error">*</span>
                </Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Mensah"
                  className="h-11"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="otherNames" className="text-sm">
                Other names{" "}
                <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="otherNames"
                value={otherNames}
                onChange={(e) => setOtherNames(e.target.value)}
                placeholder="Middle name or other names"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm">
                Email{" "}
                <span className="text-muted-foreground">
                  (optional · for receipts &amp; order updates)
                </span>
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <LocationPicker
                value={location}
                onChange={setLocation}
                label="Your delivery / home area"
                placeholder="Search your area, neighbourhood, or city"
                showMap
                mapHeight="220px"
              />
            </div>

            <SectionSaveBar
              label="Save personal info"
              dirty={personalInfoDirty}
              saving={savingInfo}
              recentlySaved={personalInfoRecentlySaved}
              onSave={handleSavePersonalInfo}
            />
          </GlassCard>
        </section>

        {/* Owner-profile load failed (network / half-deployed backend).
            Surface a retry instead of letting every designer section
            render blank - a blank form reads as catastrophic data loss
            to the designer when their data is actually safe server-side. */}
        {user.isDesigner && designerError && !designerHydrated && (
          <GlassCard
            variant="solid"
            className="border-status-error/30 space-y-3 p-5 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="text-status-error mt-0.5 h-5 w-5 shrink-0"
                aria-hidden
              />
              <div>
                <p className="text-display text-base font-semibold tracking-tight">
                  Couldn&apos;t load your designer profile
                </p>
                <p className="text-muted-foreground mt-1 text-sm">
                  Your saved details are safe - this is just a loading hiccup.
                  Try again.
                </p>
              </div>
            </div>
            <Button
              variant="luxe-outline"
              size="sm"
              onClick={() => void refetchDesigner()}
              loading={designerLoading}
              loadingLabel="Retrying..."
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              Retry
            </Button>
          </GlassCard>
        )}

        {/* Designer profile */}
        {user.isDesigner && (
          <section>
            <header className="mb-4">
              <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
                Shop
              </p>
              <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                <span className="inline-flex items-center gap-2">
                  <Scissors className="text-copper h-5 w-5" aria-hidden />
                  Designer profile
                </span>
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                What clients see on your public profile. Saves with the button
                at the bottom of this section.
              </p>
            </header>
            <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
              {designerLoading && !designerHydrated ? (
                <div className="space-y-4">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="displayName" className="text-sm">
                      Shop name
                    </Label>
                    <Input
                      id="displayName"
                      value={designer.displayName}
                      onChange={(e) =>
                        setDesigner((d) => ({
                          ...d,
                          displayName: e.target.value,
                        }))
                      }
                      placeholder="Adwoa Couture"
                      className="h-11"
                    />
                    <p className="text-muted-foreground text-xs">
                      Public business name. Used in your shareable profile link.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio" className="text-sm">
                      Bio
                    </Label>
                    <Textarea
                      id="bio"
                      value={designer.bio}
                      onChange={(e) =>
                        setDesigner((d) => ({ ...d, bio: e.target.value }))
                      }
                      placeholder="Tell clients about your craft, signature styles, turnaround times..."
                      maxLength={500}
                      rows={4}
                      className="min-h-24"
                    />
                    <p className="text-muted-foreground text-right text-xs">
                      {designer.bio.length}/500
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Specializations</Label>
                    <p className="text-muted-foreground text-xs">
                      Clients filter by these. Pick everything you actively
                      make.
                    </p>
                    {specsLoading ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <Skeleton key={i} className="h-9 w-24 rounded-full" />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {allSpecs.map((spec) => {
                          const selected = designer.specializations.includes(
                            spec.slug
                          );
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              onClick={() => toggleSpec(spec.slug)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200",
                                selected
                                  ? "bg-foreground text-background hover:bg-foreground/85"
                                  : "border-border bg-card hover:border-foreground/30 border hover:-translate-y-0.5 hover:shadow-(--shadow-1)"
                              )}
                              aria-pressed={selected ? "true" : "false"}
                            >
                              {selected ? (
                                <X className="h-3 w-3" aria-hidden />
                              ) : (
                                <Plus
                                  className="text-copper h-3 w-3"
                                  aria-hidden
                                />
                              )}
                              {spec.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Typical price range (GHS)</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        placeholder="Min"
                        value={designer.pricingMin}
                        onChange={(e) =>
                          setDesigner((d) => ({
                            ...d,
                            pricingMin: e.target.value,
                          }))
                        }
                        className="h-11"
                        aria-label="Minimum price in GHS"
                      />
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        placeholder="Max"
                        value={designer.pricingMax}
                        onChange={(e) =>
                          setDesigner((d) => ({
                            ...d,
                            pricingMax: e.target.value,
                          }))
                        }
                        className="h-11"
                        aria-label="Maximum price in GHS"
                      />
                    </div>
                    <p className="text-muted-foreground text-xs">
                      A rough guide. Final quotes are still per-order.
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 rounded-xl border border-dashed p-3.5">
                    <div className="min-w-0 flex-1">
                      <Label
                        htmlFor="isAcceptingOrders"
                        className="cursor-pointer text-sm font-medium"
                      >
                        Accepting new orders
                      </Label>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        Switch off when you&apos;re fully booked. Your profile
                        stays visible.
                      </p>
                    </div>
                    <Switch
                      id="isAcceptingOrders"
                      checked={designer.isAcceptingOrders}
                      onCheckedChange={(checked) =>
                        setDesigner((d) => ({
                          ...d,
                          isAcceptingOrders: checked,
                        }))
                      }
                    />
                  </div>

                  <SectionSaveBar
                    label="Save designer profile"
                    dirty={designerProfileDirty}
                    saving={savingProfile && designerProfileDirty}
                    recentlySaved={designerProfileRecentlySaved}
                    onSave={handleSaveDesignerProfile}
                  />
                </>
              )}
            </GlassCard>
          </section>
        )}

        {/* Studio / workshop location - designer only. Distinct from
            Personal information above: this is the shopfront clients use
            to find the designer; it's PUBLIC and feeds "designers near me"
            search. The personal-location field above is private. */}
        {user.isDesigner && (
          <section>
            <header className="mb-4">
              <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
                Studio
              </p>
              <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                <span className="inline-flex items-center gap-2">
                  <MapPin className="text-copper h-5 w-5" aria-hidden />
                  Studio location
                </span>
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Where clients find your shop. Used by &ldquo;designers near
                me&rdquo; - keep it accurate, leave personal address private
                above.
              </p>
            </header>
            <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
              {designerLoading && !designerHydrated ? (
                <div className="space-y-4">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-56 w-full" />
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="workshopName" className="text-sm">
                      Studio name{" "}
                      <span className="text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="workshopName"
                      value={designer.workshopName}
                      onChange={(e) =>
                        setDesigner((d) => ({
                          ...d,
                          workshopName: e.target.value,
                        }))
                      }
                      placeholder="e.g. Adwoa Atelier · Osu"
                      className="h-11"
                    />
                    <p className="text-muted-foreground text-xs">
                      Shown on your public profile near your address.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <LocationPicker
                      value={designer.workshopLocation}
                      onChange={(loc) =>
                        setDesigner((d) => ({ ...d, workshopLocation: loc }))
                      }
                      label="Studio address"
                      placeholder="Search shop address, area, or landmark"
                      showMap
                      mapHeight="220px"
                    />
                  </div>

                  <SectionSaveBar
                    label="Save studio location"
                    dirty={studioDirty}
                    saving={savingProfile && studioDirty}
                    recentlySaved={studioRecentlySaved}
                    onSave={handleSaveStudio}
                  />
                </>
              )}
            </GlassCard>
          </section>
        )}

        {/* What clients can see - per-section public-visibility toggles.
            Backend enforces these for non-owners; this is the control
            surface. Privacy-first: studio name/address is off until the
            designer opts in. */}
        {user.isDesigner && (
          <section>
            <header className="mb-4">
              <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
                Privacy
              </p>
              <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                What clients can see
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                You decide what shows on your public profile. Your phone and
                email are never shown publicly. Turn anything off and visitors
                simply won&apos;t see that section.
              </p>
            </header>
            <GlassCard variant="solid" className="space-y-1 p-5 sm:p-6">
              {designerLoading && !designerHydrated ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : (
                <>
                  {VISIBILITY_ROWS.map(({ key, label, description }) => (
                    <div
                      key={key}
                      className="border-border/60 flex items-start justify-between gap-4 border-b py-3.5 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <Label
                          htmlFor={`vis-${key}`}
                          className="text-sm font-medium"
                        >
                          {label}
                        </Label>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          {description}
                        </p>
                      </div>
                      <Switch
                        id={`vis-${key}`}
                        checked={designer.visibility[key]}
                        onCheckedChange={(checked) =>
                          setDesigner((d) => ({
                            ...d,
                            visibility: { ...d.visibility, [key]: checked },
                          }))
                        }
                        aria-label={`Show ${label} on your public profile`}
                      />
                    </div>
                  ))}

                  <SectionSaveBar
                    label="Save visibility"
                    dirty={visibilityDirty}
                    saving={savingProfile && visibilityDirty}
                    recentlySaved={visibilityRecentlySaved}
                    onSave={handleSaveVisibility}
                  />
                </>
              )}
            </GlassCard>
          </section>
        )}

        {/* Social links - off-platform handles. Per-link public toggle
            controls what shows on the shared profile; backend scrubs the
            private ones for non-owners so the FE is just convenience. */}
        {user.isDesigner && (
          <section>
            <header className="mb-4">
              <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
                Off platform
              </p>
              <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                Where to find you online
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Optional. Add any platform you want clients to see and flip its
                switch to Public when you&apos;re ready to share.
              </p>
            </header>
            <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
              {designerLoading && !designerHydrated ? (
                <div className="space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : (
                <>
                  <SocialLinksEditor
                    value={designer.socialLinks}
                    onChange={(next) =>
                      setDesigner((d) => ({ ...d, socialLinks: next }))
                    }
                  />
                  <SectionSaveBar
                    label="Save links"
                    dirty={socialLinksDirty}
                    saving={savingProfile && socialLinksDirty}
                    recentlySaved={socialLinksRecentlySaved}
                    onSave={handleSaveSocialLinks}
                  />
                </>
              )}
            </GlassCard>
          </section>
        )}

        {/* Portfolio */}
        {user.isDesigner && (
          <section>
            <header className="mb-4">
              <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
                Portfolio
              </p>
              <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                Your work
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                3+ photos unlock search visibility and get 5× more inquiries.{" "}
                <span className="font-medium">Each photo saves on upload.</span>
              </p>
            </header>
            <GlassCard variant="solid" className="space-y-5 p-5 sm:p-6">
              {/* Counter */}
              <p className="text-sm">
                <span className="font-semibold tabular-nums">
                  {currentImages.length}
                </span>
                <span className="text-muted-foreground">
                  /{MAX_PORTFOLIO} uploaded
                  {currentImages.length < 3 && (
                    <>
                      {" "}
                      ·{" "}
                      <span className="text-copper font-medium">
                        {3 - currentImages.length} more needed
                      </span>
                    </>
                  )}
                </span>
              </p>

              {/* Existing images */}
              {currentImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {currentImages.map((img, i) => (
                    <div
                      key={img.public_id ?? i}
                      className="ring-border relative aspect-square overflow-hidden rounded-xl ring-1"
                    >
                      <button
                        type="button"
                        onClick={() => setPortfolioLightboxIndex(i)}
                        aria-label={`View portfolio image ${i + 1}`}
                        className="focus-visible:ring-ring absolute inset-0 z-0 focus:outline-none focus-visible:ring-2"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.thumbnail_url ?? img.url}
                          alt={img.caption ?? `Portfolio ${i + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemovePortfolioImage(i)}
                        disabled={removingIndex === i || removingImage}
                        aria-label={`Remove portfolio image ${i + 1}`}
                        className="absolute top-1.5 right-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-opacity hover:bg-black/80 disabled:cursor-wait"
                      >
                        {removingIndex === i ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" aria-hidden />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <ImageLightbox
                images={currentImages.map((img) => ({
                  url: img.url,
                  caption: img.caption,
                }))}
                index={portfolioLightboxIndex}
                onIndexChange={setPortfolioLightboxIndex}
                onClose={() => setPortfolioLightboxIndex(null)}
              />

              {/* Upload zone */}
              {currentImages.length < MAX_PORTFOLIO && (
                <div
                  onDrop={(e) => {
                    e.preventDefault();
                    setPortfolioDragOver(false);
                    void handlePortfolioFiles(e.dataTransfer.files);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setPortfolioDragOver(true);
                  }}
                  onDragLeave={() => setPortfolioDragOver(false)}
                  className={cn(
                    "relative rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200",
                    portfolioDragOver
                      ? "border-copper bg-copper/5"
                      : "border-border hover:border-foreground/30 hover:bg-card/40"
                  )}
                >
                  <span className="bg-secondary text-foreground mx-auto flex size-12 items-center justify-center rounded-2xl">
                    <Upload className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="mt-3 text-sm font-medium">
                    Drag &amp; drop, or pick from your device
                  </p>
                  <Button
                    type="button"
                    variant="luxe-outline"
                    size="sm"
                    className="mt-3"
                    loading={portfolioUploading}
                    loadingLabel="Uploading..."
                    onClick={() => portfolioInputRef.current?.click()}
                  >
                    <ImagePlus className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    Add photos
                  </Button>
                  <input
                    ref={portfolioInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    aria-label="Upload portfolio images"
                    onChange={(e) => void handlePortfolioFiles(e.target.files)}
                  />
                  <p className="text-muted-foreground mt-2 text-xs">
                    JPEG, PNG, or WebP · max 10 MB each
                  </p>
                </div>
              )}

              {/* Failed uploads */}
              {portfolioFailed.length > 0 && (
                <div className="space-y-2">
                  <p className="text-status-error-fg text-sm font-medium">
                    {portfolioFailed.length} upload
                    {portfolioFailed.length === 1 ? "" : "s"} failed
                  </p>
                  <ul className="space-y-2">
                    {portfolioFailed.map((entry) => (
                      <li
                        key={entry.id}
                        className="border-status-error-soft bg-status-error-soft/40 flex items-center gap-3 rounded-2xl border p-3"
                      >
                        <AlertCircle className="text-status-error h-4 w-4 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {entry.file.name}
                          </p>
                          <p className="text-status-error-fg text-xs">
                            {entry.reason}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handlePortfolioRetry(entry)}
                        >
                          <RefreshCw className="mr-1 h-3 w-3" aria-hidden />
                          Retry
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Dismiss ${entry.file.name}`}
                          onClick={() =>
                            setPortfolioFailed((prev) =>
                              prev.filter((f) => f.id !== entry.id)
                            )
                          }
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </GlassCard>
          </section>
        )}

        {/* Completeness indicator (designer only) */}
        {user.isDesigner && designerHydrated && (
          <section>
            <header className="mb-4">
              <p className="text-copper text-[11px] font-semibold tracking-[0.18em] uppercase">
                Visibility
              </p>
              <h2 className="text-display mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                Profile completeness
              </h2>
            </header>
            <GlassCard variant="solid" className="space-y-4 p-5 sm:p-6">
              {(() => {
                const score = ownProfile?.profileCompleteness ?? 0;
                const profile = ownProfile;
                const u = user;
                return (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {score >= 70
                          ? "You appear in search"
                          : "Complete to unlock search"}
                      </span>
                      <span
                        className={cn(
                          "text-sm font-semibold tabular-nums",
                          score >= 70 ? "text-status-success" : "text-copper"
                        )}
                      >
                        {score}%
                      </span>
                    </div>
                    <ProgressTrack
                      score={score}
                      label={`Profile ${score}% complete`}
                    />
                    <ul className="space-y-2 text-sm">
                      {[
                        {
                          done: !!u.avatarUrl,
                          label: "Profile photo",
                          pts: 10,
                        },
                        { done: !!profile?.bio, label: "Bio", pts: 15 },
                        {
                          done: (profile?.portfolioImages?.length ?? 0) >= 3,
                          label: "3+ portfolio photos",
                          pts: 25,
                        },
                        {
                          done: (profile?.specializations?.length ?? 0) > 0,
                          label: "Specializations",
                          pts: 15,
                        },
                        {
                          done: !!profile?.pricingMin && !!profile?.pricingMax,
                          label: "Pricing range",
                          pts: 15,
                        },
                        { done: !!u.city, label: "Location", pts: 10 },
                        {
                          done: (profile?.ordersCompleted ?? 0) > 0,
                          label: "First order completed",
                          pts: 10,
                        },
                      ].map(({ done, label, pts }) => (
                        <li
                          key={label}
                          className={cn(
                            "flex items-center gap-2",
                            done ? "text-foreground" : "text-muted-foreground"
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                              done
                                ? "bg-status-success/15 text-status-success"
                                : "bg-border text-muted-foreground"
                            )}
                            aria-hidden
                          >
                            {done ? "✓" : "·"}
                          </span>
                          <span className="flex-1">{label}</span>
                          <span className="text-muted-foreground tabular-nums">
                            +{pts}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                );
              })()}
            </GlassCard>
          </section>
        )}

        {/* No global Save button: each section above commits its own
            changes. This is just the exit ramp once the user is done. */}
        <div className="flex flex-col items-center gap-3 pt-2 pb-6">
          {user?.isDesigner && publicSlug && (
            <Link
              href={`/designer/${publicSlug}`}
              className="text-copper text-sm font-medium underline-offset-4 hover:underline"
            >
              View my public profile →
            </Link>
          )}
          <Link
            href="/profile"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Done - back to profile
          </Link>
        </div>
      </div>

      <ImageEditor
        file={avatarEditor.state.file}
        onConfirm={avatarEditor.onConfirm}
        onSkip={avatarEditor.onSkip}
        onCancel={avatarEditor.onCancel}
      />
      <ImageEditor
        file={portfolioEditor.state.file}
        onConfirm={portfolioEditor.onConfirm}
        onSkip={portfolioEditor.onSkip}
        onCancel={portfolioEditor.onCancel}
      />
    </AppShell>
  );
}

/**
 * Inline Save bar that sits at the bottom of an editable section.
 * Shows three states:
 *   - dirty  → enabled button labeled with `label` (e.g. "Save personal info")
 *   - saving → button shows a spinner + "Saving..."
 *   - just-saved → muted green check + "Saved · just now"
 *   - idle  → button disabled with "All saved"
 */
function SectionSaveBar({
  label,
  dirty,
  saving,
  recentlySaved,
  onSave,
}: {
  label: string;
  dirty: boolean;
  saving: boolean;
  recentlySaved: boolean;
  onSave: () => void | Promise<void>;
}) {
  return (
    <div className="border-border/60 -mx-5 -mb-5 flex items-center justify-between gap-3 border-t bg-transparent px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6">
      <p
        className={cn(
          "text-xs",
          recentlySaved
            ? "text-status-success font-medium"
            : "text-muted-foreground"
        )}
      >
        {saveBarStatus({ saving, recentlySaved, dirty })}
      </p>
      <Button
        variant="luxe"
        size="sm"
        disabled={!dirty || saving}
        loading={saving}
        loadingLabel="Saving..."
        onClick={() => void onSave()}
        aria-label={label}
      >
        {dirty ? (
          <>
            <Check className="h-4 w-4" aria-hidden />
            {label}
          </>
        ) : (
          <>
            <Check className="h-4 w-4" aria-hidden />
            Saved
          </>
        )}
      </Button>
    </div>
  );
}

/** Caption shown under the avatar - flat lookup avoids nested ternaries. */
function avatarCaption(uploading: boolean, recentlySaved: boolean): string {
  if (uploading) return "Uploading...";
  if (recentlySaved) return "Saved · just now";
  return "Tap photo to change · saves automatically";
}

/** Status line shown on the left side of a SectionSaveBar. */
function saveBarStatus({
  saving,
  recentlySaved,
  dirty,
}: {
  saving: boolean;
  recentlySaved: boolean;
  dirty: boolean;
}): string {
  if (saving) return "Saving...";
  if (recentlySaved) return "Saved · just now";
  if (dirty) return "You have unsaved changes";
  return "All saved";
}

/**
 * Semantic progress bar built on the native `<progress>` element. We can't
 * drive the fill colour or rounding through the default browser styling,
 * so the visible track is a sibling div whose width is set via a CSS
 * custom property (no inline %-width - keeps SonarLint quiet about
 * "inline styles should be in CSS"). The actual `<progress>` is visually
 * hidden but exposed to AT, so screen readers announce the percentage
 * without us having to assemble aria-valuenow/min/max manually.
 */
function ProgressTrack({ score, label }: { score: number; label: string }) {
  const pct = Math.min(Math.max(score, 0), 100);
  return (
    <div
      className="bg-border h-2 w-full overflow-hidden rounded-full"
      // CSS custom property carries the dynamic width into the child rule.
      // Tailwind picks it up via the arbitrary-value `w-[var(--pct)]`.
      style={{ "--pct": `${pct}%` } as React.CSSProperties}
    >
      <progress value={pct} max={100} aria-label={label} className="sr-only">
        {pct}%
      </progress>
      <div
        aria-hidden
        className={cn(
          "h-full w-[var(--pct)] rounded-full transition-all duration-500",
          score >= 70 ? "bg-status-success" : "bg-copper"
        )}
      />
    </div>
  );
}

/**
 * GHS-decimal input → pesewas integer for the API. Empty input becomes
 * null so the backend can clear the field; non-numeric stays null.
 */
function parsePricing(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}
