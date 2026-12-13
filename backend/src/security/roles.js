export const ROLES = Object.freeze({
  POLICYHOLDER: "policyholder",
  AGENT: "agent",
  UNDERWRITER: "underwriter",
  CLAIMS_OFFICER: "claims_officer",
  FINANCE_OFFICER: "finance_officer",
  ADMIN: "admin"
});

export const ALL_ROLES = Object.freeze(Object.values(ROLES));

export const ROLE_PERMISSIONS = Object.freeze({
  policyholder: [
    "profile:read",
    "policy:read:own",
    "claim:read:own",
    "claim:create:own"
  ],

  agent: [
    "profile:read",
    "policy:read",
    "quote:read",
    "quote:create"
  ],

  underwriter: [
    "profile:read",
    "policy:read",
    "quote:read",
    "quote:review"
  ],

  claims_officer: [
    "profile:read",
    "claim:read",
    "claim:review",
    "claim:assess"
  ],

  finance_officer: [
    "profile:read",
    "claim:read",
    "claim:settle",
    "payment:read"
  ],

  admin: [
    "profile:read",
    "user:read",
    "user:create",
    "user:manage",
    "audit:read"
  ]
});

export function hasPermission(role, permission) {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}