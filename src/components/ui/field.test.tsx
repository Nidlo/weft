import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { Field } from "./field";
import { Input } from "./input";

describe("Field", () => {
  it("labels the control and marks optional fields", () => {
    render(
      <Field htmlFor="email" label="Email">
        <Input />
      </Field>
    );
    expect(screen.getByLabelText("Email")).toHaveAttribute("id", "email");
    expect(screen.getByText("Optional")).toBeInTheDocument();
  });

  it("marks required fields as mandatory", () => {
    render(
      <Field htmlFor="email" label="Email" required>
        <Input />
      </Field>
    );
    expect(screen.getByText("Mandatory")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-required",
      "true"
    );
  });

  it("links hint text to the control", () => {
    render(
      <Field htmlFor="bio" label="Bio" hint="Up to 500 characters">
        <Input />
      </Field>
    );
    expect(screen.getByLabelText("Bio")).toHaveAccessibleDescription(
      "Up to 500 characters"
    );
  });

  it("renders the error state with the message described by the control", () => {
    render(
      <Field htmlFor="email" label="Email" error="Enter a valid email">
        <Input />
      </Field>
    );
    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email");
    expect(input.className).toContain("pr-10");
  });

  it("shows the success state only when there is no error", () => {
    const { rerender } = render(
      <Field htmlFor="phone" label="Phone" valid>
        <Input />
      </Field>
    );
    expect(screen.getByLabelText("Phone")).toHaveAttribute(
      "data-valid",
      "true"
    );

    rerender(
      <Field htmlFor="phone" label="Phone" valid error="Number not verified">
        <Input />
      </Field>
    );
    expect(screen.getByLabelText("Phone")).not.toHaveAttribute("data-valid");
  });

  it("shows a unit prefix inside the control without changing its name", () => {
    render(
      <Field htmlFor="amount" label="Minimum" prefix="GHS">
        <Input />
      </Field>
    );
    expect(screen.getByText("GHS")).toHaveAttribute("aria-hidden");
    expect(screen.getByLabelText("Minimum")).toHaveClass("pl-12");
  });
});
