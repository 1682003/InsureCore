"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import StatCard from "@/components/StatCard";
import SectionTitle from "@/components/SectionTitle";
import {
  claims,
  formatCurrency,
  isValidQuoteAmount,
  policies,
  products,
  roles
} from "@/lib/demo-data";
import type { UserRole } from "@/types/insurance";

export default function HomePage() {
  const [role, setRole] = useState<UserRole>("policyholder");
  const [notice, setNotice] = useState("");
  const [quoteError, setQuoteError] = useState("");

  const selectedRole = useMemo(
    () => roles.find((item) => item.id === role),
    [role]
  );

  function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setQuoteError("");

    const form = new FormData(event.currentTarget);
    const customerName = String(form.get("customerName") || "").trim();
    const email = String(form.get("email") || "").trim();
    const productId = String(form.get("product") || "");
    const coverage = Number(form.get("coverage"));

    if (customerName.length < 2 || customerName.length > 80) {
      setQuoteError("Customer name must contain 2 to 80 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setQuoteError("Enter a valid email address.");
      return;
    }

    if (!products.some((item) => item.id === productId)) {
      setQuoteError("Select a valid insurance product.");
      return;
    }

    if (!isValidQuoteAmount(coverage)) {
      setQuoteError("Coverage must be between INR 10,000 and INR 10 crore.");
      return;
    }

    setNotice(
      "Frontend validation passed. No quote was created or saved. Backend quote processing is planned for Assessment 02."
    );

    event.currentTarget.reset();
  }

  return (
    <>
      <header className="topbar">
        <div>
          <div className="brand">Insure<span>Core</span></div>
          <small>Digital Insurance Policy & Claims Platform</small>
        </div>
        <span className="badge">PROJECT 12 · DEVELOPMENT</span>
      </header>

      <main className="main">
        <section className="hero">
          <h1>Insurance management, made structured.</h1>
          <p>
            A unified insurance platform foundation for products, quotations,
            policies, underwriting, claims, evidence and settlements.
            Demonstration records are synthetic.
          </p>
          <a className="button button-light" href="#workspace">
            Explore workspace
          </a>
        </section>

        <SectionTitle
          title="Choose a business workspace"
          description="Select one of the six business roles to preview its workspace."
        />

        <div className="role-grid">
          {roles.map((item) => (
            <button
              type="button"
              className="role-card"
              key={item.id}
              aria-pressed={role === item.id}
              onClick={() => {
                setRole(item.id);
                setNotice("");
                setQuoteError("");
              }}
            >
              <div className="icon">{item.icon}</div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <span className="badge">
                {role === item.id ? "Selected" : "Select workspace"}
              </span>
            </button>
          ))}
        </div>

        <section id="workspace">
          <SectionTitle
            title={`${selectedRole?.title} Workspace`}
            description={selectedRole?.description}
          />

          <div className="notice">
            This role selector is a frontend demonstration only. It does not
            authenticate users or grant permissions. Actual authorization
            must be enforced by backend services.
          </div>

          <div className="stats" style={{ marginTop: 18 }}>
            <StatCard label="Synthetic policies" value={String(policies.length)} detail="Local demonstration fixtures" />
            <StatCard label="Synthetic claims" value={String(claims.length)} detail="Local demonstration fixtures" />
            <StatCard label="Insurance products" value={String(products.length)} detail="Sample product catalogue" />
            <StatCard label="Business roles" value={String(roles.length)} detail="Frontend workspace previews" />
          </div>
        </section>

        <SectionTitle
          title="Insurance products"
          description="Initial product catalogue using synthetic fixtures."
        />

        <div className="role-grid">
          {products.map((product) => (
            <article className="role-card" key={product.id}>
              <span className="badge">{product.category}</span>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <small className="muted">{product.id}</small>
            </article>
          ))}
        </div>

        <section className="panel" id="quotes">
          <h2>Quote request</h2>
          <p className="muted">
            Initial frontend form. Browser validation is not a substitute for
            server-side validation, premium calculation or eligibility checks.
          </p>

          <form onSubmit={submitQuote}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="customerName">Customer name</label>
                <input id="customerName" name="customerName" required minLength={2} maxLength={80} placeholder="Synthetic Demo Customer" />
              </div>

              <div className="field">
                <label htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" required maxLength={120} placeholder="customer@example.com" />
              </div>

              <div className="field">
                <label htmlFor="product">Insurance product</label>
                <select id="product" name="product" required defaultValue="">
                  <option value="" disabled>Select product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>{product.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="coverage">Requested coverage (INR)</label>
                <input id="coverage" name="coverage" type="number" min="10000" max="100000000" required placeholder="500000" />
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <button className="button" type="submit">Validate quote form</button>
            </div>
          </form>

          {quoteError && <p className="notice" role="alert" style={{ marginTop: 15 }}>{quoteError}</p>}
          {notice && <p className="success" role="status">{notice}</p>}
        </section>

        <section className="panel" id="policies">
          <h2>Policy overview</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Policy number</th>
                  <th>Customer</th>
                  <th>Product</th>
                  <th>Status</th>
                  <th>Premium</th>
                  <th>Coverage</th>
                  <th>Expiry</th>
                </tr>
              </thead>
              <tbody>
                {policies.map((policy) => (
                  <tr key={policy.policyNumber}>
                    <td>{policy.policyNumber}</td>
                    <td>{policy.customer}</td>
                    <td>{policy.product}</td>
                    <td><span className="badge">{policy.status}</span></td>
                    <td>{formatCurrency(policy.premium)}</td>
                    <td>{formatCurrency(policy.coverage)}</td>
                    <td>{policy.expiryDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" id="claims">
          <h2>Claims review dashboard</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Claim number</th>
                  <th>Policy</th>
                  <th>Claim type</th>
                  <th>Requested amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim) => (
                  <tr key={claim.claimNumber}>
                    <td>{claim.claimNumber}</td>
                    <td>{claim.policyNumber}</td>
                    <td>{claim.claimType}</td>
                    <td>{formatCurrency(claim.amount)}</td>
                    <td><span className="badge">{claim.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel" id="underwriting">
          <h2>Underwriting review preview</h2>
          <p className="muted">
            Presentation placeholder only. Actual risk assessment, eligibility
            rules, approval permissions and decision history are not implemented.
          </p>
          <div className="notice">No automated underwriting decision is made by this frontend.</div>
        </section>

        <section className="panel" id="documents">
          <h2>Claims evidence selection</h2>
          <p className="muted">
            File selection only. No file is uploaded or stored. Secure upload,
            ownership checks, file verification, size limits and storage
            permissions are required before real use.
          </p>
          <div className="field">
            <label htmlFor="evidence">Select demonstration evidence file</label>
            <input id="evidence" type="file" accept=".pdf,.jpg,.jpeg,.png" />
          </div>
        </section>

        <section className="panel" id="reports">
          <h2>Administrator reporting preview</h2>
          <div className="stats">
            <StatCard label="Products" value="04" detail="Sample catalogue" />
            <StatCard label="Policies" value="03" detail="Synthetic records" />
            <StatCard label="Claims" value="03" detail="Synthetic records" />
            <StatCard label="Environment" value="Demo" detail="Not production" />
          </div>
        </section>

        <section className="panel">
          <h2>Assessment 01 scope</h2>
          <ul className="muted">
            <li>Next.js App Router frontend foundation.</li>
            <li>Six role-oriented workspace previews.</li>
            <li>Quote form with client-side validation.</li>
            <li>Synthetic product, policy and claim tables.</li>
            <li>Claims evidence file-selection interface.</li>
            <li>Administrator reporting preview.</li>
          </ul>
        </section>
      </main>

      <footer className="footer">
        InsureCore · Orion LMS Project 12 · Educational project · Synthetic data only
      </footer>
    </>
  );
}