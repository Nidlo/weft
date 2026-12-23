import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/graphql/client", () => ({ apolloClient: { query: vi.fn() } }));

import { meToAuthUser } from "./auth-user";
import type { GqlUser } from "@/types/graphql";

const me: GqlUser = {
  id: "u1",
  firstName: "Yaa",
  lastName: "Mensah",
  otherNames: null,
  fullName: "Yaa Mensah",
  heightCm: 165,
  phone: null,
  email: "yaa@example.test",
  avatarUrl: null,
  city: "Accra",
  region: "Greater Accra",
  countryCode: "GH",
  locationLat: null,
  locationLng: null,
  addressLine: null,
  postalCode: null,
  formattedAddress: null,
  isVerified: true,
  isDesigner: true,
  isOnboarded: true,
  hasVerifiedWalletAccount: false,
  termsAcceptedVersion: "2026-05-03",
  tourProgress: null,
  isImpersonated: true,
  impersonatorEmail: "admin@nidlo.test",
};

const profile = {
  slug: "yaa-mensah",
  profileViewsCount: 3,
  profileViewsThisWeek: 1,
  ratingAvg: 4.5,
  totalReviews: 2,
  profileCompleteness: 80,
  profileCompletenessChecklist: null,
};

describe("meToAuthUser", () => {
  it("keeps the fields the banner, terms dialog and dashboard read", () => {
    const user = meToAuthUser({ ...me, designerProfile: profile });

    expect(user.isImpersonated).toBe(true);
    expect(user.impersonatorEmail).toBe("admin@nidlo.test");
    expect(user.termsAcceptedVersion).toBe("2026-05-03");
    expect(user.designerProfile?.slug).toBe("yaa-mensah");
    expect(user.phone).toBe("");
  });

  it("keeps known values when a sign-in payload did not select them", () => {
    const previous = meToAuthUser({ ...me, designerProfile: profile });
    const signInPayload: GqlUser = {
      ...me,
      isImpersonated: undefined,
      impersonatorEmail: undefined,
    };

    const user = meToAuthUser(signInPayload, previous);

    expect(user.isImpersonated).toBe(true);
    expect(user.designerProfile?.slug).toBe("yaa-mensah");
  });

  it("defaults impersonation off for a fresh sign-in", () => {
    const user = meToAuthUser({
      ...me,
      isImpersonated: undefined,
      impersonatorEmail: undefined,
    });

    expect(user.isImpersonated).toBe(false);
    expect(user.impersonatorEmail).toBeNull();
    expect(user.designerProfile).toBeNull();
  });

  it("copies the feature switches and keeps them when a payload did not select them", () => {
    const previous = meToAuthUser({ ...me, features: ["account_switcher"] });
    expect(previous.features).toEqual(["account_switcher"]);

    expect(meToAuthUser(me, previous).features).toEqual(["account_switcher"]);
    expect(meToAuthUser({ ...me, features: [] }, previous).features).toEqual(
      []
    );
  });
});
