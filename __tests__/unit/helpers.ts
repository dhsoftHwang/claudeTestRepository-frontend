/**
 * Test helpers shared across unit tests.
 */

/**
 * Creates a fake JWT token with the given payload.
 * The token is base64url-encoded but NOT cryptographically signed.
 */
export function createFakeJwt(payload: Record<string, unknown>): string {
  const header = { alg: "HS256", typ: "JWT" };
  const encode = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  return `${encode(header)}.${encode(payload)}.fake-signature`;
}

/** A default ADMIN user payload for JWT */
export const ADMIN_PAYLOAD = {
  id: 1,
  email: "admin@test.com",
  name: "Admin",
  permission: "ADMIN",
};

/** A default DM user payload for JWT */
export const DM_PAYLOAD = {
  id: 2,
  email: "dm@test.com",
  name: "DM User",
  permission: "DM",
};

/** A default CRA user payload for JWT */
export const CRA_PAYLOAD = {
  id: 3,
  email: "cra@test.com",
  name: "CRA User",
  permission: "CRA",
};

/** A default CRC user payload for JWT */
export const CRC_PAYLOAD = {
  id: 4,
  email: "crc@test.com",
  name: "CRC User",
  permission: "CRC",
};

/** A default NOT_APPROVAL user payload for JWT */
export const NOT_APPROVAL_PAYLOAD = {
  id: 5,
  email: "pending@test.com",
  name: "Pending User",
  permission: "NOT_APPROVAL",
};
