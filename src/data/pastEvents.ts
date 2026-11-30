import type { CommunityEvent } from "../lib/types";

/**
 * Confirmed past community events. These are real events with confirmed dates,
 * attendance and photographs, bundled so the archive still renders when the
 * community database is not configured in a deployment environment. Database
 * records (when present) are merged on top and de-duplicated by slug/title.
 */
export const pastEvents: CommunityEvent[] = [
  {
    id: "past-cloud-genesis-1-0",
    title: "Cloud Genesis 1.0 — Guest Lecture Workshop",
    slug: "cloud-genesis-1-0-guest-lecture-workshop",
    category: "Guest Lecture Workshop",
    event_format: "Online event in class",
    attendance_note: "90+ attendees",
    cover_image_url: "/assets/gallery/cloud-genesis-1-0-01-workshop.jpeg",
    short_description:
      "An online guest lecture workshop hosted in class, introducing students to cloud computing and AWS fundamentals.",
    full_description:
      "Cloud Genesis 1.0 was an online guest lecture workshop conducted in class. Students were introduced to cloud computing and the AWS fundamentals behind modern applications. Around 90+ students attended the session.",
    agenda: [],
    speakers: [],
    starts_at: "2026-08-24T12:00:00.000Z",
    ends_at: null,
    venue: null,
    eligibility: null,
    registration_deadline: null,
    capacity: null,
    registration_status: "completed",
    important_instructions: null,
  },
  {
    id: "past-prompt2-pixel",
    title: "Prompt2 Pixel — 3 Round Cloud Based Hackathon",
    slug: "prompt2-pixel-3-round-cloud-based-hackathon",
    category: "Cloud-based Hackathon",
    event_format: "Cloud-based hackathon",
    attendance_note: "100+ attendees",
    cover_image_url: "/assets/gallery/prompt-to-pixel-01-session.jpeg",
    short_description:
      "A three-round cloud-based hackathon where students turned ideas into working builds on the cloud.",
    full_description:
      "Prompt2 Pixel was a three-round cloud-based hackathon run by the community. Participants moved through every round — from idea to prompt to a working build on the cloud. Around 100+ students took part across the rounds.",
    agenda: [],
    speakers: [],
    starts_at: "2026-09-28T12:00:00.000Z",
    ends_at: null,
    venue: null,
    eligibility: null,
    registration_deadline: null,
    capacity: null,
    registration_status: "completed",
    important_instructions: null,
  },
];

/** Determines whether an event has already finished (ends_at, falling back to starts_at). */
export function isPastEvent(event: CommunityEvent, now: number = Date.now()) {
  const eventEnd = event.ends_at ?? event.starts_at;
  return Boolean(eventEnd && new Date(eventEnd).getTime() < now);
}

/** Merges the bundled archive with database events, de-duplicated by slug or title. */
export function mergePastEvents(dbEvents: CommunityEvent[]): CommunityEvent[] {
  const slugs = new Set(dbEvents.map((event) => event.slug));
  const titles = new Set(dbEvents.map((event) => event.title.trim().toLowerCase()));
  const merged = [...dbEvents];
  for (const event of pastEvents) {
    if (slugs.has(event.slug) || titles.has(event.title.trim().toLowerCase())) continue;
    merged.push(event);
  }
  return merged;
}
