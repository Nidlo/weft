import { describe, it, expect, beforeEach } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";

import { Feature } from "./feature";
import { useFeature } from "@/lib/features";
import { useAuthStore, type User } from "@/lib/stores/auth";

const user: User = {
  id: "u1",
  firstName: "Yaa",
  lastName: "Mensah",
  fullName: "Yaa Mensah",
  phone: "+233244555111",
  email: "yaa@example.com",
  avatarUrl: null,
  city: "Accra",
  isDesigner: false,
  isOnboarded: true,
};

function signIn(features?: string[]) {
  useAuthStore.setState({
    user: { ...user, features },
    isAuthenticated: true,
    isLoading: false,
    _hasHydrated: true,
  });
}

describe("useFeature", () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      _hasHydrated: true,
    });
  });

  it("is off when no one is signed in", () => {
    const { result } = renderHook(() => useFeature("account_switcher"));
    expect(result.current).toBe(false);
  });

  it("is off until the Me query has loaded the switches", () => {
    signIn(undefined);
    const { result } = renderHook(() => useFeature("account_switcher"));
    expect(result.current).toBe(false);
  });

  it("follows the switches loaded for the user", () => {
    signIn([]);
    const { result } = renderHook(() => useFeature("account_switcher"));
    expect(result.current).toBe(false);

    act(() => signIn(["account_switcher"]));
    expect(result.current).toBe(true);
  });
});

describe("Feature", () => {
  it("hides its children while the feature is off", () => {
    signIn(["ateliers"]);
    render(<Feature name="account_switcher">Switch account</Feature>);
    expect(screen.queryByText("Switch account")).toBeNull();
  });

  it("shows its children once the feature is on", () => {
    signIn(["account_switcher"]);
    render(<Feature name="account_switcher">Switch account</Feature>);
    expect(screen.getByText("Switch account")).toBeTruthy();
  });
});
