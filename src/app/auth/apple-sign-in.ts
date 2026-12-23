const APPLE_SDK_URL =
  "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

/**
 * Opens Apple's sign-in popup and returns the identity token, or null when
 * the user closed the popup. Loads Apple's script on first use only.
 *
 * @throws Error when Apple sign-in isn't configured or the popup fails.
 */
export async function requestAppleIdToken(
  clientId: string | undefined
): Promise<string | null> {
  if (!clientId) {
    throw new Error("apple_not_configured");
  }

  if (!window.AppleID) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = APPLE_SDK_URL;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("apple_sdk_failed"));
      document.head.appendChild(script);
    });
  }

  window.AppleID!.auth.init({
    clientId,
    scope: "name email",
    redirectURI: window.location.origin,
    usePopup: true,
  });

  try {
    const response = await window.AppleID!.auth.signIn();
    return response.authorization.id_token;
  } catch (error) {
    const reason =
      error && typeof error === "object" && "error" in error
        ? String((error as { error: unknown }).error)
        : error instanceof Error
          ? error.message
          : "";
    if (
      reason === "popup_closed_by_user" ||
      reason === "user_cancelled_authorize"
    ) {
      return null;
    }
    throw error;
  }
}
