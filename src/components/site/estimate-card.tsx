"use client";

import { useId, useState } from "react";
import Form from "next/form";
import { ArrowRightIcon, MinusIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bedroomOptions } from "@/lib/validation/appraisal";

/**
 * Quick start for the appraisal: address and bedrooms here, then the full
 * form on /appraisal opens with both already filled in.
 */
export function EstimateCard() {
  const id = useId();
  const [index, setIndex] = useState(2); // "3" bedrooms
  const bedrooms = bedroomOptions[index];

  return (
    <div className="pk-pop mt-9 max-w-xl rounded-3xl border-2 border-foreground bg-card p-6 text-card-foreground">
      <h2 className="text-2xl font-bold tracking-tight">What could your place earn?</h2>
      <Form action="/appraisal" className="mt-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid min-w-60 flex-1 gap-1.5">
            <Label htmlFor={`${id}-address`}>Property address</Label>
            <Input
              id={`${id}-address`}
              name="address"
              autoComplete="street-address"
              placeholder="e.g. 12 Lakeview Drive, Acacia Bay"
              className="h-12"
            />
          </div>
          <div className="grid gap-1.5">
            <span id={`${id}-beds`} className="text-sm font-medium">
              Bedrooms
            </span>
            <div
              role="group"
              aria-labelledby={`${id}-beds`}
              className="flex h-12 items-center gap-1 rounded-lg border border-input px-1"
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Fewer bedrooms"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
              >
                <MinusIcon aria-hidden="true" />
              </Button>
              <output aria-live="polite" className="min-w-7 text-center text-lg font-bold tabular-nums">
                {bedrooms}
              </output>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="More bedrooms"
                disabled={index === bedroomOptions.length - 1}
                onClick={() => setIndex((i) => Math.min(bedroomOptions.length - 1, i + 1))}
              >
                <PlusIcon aria-hidden="true" />
              </Button>
            </div>
            <input type="hidden" name="bedrooms" value={bedrooms} />
          </div>
        </div>
        <Button type="submit" size="lg" className="mt-4 w-full">
          Get my free appraisal <ArrowRightIcon aria-hidden="true" />
        </Button>
      </Form>
      <p className="mt-3 text-sm text-muted-foreground">
        Free and no obligation. A local will reply within two working days.
      </p>
    </div>
  );
}
