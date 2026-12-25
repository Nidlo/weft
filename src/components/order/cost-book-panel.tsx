"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp, Plus, Trash2, X } from "lucide-react";
import {
  useAddItem,
  useTogglePurchased,
  useRemoveItem,
  useOrderProfitSummary,
} from "@/lib/hooks/use-orders";
import { useBlueprintOptions } from "@/lib/hooks/use-blueprint-options";
import { ItemTypeCombobox } from "@/components/orders/item-type-combobox";
import { formatPesewas } from "@/lib/utils/order";
import type { GqlOrderItem, GqlOrderItemMetadata } from "@/types/graphql";

interface CostBookPanelProps {
  orderId: string;
  items: GqlOrderItem[];
}

const METADATA_MAX_ENTRIES = 10;
const METADATA_LABEL_MAX = 60;
const METADATA_VALUE_MAX = 200;

export function CostBookPanel({ orderId, items }: CostBookPanelProps) {
  const [itemType, setItemType] = useState("material");
  const [name, setName] = useState("");
  const [unitCostGhs, setUnitCostGhs] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [description, setDescription] = useState("");
  const [metadata, setMetadata] = useState<GqlOrderItemMetadata[]>([]);
  const [metaLabel, setMetaLabel] = useState("");
  const [metaValue, setMetaValue] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const { options } = useBlueprintOptions();
  // The blueprint_options resolver returns item types under designFields
  // because it's anything-but the three flat top-level categories. The
  // server keeps the {value, label} shape, so no extra normalisation here.
  const itemTypeOptions = options?.designFields?.item_type ?? [];

  const { addItem, loading: adding } = useAddItem();
  const { togglePurchased, loading: toggling } = useTogglePurchased();
  const { removeItem, loading: removing } = useRemoveItem();
  const { summary } = useOrderProfitSummary(orderId);

  // Track which row is mid-action so only that row's button spins (a single
  // global `toggling`/`removing` would spin every row).
  const [pendingToggleId, setPendingToggleId] = useState<string | null>(null);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  const resetForm = () => {
    setItemType("material");
    setName("");
    setUnitCostGhs("");
    setQuantity("1");
    setDescription("");
    setMetadata([]);
    setMetaLabel("");
    setMetaValue("");
    setShowForm(false);
  };

  const addMetadataPair = () => {
    const l = metaLabel.trim();
    const v = metaValue.trim();
    if (!l || !v) return;
    if (metadata.length >= METADATA_MAX_ENTRIES) return;
    setMetadata([...metadata, { label: l, value: v }]);
    setMetaLabel("");
    setMetaValue("");
  };

  const removeMetadataPair = (i: number) => {
    setMetadata(metadata.filter((_, idx) => idx !== i));
  };

  const handleAdd = async () => {
    if (!name || !unitCostGhs) return;
    const result = await addItem({
      orderId,
      itemType: itemType || "material",
      name: name.trim(),
      description: description.trim() || undefined,
      metadata: metadata.length > 0 ? metadata : undefined,
      unitCost: Math.round(parseFloat(unitCostGhs) * 100),
      quantity: parseInt(quantity) || 1,
    });
    // Apollo's `update` callback on the mutation appends the new item to
    // the order's items array in the cache, so the panel re-renders with
    // no GET_ORDER refetch - no parent-driven onItemChange needed.
    if (result) {
      resetForm();
    }
  };

  const handleToggle = async (itemId: string) => {
    setPendingToggleId(itemId);
    try {
      // Pass orderId so the hook refetches orderProfitSummary - the
      // "n/m items purchased" + totalItemCost line is computed
      // server-side and won't recompute from Apollo's by-id merge alone.
      await togglePurchased(itemId, orderId);
    } finally {
      setPendingToggleId(null);
    }
  };

  const handleRemove = async (itemId: string) => {
    setPendingRemoveId(itemId);
    try {
      await removeItem(itemId, orderId);
    } finally {
      setPendingRemoveId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const metadataAtCap = metadata.length >= METADATA_MAX_ENTRIES;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-display text-h4">Cost Book</CardTitle>
        <Button
          variant="outline"
          size="sm"
          className="relative after:absolute after:-inset-1.5"
          onClick={() => setShowForm(!showForm)}
        >
          <Plus className="mr-1 size-4" aria-hidden />
          Add Item
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add form */}
        {showForm && (
          <div className="space-y-4 rounded-xl border p-4">
            <Field htmlFor="item-name" label="Name" required>
              <Input
                className="h-11"
                placeholder="e.g. Ankara Fabric, Singer tracing wheel"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>

            <Field htmlFor="item-type" label="Type">
              <ItemTypeCombobox
                options={itemTypeOptions}
                value={itemType}
                onChange={setItemType}
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field htmlFor="item-cost" label="Unit Cost (GHS)" required>
                <Input
                  className="h-11"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="80.00"
                  value={unitCostGhs}
                  onChange={(e) => setUnitCostGhs(e.target.value)}
                />
              </Field>
              <Field htmlFor="item-qty" label="Qty" required>
                <Input
                  className="h-11"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </Field>
            </div>

            <Field htmlFor="item-description" label="Description">
              <Textarea
                placeholder="Anything specific about this purchase..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
              />
            </Field>

            {/* Metadata: ad-hoc key/value details */}
            <div className="space-y-2">
              <p className="text-p1 font-medium">
                More details{" "}
                <span className="text-muted-foreground text-p2">
                  ({metadata.length}/{METADATA_MAX_ENTRIES})
                </span>
              </p>
              {metadata.length > 0 && (
                <div className="space-y-1.5">
                  {metadata.map((pair, i) => (
                    <div
                      key={`${pair.label}-${i}`}
                      className="bg-muted/40 text-p2 flex items-center gap-2 rounded-md px-2 py-1.5"
                    >
                      <span className="text-muted-foreground shrink-0 font-medium">
                        {pair.label}:
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {pair.value}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMetadataPair(i)}
                        className="text-muted-foreground hover:text-destructive focus-visible:ring-ring relative shrink-0 rounded-sm outline-none after:absolute after:-inset-3 focus-visible:ring-2"
                        aria-label={`Remove ${pair.label}`}
                      >
                        <X className="size-3" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {!metadataAtCap && (
                <div className="grid grid-cols-[1fr_2fr_auto] gap-2">
                  <Input
                    className="h-11"
                    placeholder="Label"
                    value={metaLabel}
                    maxLength={METADATA_LABEL_MAX}
                    onChange={(e) => setMetaLabel(e.target.value)}
                    aria-label="Detail label"
                  />
                  <Input
                    className="h-11"
                    placeholder="Value"
                    value={metaValue}
                    maxLength={METADATA_VALUE_MAX}
                    onChange={(e) => setMetaValue(e.target.value)}
                    aria-label="Detail value"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addMetadataPair();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-11"
                    aria-label="Add detail"
                    onClick={addMetadataPair}
                    disabled={!metaLabel.trim() || !metaValue.trim()}
                  >
                    <Plus className="size-4" aria-hidden />
                  </Button>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                size="lg"
                onClick={handleAdd}
                disabled={!name || !unitCostGhs}
                loading={adding}
                loadingLabel="Adding..."
              >
                Add
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={resetForm}
                disabled={adding}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Items list */}
        {items.length === 0 ? (
          <p className="text-muted-foreground text-p1 py-2 text-center">
            No items added yet.
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((m) => {
              const hasDetails =
                !!m.description || (m.metadata && m.metadata.length > 0);
              const expanded = expandedIds.has(m.id);
              const typeLabel =
                itemTypeOptions.find((o) => o.value === m.itemType)?.label ??
                m.itemType;
              return (
                <div key={m.id} className="rounded-lg border">
                  <div className="flex items-center gap-3 p-3">
                    <Switch
                      checked={m.isPurchased}
                      onCheckedChange={() => handleToggle(m.id)}
                      disabled={toggling && pendingToggleId === m.id}
                      aria-label={`Mark ${m.name} as purchased`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-p1 min-w-0 truncate font-medium ${m.isPurchased ? "text-muted-foreground line-through" : ""}`}
                        >
                          {m.name}
                        </p>
                        {m.itemType && (
                          <Badge variant="neutral" className="shrink-0">
                            {typeLabel}
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground text-p2">
                        {m.unitCost != null && m.totalCost != null ? (
                          <>
                            {formatPesewas(m.unitCost)} x {m.quantity} ={" "}
                            {formatPesewas(m.totalCost)}
                          </>
                        ) : (
                          <>Quantity {m.quantity}</>
                        )}
                      </p>
                    </div>
                    {hasDetails && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={
                          expanded
                            ? `Collapse ${m.name} details`
                            : `Expand ${m.name} details`
                        }
                        className="text-muted-foreground relative size-8 shrink-0 after:absolute after:-inset-1.5"
                        onClick={() => toggleExpand(m.id)}
                      >
                        {expanded ? (
                          <ChevronUp className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${m.name}`}
                      className="text-muted-foreground hover:text-destructive relative size-8 shrink-0 after:absolute after:-inset-1.5"
                      onClick={() => handleRemove(m.id)}
                      loading={removing && pendingRemoveId === m.id}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  {expanded && hasDetails && (
                    <div className="text-p2 space-y-2 border-t px-3 py-2.5">
                      {m.description && (
                        <p className="text-muted-foreground">{m.description}</p>
                      )}
                      {m.metadata && m.metadata.length > 0 && (
                        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                          {m.metadata.map((pair, i) => (
                            <div key={`${m.id}-meta-${i}`} className="contents">
                              <dt className="text-muted-foreground font-medium">
                                {pair.label}
                              </dt>
                              <dd>{pair.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Profit summary */}
        {summary && summary.confirmedPrice > 0 && (
          <>
            <Separator />
            <div className="text-p1 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items</span>
                <span>{formatPesewas(summary.totalItemCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Order Price</span>
                <span>{formatPesewas(summary.confirmedPrice)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-medium">
                <span>Profit</span>
                <span
                  className={
                    summary.profit >= 0
                      ? "text-status-success-fg"
                      : "text-status-error-fg"
                  }
                >
                  {formatPesewas(summary.profit)} ({summary.marginPercent}%)
                </span>
              </div>
              <p className="text-muted-foreground text-p2">
                {summary.purchasedCount}/{summary.itemCount} items purchased
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
