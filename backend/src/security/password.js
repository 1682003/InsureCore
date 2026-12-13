import bcrypt from "bcryptjs";

const COST = 12;
const MAX_BCRYPT_BYTES = 72;

export async function hashPassword(password) {
  if (typeof password !== "string") {
    throw new TypeError("Password must be a string.");
  }

  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    throw new RangeError("Password must not exceed 72 UTF-8 bytes.");
  }

  return bcrypt.hash(password, COST);
}

export async function verifyPassword(password, passwordHash) {
  if (
    typeof password !== "string" ||
    typeof passwordHash !== "string" ||
    Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES
  ) {
    return false;
  }

  return bcrypt.compare(password, passwordHash);
}