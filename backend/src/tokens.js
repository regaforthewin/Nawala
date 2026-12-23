import { createHash, randomBytes } from "node:crypto";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const sha256 = (value) => createHash("sha256").update(value).digest();

export const createEditToken = () => randomBytes(32).toString("base64url");

/** One-way, so a view link never reveals the edit link it came from. */
export const deriveViewToken = (editToken) => sha256(`view:${editToken}`).toString("base64url");

/** The only form of a token that is stored. */
export const hashToken = (token) => sha256(`hash:${token}`);

export const isToken = (value) => TOKEN_PATTERN.test(value);
