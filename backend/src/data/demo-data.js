export const products = [
  {
    id: "prod-motor-001",
    code: "MOTOR-01",
    name: "Comprehensive Motor",
    category: "motor",
    description: "Synthetic motor insurance demonstration product.",
    currency: "INR",
    active: true
  },
  {
    id: "prod-health-001",
    code: "HEALTH-01",
    name: "Health Secure",
    category: "health",
    description: "Synthetic health insurance demonstration product.",
    currency: "INR",
    active: true
  },
  {
    id: "prod-property-001",
    code: "PROPERTY-01",
    name: "Home Protection",
    category: "property",
    description: "Synthetic home insurance demonstration product.",
    currency: "INR",
    active: true
  },
  {
    id: "prod-travel-001",
    code: "TRAVEL-01",
    name: "Travel Shield",
    category: "travel",
    description: "Synthetic travel insurance demonstration product.",
    currency: "INR",
    active: true
  }
];

export const policies = [
  {
    id: "policy-demo-1001",
    policyNumber: "IC-DEMO-1001",
    customerName: "Demo Customer One",
    productCode: "MOTOR-01",
    productName: "Comprehensive Motor",
    status: "active",
    premiumAmount: 12500,
    coverageAmount: 500000,
    currency: "INR",
    expiryDate: "2027-06-30"
  },
  {
    id: "policy-demo-1002",
    policyNumber: "IC-DEMO-1002",
    customerName: "Demo Customer Two",
    productCode: "HEALTH-01",
    productName: "Health Secure",
    status: "active",
    premiumAmount: 8900,
    coverageAmount: 300000,
    currency: "INR",
    expiryDate: "2027-08-15"
  },
  {
    id: "policy-demo-1003",
    policyNumber: "IC-DEMO-1003",
    customerName: "Demo Customer Three",
    productCode: "PROPERTY-01",
    productName: "Home Protection",
    status: "pending",
    premiumAmount: 4200,
    coverageAmount: 800000,
    currency: "INR",
    expiryDate: "2027-12-31"
  }
];

export const claims = [
  {
    id: "claim-demo-2001",
    claimNumber: "CL-DEMO-2001",
    policyNumber: "IC-DEMO-1001",
    claimType: "vehicle_damage",
    requestedAmount: 45000,
    currency: "INR",
    status: "under_review"
  },
  {
    id: "claim-demo-2002",
    claimNumber: "CL-DEMO-2002",
    policyNumber: "IC-DEMO-1002",
    claimType: "medical_reimbursement",
    requestedAmount: 18000,
    currency: "INR",
    status: "evidence_required"
  },
  {
    id: "claim-demo-2003",
    claimNumber: "CL-DEMO-2003",
    policyNumber: "IC-DEMO-1003",
    claimType: "property_damage",
    requestedAmount: 62000,
    currency: "INR",
    status: "submitted"
  }
];