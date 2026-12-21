"use client";

import { useId, useState, useTransition } from "react";
import { RefreshCwIcon } from "lucide-react";

import { Field, fieldA11y } from "@/components/admin/form-field";
import { FormStatus } from "@/components/auth/form-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { removeCalendarFeed, saveCalendarFeed, syncCalendarNow } from "@/lib/bookings/feed-actions";
import type { FeedStatus } from "@/lib/bookings/feed-data";
import { feedHelp } from "@/lib/channels/feed-url";
import { formatTimestampNZ } from "@/lib/format";
import type { FormResult } from "@/lib/validation/auth";
import { listingChannelInfo } from "@/lib/validation/properties";

/** One channel's calendar import: the secret link (masked once saved), its status and "Sync now". */
function FeedRow({ propertyId, feed }: { propertyId: string; feed: FeedStatus }) {
  const uid = useId();
  const label = listingChannelInfo[feed.channel].label;
  const [editing, setEditing] = useState(feed.savedLink === null);
  const [link, setLink] = useState("");
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<FormResult>, after?: (r: FormResult) => void) =>
    startTransition(async () => {
      setResult(null);
      const r = await action();
      setResult(r);
      after?.(r);
    });

  const fieldId = `${uid}-link`;
  const status =
    feed.lastSyncedAt === null
      ? feed.savedLink
        ? "Not imported yet."
        : null
      : feed.ok
        ? `Last imported ${formatTimestampNZ(feed.lastSyncedAt)}.`
        : `Last try ${formatTimestampNZ(feed.lastSyncedAt)} failed: ${feed.error}`;

  return (
    <div className="grid gap-3 border-b pb-5 last:border-b-0 last:pb-0">
      <h3 className="font-semibold">{label}</h3>
      {feed.savedLink && !editing ? (
        <div className="grid gap-2">
          <p className="text-sm">
            Calendar link: <span className="font-mono">{feed.savedLink}</span>
          </p>
          {status && <p className={feed.ok === false ? "text-sm font-semibold" : "text-sm text-muted-foreground"}>{status}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={pending} onClick={() => run(() => syncCalendarNow(propertyId, feed.channel))}>
              <RefreshCwIcon aria-hidden="true" /> {pending ? "Importing…" : "Sync now"}
            </Button>
            {!feed.isMock && (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setEditing(true)}>
                Replace link
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Stop importing from ${label}? Bookings already imported are kept.`)) {
                  run(() => removeCalendarFeed(propertyId, feed.channel));
                }
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => saveCalendarFeed(propertyId, feed.channel, link),
              (r) => {
                if (r.ok || r.message.startsWith("Calendar link saved")) {
                  setEditing(false);
                  setLink("");
                }
              },
            );
          }}
        >
          <Field id={fieldId} label={`${label} calendar (iCal) link`} hint={feedHelp[feed.channel]}>
            <Input
              {...fieldA11y(fieldId, { hint: true })}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={link}
              onChange={(e) => setLink(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" className="w-fit" disabled={pending || link.trim() === ""}>
              {pending ? "Saving and importing…" : "Save and import"}
            </Button>
            {feed.savedLink && (
              <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => setEditing(false)}>
                Keep the saved link
              </Button>
            )}
          </div>
        </form>
      )}
      <FormStatus result={result} />
    </div>
  );
}

export function CalendarFeeds({ propertyId, feeds }: { propertyId: string; feeds: FeedStatus[] }) {
  return (
    <div className="grid gap-5">
      {feeds.map((feed) => (
        <FeedRow key={feed.channel} propertyId={propertyId} feed={feed} />
      ))}
      <p className="text-sm text-muted-foreground">
        Bookings and blocked dates are imported every hour. A calendar link works like a password: it&apos;s stored
        securely and only shown here in part.
      </p>
    </div>
  );
}
