"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AtelierInput } from "@/types/graphql";

/** Name, city and description of an atelier, shared by create and edit. */
export function AtelierForm({
  initial,
  submitLabel,
  saving,
  onSubmit,
}: {
  initial?: AtelierInput;
  submitLabel: string;
  saving: boolean;
  onSubmit: (input: AtelierInput) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          name: name.trim(),
          city: city.trim() || null,
          description: description.trim() || null,
        });
      }}
    >
      <Field htmlFor="atelier-name" label="Atelier name" required>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={200}
          autoComplete="organization"
          enterKeyHint="next"
          className="h-11"
        />
      </Field>
      <Field htmlFor="atelier-city" label="City">
        <Input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          maxLength={100}
          autoComplete="address-level2"
          enterKeyHint="next"
          className="h-11"
        />
      </Field>
      <Field
        htmlFor="atelier-description"
        label="Description"
        hint="What the atelier makes and who it is for."
      >
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={4}
        />
      </Field>
      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={name.trim().length < 2}
        loading={saving}
        loadingLabel="Saving..."
      >
        {submitLabel}
      </Button>
    </form>
  );
}
