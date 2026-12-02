import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BadgeCheck,
  CircleAlert,
  CircleCheck,
  Loader2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { LoadingState, PageHero } from "../components/Page";
import Reveal from "../components/Reveal";
import BuilderCenterAssembly from "../components/BuilderCenterAssembly";
import { getMyProfile, getMyVerification, submitBuilderCenterVerification } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useDocumentTitle } from "../lib/hooks";
import { formatDate, verificationStatusLabel } from "../lib/format";
import type { BuilderCenterVerification, StudentProfile, VerificationStatus } from "../lib/types";

const BUILDER_CENTER_URL = "https://builder.aws.com/";

const JOURNEY = [
  { step: "01", title: "Visit AWS Builder Center", text: "Open builder.aws.com and explore the official builder community." },
  { step: "02", title: "Create an account or sign in", text: "Register or sign in on the official AWS website — never share your AWS credentials with us." },
  { step: "03", title: "Complete the Builder Center profile", text: "Fill in your builder profile so it can be reviewed." },
  { step: "04", title: "Submit your verification details", text: "Return here and send your community verification request with optional proof." },
  { step: "05", title: "Wait for community admin review", text: "The community team reviews your request and updates your status." },
];

/** True when the student is allowed to (re)submit a verification request. */
function canSubmit(status: VerificationStatus | undefined) {
  return !status || status === "not_submitted" || status === "resubmission_required" || status === "rejected";
}

