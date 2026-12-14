import { test as setup, expect } from "@playwright/test";
import { API_URL } from "../helpers/auth";

setup("reset warp's rate-limit counters", async ({ request }) => {
  const response = await request.post(`${API_URL}/__testing/reset`);
  expect(response.status(), await response.text()).toBe(204);
});
