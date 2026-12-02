import { Link } from "react-router-dom";
import { ArrowRight, Handshake } from "lucide-react";
import { PageHero, ErrorState, LoadingState } from "../components/Page";
import Reveal from "../components/Reveal";
import SponsorShowcase from "../components/SponsorShowcase";
import { sponsorBenefits } from "../data/sponsorship";
import { getSponsors } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { useDocumentTitle } from "../lib/hooks";
import type { Sponsor } from "../lib/types";

export default function Sponsors() {
  useDocumentTitle("Sponsors");
  const { data, loading, error } = useAsync<Sponsor[]>((signal) => getSponsors(signal), []);

  return (
    <>
      <PageHero
        index="SPONSORS"
        eyebrow="PARTNERSHIP"
        title="Build the Future."
        highlight="Together."
        intro="Partner with a student-led community passionate about cloud computing, technology and innovation."
        actions={
          <Link className="button button-orange" to="/sponsors/apply">
            Become a Sponsor <ArrowRight size={15} />
          </Link>
        }
      />

      <section className="section-pad content-section">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">OUR PARTNERS</p>
            <h2>Community sponsors.</h2>
          </div>
        </div>
        {loading ? (
          <LoadingState label="Loading sponsors" />
        ) : error ? (
          <ErrorState message={error} />
        ) : (
          <SponsorShowcase sponsors={data ?? []} />
        )}
      </section>

      <section className="section-pad sponsors-benefits-section">
        <div className="section-index">
          <span>01</span>
          <span className="index-rule" /> WHY PARTNER
        </div>
        <div className="sponsors-benefits-head">
          <p className="eyebrow">
            <Handshake size={13} /> PARTNERSHIP OPPORTUNITIES
          </p>
          <h2>Where a partnership can go.</h2>
          <p>
            We are open to collaboration across sponsorship types. These are the opportunities a
            partnership with the community can explore — nothing more is promised than what we
            agree together.
          </p>
        </div>
        <div className="sponsors-benefits-grid">
          {sponsorBenefits.map((benefit, index) => (
            <Reveal className="sponsor-benefit" key={benefit.title} delay={index * 60}>
              <span className="sponsor-benefit-index">{String(index + 1).padStart(2, "0")}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.body}</p>
            </Reveal>
          ))}
        </div>
        <div className="sponsors-cta">
          <div>
            <h3>Ready to partner with our builders?</h3>
            <p>Submit a sponsorship application and the community team will follow up with you.</p>
          </div>
          <Link className="button button-orange" to="/sponsors/apply">
            Become a Sponsor <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </>
  );
}
