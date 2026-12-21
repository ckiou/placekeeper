import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encryption at rest for sensitive values: bank accounts, IRD numbers, door codes,
 * Wi-Fi passwords and access notes. AES-256-GCM with the server-only key
 * DATA_ENCRYPTION_KEY (32 random bytes, base64).
 *
 * Stored format: "v1:<iv>:<tag>:<ciphertext>" (base64url parts). The version lets a
 * new key or algorithm be added later while old values can still be read.
 *
 * Each value is bound to where it is stored (the `context`, e.g.
 * "owner_private_details.bank_account:<owner id>"), so a ciphertext copied into another
 * row or column won't decrypt.
 *
 * NEVER log plaintext or ciphertext, and never send either to the browser unless the
 * viewer is allowed to see the value.
 */

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

export class SecretKeyError extends Error {}

function loadKey(raw: string | undefined = process.env.DATA_ENCRYPTION_KEY): Buffer {
  if (!raw) throw new SecretKeyError("Missing DATA_ENCRYPTION_KEY (server only). See .env.example.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new SecretKeyError("DATA_ENCRYPTION_KEY must be 32 bytes, base64 encoded.");
  return key;
}

/** Encrypts a value for storage. */
export function encryptSecret(plaintext: string, context: string, rawKey?: string): string {
  const key = loadKey(rawKey);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(context, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(":");
}

/** Decrypts a stored value. Throws if it was changed, moved or encrypted with another key. */
export function decryptSecret(stored: string, context: string, rawKey?: string): string {
  const parts = stored.split(":");
  if (parts.length !== 4 || parts[0] !== VERSION) throw new Error("Unrecognised encrypted value");
  const [, ivPart, tagPart, ctPart] = parts;
  const iv = Buffer.from(ivPart, "base64url");
  const tag = Buffer.from(tagPart, "base64url");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) throw new Error("Unrecognised encrypted value");

  const decipher = createDecipheriv("aes-256-gcm", loadKey(rawKey), iv, { authTagLength: TAG_BYTES });
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(Buffer.from(ctPart, "base64url")), decipher.final()]).toString("utf8");
}

/** Encrypts, or returns null for an empty value. */
export function encryptOptional(plaintext: string | null | undefined, context: string): string | null {
  return plaintext ? encryptSecret(plaintext, context) : null;
}

/** Decrypts, or returns null when nothing is stored or the value can't be read. */
export function decryptOptional(stored: string | null | undefined, context: string): string | null {
  if (!stored) return null;
  try {
    return decryptSecret(stored, context);
  } catch (error) {
    // Only the error's kind is logged, never the value.
    console.error("A stored secret couldn't be decrypted", error instanceof SecretKeyError ? "key" : "value");
    return null;
  }
}

/** Where each secret is stored, used as its encryption context. */
export const secretContext = {
  bankAccount: (ownerId: string) => `owner_private_details.bank_account:${ownerId}`,
  irdNumber: (ownerId: string) => `owner_private_details.ird_number:${ownerId}`,
  doorCode: (propertyId: string) => `property_access.door_code:${propertyId}`,
  wifiPassword: (propertyId: string) => `property_access.wifi_password:${propertyId}`,
  accessNotes: (propertyId: string) => `property_access.notes:${propertyId}`,
} as const;
