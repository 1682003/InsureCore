import type {
  Claim,
  InsuranceProduct,
  Policy,
  RoleDefinition
} from "@/types/insurance";

export const roles: RoleDefinition[] = [
  {
    id: "policyholder",
    title: "Policyholder",
    description: "View policies, request quotations and track claims.",
    icon: "👤"
  },
  {
    id: "agent",
    title: "Insurance Agent",
    description: "Prepare quotations and assist customers with applications.",
    icon: "🤝"
  },
  {
    id: "underwriter",
    title: "Underwriter",
    description: "Review applications and evaluate insurance risk.",
    icon: "📋"
  },
  {
    id: "claims_officer",
    title: "Claims Officer",
    description: "Review claims, supporting evidence and claim decisions.",
    icon: "🧾"
  },
  {
    id: "finance_officer",
    title: "Finance Officer",
    description: "Review approved settlements and payment records.",
    icon: "💳"
  },
  {
    id: "administrator",
    title: "Administrator",
    description: "Review platform activity and operational summaries.",
    icon: "⚙️"
  }
];

export const products: InsuranceProduct[] = [
  {
    id: "MOTOR-01",
    name: "Comprehensive Motor",
    description: "Synthetic motor insurance demonstration product.",
    category: "Motor"
  },
  {
    id: "HEALTH-01",
    name: "Health Secure",
    description: "Synthetic health insurance demonstration product.",
    category: "Health"
  },
  {
    id: "HOME-01",
    name: "Home Protection",
    description: "Synthetic home insurance demonstration product.",
    category: "Property"
  },
  {
    id: "TRAVEL-01",
    name: "Travel Shield",
    description: "Synthetic travel insurance demonstration product.",
    category: "Travel"
  }
];

export const policies: Policy[] = [
  {
    policyNumber: "IC-DEMO-1001",
    customer: "Demo Customer One",
    product: "Comprehensive Motor",
    status: "Active",
    premium: 12500,
    coverage: 500000,
    expiryDate: "2027-06-30"
  },
  {
    policyNumber: "IC-DEMO-1002",
    customer: "Demo Customer Two",
    product: "Health Secure",
    status: "Active",
    premium: 8900,
    coverage: 300000,
    expiryDate: "2027-08-15"
  },
  {
    policyNumber: "IC-DEMO-1003",
    customer: "Demo Customer Three",
    product: "Home Protection",
    status: "Pending",
    premium: 4200,
    coverage: 800000,
    expiryDate: "2027-12-31"
  }
];

export const claims: Claim[] = [
  {
    claimNumber: "CL-DEMO-2001",
    policyNumber: "IC-DEMO-1001",
    claimType: "Vehicle damage",
    amount: 45000,
    status: "Under review"
  },
  {
    claimNumber: "CL-DEMO-2002",
    policyNumber: "IC-DEMO-1002",
    claimType: "Medical reimbursement",
    amount: 18000,
    status: "Evidence required"
  },
  {
    claimNumber: "CL-DEMO-2003",
    policyNumber: "IC-DEMO-1003",
    claimType: "Property damage",
    amount: 62000,
    status: "Submitted"
  }
];

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

export function isValidQuoteAmount(amount: number): boolean {
  return Number.isFinite(amount) &&
    amount >= 10000 &&
    amount <= 100000000;
}