export default function BuilderCenter() {
  useDocumentTitle("AWS Builder Center");
  const { session, user, loading: authLoading } = useAuth();
  const token = session?.access_token ?? "";

  const verifyRef = useRef<HTMLDivElement | null>(null);
  const [verification, setVerification] = useState<BuilderCenterVerification | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      setStatusLoading(false);
      return;
    }
    let active = true;
    setStatusLoading(true);
    Promise.all([
      getMyVerification(token).catch(() => null),
      getMyProfile(token).catch(() => null),
    ])
      .then(([nextVerification, nextProfile]) => {
        if (!active) return;
        setVerification(nextVerification);
        setProfile(nextProfile);
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, token]);

  function goToVerification() {
    verifyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const formData = new FormData(event.currentTarget);
    setSubmitting(true);
    setNotice("");
    setSubmitError("");
    try {
      const result = await submitBuilderCenterVerification(token, formData);
      setVerification(result);
      setNotice("Your verification request has been submitted for community review.");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "We could not submit your verification.");
    } finally {
      setSubmitting(false);
    }
  }

  const status = verification?.status;
  const signedIn = Boolean(user);
  const showForm = signedIn && canSubmit(status);

  const defaultName = profile?.full_name || profile?.display_name || "";
  const defaultEmail = user?.email ?? "";

  return (
    <>
      <PageHero
        index="BUILDER CENTER"
        eyebrow="AWS BUILDER PROGRAMME"
        title="Your Builder Journey"
        highlight="Starts Here."
        intro="Connect with builders, explore AWS resources, develop your cloud skills and become part of a growing technology community."
        actions={
          <>
            <a
              className="button button-orange"
              href={BUILDER_CENTER_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Explore AWS Builder Center <ArrowUpRight size={16} />
            </a>
            <button className="button button-secondary" type="button" onClick={goToVerification}>
              Submit for Verification <ArrowDownIcon />
            </button>
          </>
        }
      />

      {/* Signature scroll-driven pixel assembly */}
      <BuilderCenterAssembly />

      {/* Verification workflow */}
      <section className="bc-journey section-pad" aria-labelledby="bc-journey-title">
        <div className="section-index">
          <span>02</span>
          <span className="index-rule" /> VERIFICATION WORKFLOW
        </div>
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">
              <Sparkles size={13} /> HOW IT WORKS
            </p>
            <h2 id="bc-journey-title">
              Five steps to become
              <br />
              <em>a verified builder.</em>
            </h2>
          </div>
        </div>
        <ol className="bc-journey-list">
          {JOURNEY.map((item, index) => (
            <Reveal as="li" className="bc-journey-item" key={item.step} delay={index * 70}>
              <span className="bc-journey-step">{item.step}</span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Verification submission */}
      <section className="bc-verify section-pad bg-grid" aria-labelledby="bc-verify-title" ref={verifyRef} id="bc-verify">
        <div className="section-index">
          <span>03</span>
          <span className="index-rule" /> SUBMIT FOR VERIFICATION
        </div>
        <div className="bc-verify-grid">
          <Reveal className="bc-verify-copy">
            <p className="eyebrow">
              <ShieldCheck size={13} /> COMMUNITY VERIFICATION
            </p>
            <h2 id="bc-verify-title">
              Get recognised by
              <br />
              <em>the community.</em>
            </h2>
            <p>
              Community verification confirms that you have an AWS Builder Center profile. It is a
              community-reviewed badge — it is <strong>not</strong> official AWS certification or
              AWS account verification.
            </p>
            <ul className="bc-verify-safety">
              <li>
                <CircleCheck size={15} /> We only review the details you choose to share.
              </li>
              <li>
                <CircleCheck size={15} /> We never ask for AWS passwords, OTPs or access keys.
              </li>
              <li>
                <CircleCheck size={15} /> Proof documents are stored privately with time-limited access.
              </li>
            </ul>

            {statusLoading ? (
              <div className="bc-status-card">
                <Loader2 className="spin" size={18} /> <span>Checking your verification status…</span>
              </div>
            ) : !signedIn ? (
              <div className="bc-status-card">
                <CircleAlert size={18} />
                <div>
                  <strong>Sign in to submit verification</strong>
                  <p>
                    Verification uses your existing community account.{" "}
                    <Link className="text-link" to="/auth/login">
                      Sign in <ArrowUpRight size={13} />
                    </Link>{" "}
                    or{" "}
                    <Link className="text-link" to="/auth/signup">
                      create an account <ArrowUpRight size={13} />
                    </Link>
                    .
                  </p>
                </div>
              </div>
            ) : (
              <div className={`bc-status-card${status === "verified" ? " is-verified" : ""}`}>
                {status === "verified" ? <BadgeCheck size={20} /> : <ShieldCheck size={18} />}
                <div>
                  <span className="bc-status-label">CURRENT STATUS</span>
                  <strong>{verificationStatusLabel(status)}</strong>
                  {verification?.reviewed_at ? (
                    <p>Reviewed {formatDate(verification.reviewed_at)}</p>
                  ) : null}
                  {verification?.admin_note ? <p className="bc-status-note">{verification.admin_note}</p> : null}
                  <p className="bc-status-hint">
                    View this too in your <Link className="text-link" to="/profile">profile</Link>.
                  </p>
                </div>
              </div>
            )}
          </Reveal>

          <Reveal className="bc-verify-panel" delay={90}>
            {statusLoading ? (
              <LoadingState label="Loading verification" />
            ) : !signedIn ? (
              <div className="bc-verify-locked">
                <ShieldCheck size={26} />
                <h3>Sign in to continue</h3>
                <p>The verification form is available to signed-in community members.</p>
                <Link className="button button-orange" to="/auth/login">
                  Sign in <ArrowUpRight size={15} />
                </Link>
              </div>
            ) : !showForm ? (
              <div className="bc-verify-locked">
                <BadgeCheck size={26} />
                <h3>{verificationStatusLabel(status)}</h3>
                <p>
                  {status === "verified"
                    ? "You are already verified by the community. Nothing else is needed."
                    : "Your request is with the community team. You will be able to resubmit if more information is required."}
                </p>
              </div>
            ) : (
              <form className="bc-form" onSubmit={handleSubmit} noValidate>
                <div className="bc-form-head">
                  <UploadCloud size={18} />
                  <span>BUILDER CENTER VERIFICATION</span>
                </div>

                <div className="bc-form-grid">
                  <label>
                    <span>STUDENT NAME</span>
                    <input name="student_name" defaultValue={defaultName} maxLength={120} required placeholder="Your full name" />
                  </label>
                  <label>
                    <span>REGISTERED COMMUNITY EMAIL</span>
                    <input name="email" type="email" defaultValue={defaultEmail} maxLength={254} required readOnly />
                  </label>
                  <label>
                    <span>COLLEGE</span>
                    <input name="college" defaultValue="Amity University Patna" maxLength={160} placeholder="Your college" />
                  </label>
                  <label>
                    <span>COURSE</span>
                    <input name="course" defaultValue={profile?.course ?? ""} maxLength={160} placeholder="e.g. B.Tech CSE" />
                  </label>
                  <label className="bc-form-full">
                    <span>AWS BUILDER CENTER PUBLIC PROFILE URL <em className="bc-optional">optional</em></span>
                    <input name="profile_url" type="url" maxLength={1024} placeholder="https://builder.aws.com/…" />
                  </label>
                  <label className="bc-form-full">
                    <span>NOTES <em className="bc-optional">optional</em></span>
                    <textarea name="notes" maxLength={2000} rows={3} placeholder="Anything the community team should know" />
                  </label>
                  <label className="bc-form-full bc-file">
                    <span>VERIFICATION PROOF <em className="bc-optional">optional · PNG, JPG, WEBP or PDF · max 10 MB</em></span>
                    <input name="file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" />
                  </label>
                </div>

                <label className="bc-consent">
                  <input name="consent_given" type="checkbox" required />
                  <span>
                    I consent to the community team reviewing these details for community
                    verification. I understand this is not official AWS verification.
                  </span>
                </label>

                {notice ? <p className="form-message success">{notice}</p> : null}
                {submitError ? <p className="form-message error" role="alert">{submitError}</p> : null}

                <button className="button button-orange" type="submit" disabled={submitting}>
                  {submitting ? "SUBMITTING…" : "SUBMIT FOR VERIFICATION"}
                  {submitting ? <Loader2 className="spin" size={15} /> : <ShieldCheck size={15} />}
                </button>
                <p className="bc-secret-note">
                  Never share your AWS password, OTP, access key or secret key with anyone — the
                  community team will never ask for them.
                </p>
              </form>
            )}
          </Reveal>
        </div>
      </section>
    </>
  );
}

/** Small downward arrow used on the "Submit for Verification" button. */
function ArrowDownIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 5v14M19 12l-7 7-7-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
