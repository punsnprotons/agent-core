import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { parse, serialize } from "cookie";
import { getEnv, requireEnv } from "../env";

const SESSION_COOKIE = "agent_core_session";
const CSRF_COOKIE = "agent_core_csrf";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

type SessionPayload = {
  sub: "admin";
  exp: number;
};

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createSessionCookie(): string {
  const payload: SessionPayload = {
    sub: "admin",
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000
  };
  const body = base64url(JSON.stringify(payload));
  const signature = sign(body, requireEnv("SESSION_SECRET"));
  return serialize(SESSION_COOKIE, `${body}.${signature}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS
  });
}

export function createCsrfCookie(): { cookie: string; token: string } {
  const token = randomBytes(24).toString("base64url");
  const signature = sign(token, requireEnv("CSRF_SECRET"));
  return {
    token,
    cookie: serialize(CSRF_COOKIE, `${token}.${signature}`, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS
    })
  };
}

export async function verifyPassword(password: string): Promise<boolean> {
  const hash = requireEnv("ADMIN_PASSWORD_HASH");
  return bcrypt.compare(password, hash);
}

export function isAdminSession(cookieHeader: string | null): boolean {
  const cookies = parse(cookieHeader ?? "");
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return false;

  const [body, signature] = raw.split(".");
  if (!body || !signature) return false;
  const expected = sign(body, requireEnv("SESSION_SECRET"));
  if (!safeEqual(signature, expected)) return false;

  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
  return payload.sub === "admin" && payload.exp > Date.now();
}

export function verifyCsrf(req: Request): boolean {
  const cookies = parse(req.headers.get("cookie") ?? "");
  const raw = cookies[CSRF_COOKIE];
  const token = req.headers.get("x-csrf-token");
  if (!raw || !token) return false;
  const [cookieToken, signature] = raw.split(".");
  if (!cookieToken || !signature || cookieToken !== token) return false;
  return safeEqual(signature, sign(cookieToken, requireEnv("CSRF_SECRET")));
}

export function verifyOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function verifyAdminRequest(req: Request, { requireCsrf = false } = {}): boolean {
  const bypass = getEnv().ADMIN_BYPASS_TOKEN;
  if (bypass && req.headers.get("x-admin-bypass-token") === bypass) return true;
  if (!isAdminSession(req.headers.get("cookie"))) return false;
  if (requireCsrf && (!verifyOrigin(req) || !verifyCsrf(req))) return false;
  return true;
}

export function verifyIntegrationToken(req: Request): boolean {
  const expected = getEnv().INTEGRATION_API_TOKEN;
  if (!expected) return false;
  const header = req.headers.get("authorization") ?? "";
  return header === `Bearer ${expected}`;
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}
