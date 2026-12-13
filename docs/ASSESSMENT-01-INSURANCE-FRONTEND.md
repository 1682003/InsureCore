# Assessment 01 — Insurance Frontend

## Project
InsureCore — Digital Insurance Policy, Underwriting and Claims Management Platform.

## Objective
Build the frontend foundation for policyholders, insurance agents,
underwriters, claims officers, finance officers and administrators.

## Implemented
- Next.js App Router application.
- React and TypeScript.
- Responsive dashboard.
- Six role-oriented workspace previews.
- Synthetic insurance product catalogue.
- Quote request form with client-side validation.
- Synthetic policy overview.
- Synthetic claims review table.
- Evidence file-selection interface.
- Administrator reporting preview.
- Initial automated business-rule tests.

## Security boundary
The role selector is a frontend demonstration. It does not authenticate
users or authorize access to records. Backend authentication, role-based
authorization and resource-level access control are required.

The quote form does not create or persist a quote.
No real premium is calculated.
No policy is issued.
No claim is approved.
No file is uploaded or stored.
All displayed records are synthetic.

## Run locally

    Set-Location E:\InsureCore\frontend
    npm install
    npm run dev

Open http://localhost:3000.

## Tests

    Set-Location E:\InsureCore\frontend
    npm test

## Production build

    Set-Location E:\InsureCore\frontend
    npm run build

## Known limitations
- Backend API integration is not implemented.
- Authentication is not implemented.
- Authorization is not implemented.
- Quote persistence is not implemented.
- Premium calculation is not implemented.
- Policy issuance and renewal are not implemented.
- Secure document storage is not implemented.
- Claim workflow and settlement are not implemented.

These capabilities must not be represented as completed production functionality.