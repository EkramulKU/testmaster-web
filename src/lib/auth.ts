import crypto from "crypto";
import { cookies } from "next/headers";
import { ensureSchema, getSql } from "@/lib/db";
import type { AdminActor } from "@/lib/types";

const COOKIE_NAME = "tm_admin_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

interface SessionPayload {
  id: string;
  username: string;
  role: AdminActor["role"];
  exp: number;
}

export function getAdminSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set to at least 32 characters.");
  }
  return secret;
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    crypto.timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPass) return false;
  return safeEqual(username, expectedUser) && safeEqual(password, expectedPass);
}

export function hashSubadminPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifySubadminPassword(password: string, passwordHash: string): boolean {
  const [saltHex, hashHex] = passwordHash.split(":");
  if (!saltHex || !hashHex || !/^[a-f0-9]+$/i.test(saltHex + hashHex)) {
    return false;
  }
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function createSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const encoded = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
    })
  ).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getAdminSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

function readSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expectedSignature = crypto
    .createHmac("sha256", getAdminSessionSecret())
    .update(encoded)
    .digest("base64url");
  if (!safeEqual(signature, expectedSignature)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (
      typeof payload.id !== "string" ||
      typeof payload.username !== "string" ||
      (payload.role !== "superadmin" && payload.role !== "subadmin") ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function authenticateAdmin(
  username: string,
  password: string
): Promise<AdminActor | null> {
  if (verifyAdminCredentials(username, password)) {
    return {
      id: "root",
      username: process.env.ADMIN_USERNAME || username,
      role: "superadmin",
      canManageOrders: true,
      canAddVideos: true,
      canAddSamples: true,
    };
  }

  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, password_hash, role, can_add_videos, can_add_samples
    FROM admin_users
    WHERE LOWER(username) = LOWER(${username}) AND is_active = TRUE
    LIMIT 1
  `;
  const account = rows[0];
  if (!account || !verifySubadminPassword(password, String(account.password_hash))) {
    return null;
  }
  const role: AdminActor["role"] =
    account.role === "superadmin" ? "superadmin" : "subadmin";
  return {
    id: String(account.id),
    username: String(account.username),
    role,
    canManageOrders: true,
    canAddVideos: role === "superadmin" ? true : Boolean(account.can_add_videos),
    canAddSamples: role === "superadmin" ? true : Boolean(account.can_add_samples),
  };
}

export async function setAdminCookie(actor: AdminActor): Promise<void> {
  const token = createSessionToken({
    id: actor.id,
    username: actor.username,
    role: actor.role,
  });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminActor(): Promise<AdminActor | null> {
  const cookieStore = await cookies();
  const payload = readSessionToken(cookieStore.get(COOKIE_NAME)?.value);
  if (!payload) return null;

  if (
    payload.role === "superadmin" &&
    payload.id === "root" &&
    payload.username === process.env.ADMIN_USERNAME
  ) {
    return {
      id: "root",
      username: payload.username,
      role: "superadmin",
      canManageOrders: true,
      canAddVideos: true,
      canAddSamples: true,
    };
  }

  if (payload.id === "root") return null;
  await ensureSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT id, username, role, can_add_videos, can_add_samples
    FROM admin_users
    WHERE id = ${payload.id} AND is_active = TRUE
  `;
  const account = rows[0];
  if (!account || String(account.username) !== payload.username) return null;

  const role: AdminActor["role"] =
    account.role === "superadmin" ? "superadmin" : "subadmin";
  return {
    id: String(account.id),
    username: String(account.username),
    role,
    canManageOrders: true,
    canAddVideos: role === "superadmin" ? true : Boolean(account.can_add_videos),
    canAddSamples: role === "superadmin" ? true : Boolean(account.can_add_samples),
  };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminActor()) !== null;
}
