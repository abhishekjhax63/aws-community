import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Send } from "lucide-react";
import { PageHero } from "../components/Page";
import Reveal from "../components/Reveal";
import { sponsorshipTypes } from "../data/sponsorship";
import { submitSponsorshipApplication } from "../lib/api";
import { useDocumentTitle } from "../lib/hooks";

type Status = "idle" | "sending" | "success" | "error";

export default function SponsorApply() {
  useDocumentTitle("Become a Sponsor");
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setStatus("sending");
    setMessage("");

    const payload = new FormData();
    ["organization_name", "representative_name", "designation", "official_email", "contact_number", "website", "sponsorship_type", "preferred_initiative", "budget_inr", "proposal"].forEach((field) => {
      const value = values.get(field);
      if (typeof value === "string" && value.trim() !== "") payload.append(field, value.trim());
    });
    payload.append("consent_given", values.get("consent_given") ? "true" : "false");
    const document = values.get("document");
    if (document instanceof File && document.size > 0) payload.append("file", document);

    try {
      const result = await submitSponsorshipApplication(payload);
      setReference(result.reference_id);
      setStatus("success");
      form.reset();
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "We could not submit your application.");
    }
  }

  if (status === "success") {
    return (
      <>
        <PageHero index="SPONSORSHIP" eyebrow="APPLICATION RECEIVED" title="Thank you for" highlight="reaching out." intro="Your sponsorship application is with the community team." />
        <section className="section-pad content-section">
          <div className="sponsor-success">
            <span className="success-mark">
              <Check size={22} />
            </span>
            <span className="empty-overline">APPLICATION RECEIVED</span>
            <h3>We&apos;ve got your proposal.</h3>
            <p>
              The community team will review your application and reach out using the contact
              details you provided. Keep this reference ID for any follow-up.
            </p>
            <div className="registration-code">
              <span>YOUR APPLICATION REFERENCE</span>
              <strong>{reference}</strong>
            </div>
            <div className="sponsor-success-actions">
              <Link className="button button-outline" to="/sponsors">
                <ArrowLeft size={15} /> Back to sponsors
              </Link>
              <button className="button button-orange" type="button" onClick={() => { setStatus("idle"); setReference(""); }}>
                Submit another
              </button>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero
        index="SPONSORSHIP"
        eyebrow="BECOME A SPONSOR"
        title="Partner with"
        highlight="our builders."
        intro="Tell us about your organisation and how you would like to partner with the community. Fields marked with a reference are required."
      />

      <section className="section-pad content-section">
        <div className="sponsor-form-layout">
          <Reveal className="sponsor-form-aside">
            <p className="eyebrow">
              <Send size={13} /> APPLICATION
            </p>
            <h2>Sponsorship application.</h2>
            <p>
              Complete the form and the community team will review your proposal. Applications are
              stored securely and are never shown publicly.
            </p>
            <ul className="sponsor-form-notes">
              <li>All submissions are reviewed by the community team.</li>
              <li>Approval does not automatically publish a sponsor — publication is a separate, explicit step.</li>
              <li>Supporting documents (PDF, JPG, PNG or WebP, up to 10 MB) are optional.</li>
            </ul>
          </Reveal>

          <Reveal className="sponsor-form-panel" delay={80}>
            <form className="sponsor-form" onSubmit={handleSubmit}>
              <div className="sponsor-form-grid">
                <label>
                  <span>ORGANISATION / COMPANY NAME *</span>
                  <input name="organization_name" required maxLength={180} placeholder="Your company" />
                </label>
                <label>
                  <span>REPRESENTATIVE NAME *</span>
                  <input name="representative_name" required maxLength={120} placeholder="Full name" />
                </label>
                <label>
                  <span>DESIGNATION *</span>
                  <input name="designation" required maxLength={120} placeholder="e.g. Partnerships Lead" />
                </label>
                <label>
                  <span>OFFICIAL EMAIL *</span>
                  <input name="official_email" type="email" required maxLength={254} placeholder="you@company.com" />
                </label>
                <label>
                  <span>CONTACT NUMBER *</span>
                  <input name="contact_number" type="tel" required minLength={6} maxLength={24} placeholder="+91 …" />
                </label>
                <label>
                  <span>COMPANY WEBSITE</span>
                  <input name="website" type="text" maxLength={400} placeholder="company.com" />
                </label>
                <label>
                  <span>SPONSORSHIP TYPE *</span>
                  <select name="sponsorship_type" required defaultValue="">
                    <option value="" disabled>Choose a sponsorship type</option>
                    {sponsorshipTypes.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>PREFERRED EVENT OR INITIATIVE</span>
                  <input name="preferred_initiative" maxLength={200} placeholder="e.g. an upcoming workshop or hackathon" />
                </label>
                <label>
                  <span>PROPOSED BUDGET (INR, OPTIONAL)</span>
                  <input name="budget_inr" type="number" min={0} step="1000" placeholder="e.g. 50000" />
                </label>
                <label className="is-wide">
                  <span>DETAILED PROPOSAL *</span>
                  <textarea
                    name="proposal"
                    required
                    rows={6}
                    minLength={20}
                    maxLength={6000}
                    placeholder="Describe your proposed partnership, what you would like to support, and any expectations."
                  />
                </label>
                <label className="is-wide">
                  <span>SUPPORTING DOCUMENT (OPTIONAL)</span>
                  <input name="document" type="file" accept=".pdf,image/jpeg,image/png,image/webp" />
                </label>
              </div>

              <label className="consent-label">
                <input type="checkbox" name="consent_given" required />
                I consent to the community team contacting me about this application.
              </label>

              {status === "error" && message ? (
                <p className="form-message error" role="alert">{message}</p>
              ) : null}

              <button className="button button-orange sponsor-form-submit" type="submit" disabled={status === "sending"}>
                {status === "sending" ? "SUBMITTING…" : "SUBMIT APPLICATION"}
                <ArrowRight size={15} />
              </button>
              <small className="privacy-note">
                Your details are stored securely and are only visible to the community team.
              </small>
            </form>
          </Reveal>
        </div>
      </section>
    </>
  );
}
