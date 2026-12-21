import { formatTimestampDateNZ } from "@/lib/format";

/**
 * Which build is running: version (package.json), commit and build date (NZ), set in
 * next.config.ts at build time. Compare the commit with the latest one on GitHub.
 */
export function buildLabel(): string {
  const version = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
  const commit = process.env.NEXT_PUBLIC_BUILD_COMMIT ?? "local";
  const time = process.env.NEXT_PUBLIC_BUILD_TIME;
  return [`v${version}`, commit, time && formatTimestampDateNZ(time)].filter(Boolean).join(" · ");
}
