import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get, run } from "./db";
import { DAY } from "./format";
import type { Role, User } from "./types";

const COOKIE = "cc_session";
const LIFETIME = 30 * DAY;

// Only a hash of the token is stored, so a leaked database cannot be replayed as cookies.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = Date.now() + LIFETIME;
  run("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)", hashToken(token), userId, expires);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", hashToken(token));
  jar.delete(COOKIE);
}

/** Signs the user out everywhere except the browser making this request. */
export async function destroyOtherSessions(userId: string) {
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  run("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?", userId, hashToken(token));
}

/** The signed-in user, or null. Cached for the duration of one request. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = get<User>(
    `SELECT u.id, u.name, u.email, u.dept, u.year, u.role, u.section, u.roll_no AS rollNo
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    hashToken(token),
    Date.now(),
  );
  return user ? { ...user } : null;
});

/** For pages and actions that need someone signed in. */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** For pages and actions limited to some roles. Others are sent back to the board. */
export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/");
  return user;
}
