export type UserRole =
  | "policyholder"
  | "agent"
  | "underwriter"
  | "claims_officer"
  | "finance_officer"
  | "administrator";

export type PolicyStatus = "Active" | "Pending" | "Expired";

export interface Policy {
  policyNumber: string;
  customer: string;
  product: string;
  status: PolicyStatus;
  premium: number;
  coverage: number;
  expiryDate: string;
}

export interface Claim {
  claimNumber: string;
  policyNumber: string;
  claimType: string;
  amount: number;
  status: string;
}

export interface InsuranceProduct {
  id: string;
  name: string;
  description: string;
  category: string;
}

export interface RoleDefinition {
  id: UserRole;
  title: string;
  description: string;
  icon: string;
}