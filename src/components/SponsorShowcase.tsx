import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { initialsFor } from "../lib/format";
import type { Sponsor } from "../lib/types";

function SponsorCard({ sponsor, index }: { sponsor: Sponsor; index: number }) {
  const period = [sponsor.period_start?.slice(0, 4), sponsor.period_end?.slice(0, 4)]
    .filter(Boolean)
    .join(" – ");
  return (
    <article className="sponsor-card" style={{ transitionDelay: `${index * 70}ms` }}>
      <div className="sponsor-card-media">
        {sponsor.logo_url ? (
          <img src={sponsor.logo_url} alt={`${sponsor.company_name} logo`} loading="lazy" />
        ) : (
          <span className="sponsor-card-initials" aria-hidden="true">{initialsFor(sponsor.company_name)}</span>
        )}
      </div>
      <div className="sponsor-card-body">
        <span className="sponsor-card-category">{sponsor.category}</span>
        <h3>{sponsor.company_name}</h3>
        {sponsor.description ? <p>{sponsor.description}</p> : null}
        {period ? <span className="sponsor-card-period">PARTNERED {period}</span> : null}
      </div>
      {sponsor.website ? (
        <a className="sponsor-card-link" href={sponsor.website} target="_blank" rel="noopener noreferrer">
          Visit website <ArrowUpRight size={14} />
        </a>
      ) : null}
    </article>
  );
}

/**
 * Renders the published sponsors, or a professional empty state when the
 * community has no sponsors yet. No placeholder or fabricated logos ever
 * appear — the empty state is honest about the current status.
 */
export default function SponsorShowcase({
  sponsors,
  compact = false,
}: {
  sponsors: Sponsor[];
  compact?: boolean;
}) {
  if (sponsors.length === 0) {
    return (
      <div className={compact ? "sponsor-empty compact" : "sponsor-empty"}>
        <span className="empty-overline">CURRENT SPONSOR STATUS</span>
        <h3>Become Our First Sponsor</h3>
        <p>
          We currently have no sponsors. Your organisation could be the first to partner with a
          student-led community passionate about cloud computing, technology and innovation.
        </p>
        <Link className="button button-orange" to="/sponsors/apply">
          Become a Sponsor <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  return (
    <div className="sponsor-grid">
      {sponsors.map((sponsor, index) => (
        <SponsorCard key={sponsor.id} sponsor={sponsor} index={index} />
      ))}
    </div>
  );
}
