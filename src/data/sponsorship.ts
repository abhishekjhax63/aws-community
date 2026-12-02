import type { SponsorCategory } from "../lib/types";

/** Sponsorship categories offered on the public application form. */
export const sponsorshipTypes: SponsorCategory[] = [
  "Financial sponsorship",
  "Technical sponsorship",
  "Event sponsorship",
  "Merchandise sponsorship",
  "Educational partnership",
  "Other collaboration",
];

/** Partnership opportunities presented to prospective sponsors. */
export const sponsorBenefits: Array<{ title: string; body: string }> = [
  { title: "Brand visibility", body: "Recognition across community events, updates and social channels." },
  { title: "Student engagement", body: "Direct access to an engaged, curious student technology audience." },
  { title: "Event collaboration", body: "Co-host workshops, hackathons, sessions and build sprints with the community." },
  { title: "Technical mentorship", body: "Guide student builders through mentoring and hands-on learning." },
  { title: "Innovation support", body: "Back student projects that explore cloud, AI and emerging technology." },
  { title: "Talent networking", body: "Meet emerging talent who are already building on the cloud." },
  { title: "Community engagement", body: "Build a genuine, long-term relationship with the campus community." },
];
