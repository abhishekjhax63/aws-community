import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import { ErrorState, LoadingState, PageHero } from "../components/Page";
import EventCard from "../components/EventCard";
import { getEvents } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { useDocumentTitle } from "../lib/hooks";
import { eventCategories } from "../data/content";
import { isPastEvent, mergePastEvents } from "../data/pastEvents";
import type { CommunityEvent } from "../lib/types";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "upcoming", label: "Upcoming" },
  { id: "registration_open", label: "Registration Open" },
  { id: "completed", label: "Completed" },
] as const;

function matchesStatus(event: CommunityEvent, filterId: string, now: number) {
  if (filterId === "all") return true;
  if (filterId === "upcoming") return Boolean(event.starts_at && new Date(event.starts_at).getTime() >= now);
  if (filterId === "completed") return isPastEvent(event, now);
  return event.registration_status === filterId;
}

export default function Events() {
  useDocumentTitle("Events");
  const { data, loading, error } = useAsync<CommunityEvent[]>((signal) => getEvents(signal), []);
  const [status, setStatus] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");
  const now = Date.now();

  // Database events plus the confirmed past-event archive, de-duplicated.
  const events = useMemo(() => mergePastEvents(data ?? []), [data]);
  const categories = useMemo(() => {
    const fromData = events.map((event) => event.category).filter(Boolean);
    return Array.from(new Set([...eventCategories, ...fromData]));
  }, [events]);

  const past = events.filter((event) =>
    isPastEvent(event, now) &&
    (status === "all" || status === "completed") &&
    (category === "all" || event.category === category),
  );
  const current = events.filter((event) =>
    !isPastEvent(event, now) &&
    matchesStatus(event, status, now) &&
    (category === "all" || event.category === category),
  );
  const hasVisibleEvents = past.length > 0 || current.length > 0;

  return (
    <>
      <PageHero
        index="EVENTS"
        eyebrow="WHAT'S HAPPENING"
        title="Learn something."
        highlight="Build something."
        intro="Workshops, cloud bootcamps, hackathons, tech talks and meetups. Register for what excites you — details and seats live on each event page."
      />

      <section className="section-pad content-section">
        <div className="event-filter-bar">
          <div className="gallery-filters" role="group" aria-label="Filter events by status">
            {STATUS_FILTERS.map((item) => (
              <button
                type="button"
                key={item.id}
                className={status === item.id ? "is-active" : ""}
                onClick={() => setStatus(item.id)}
              >
                {item.label.toUpperCase()}
              </button>
            ))}
          </div>
          <label className="event-category-select">
            <span>CATEGORY</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
              <option value="all">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <LoadingState label="Loading events" />
        ) : error && events.length === 0 ? (
          <ErrorState message={error} />
        ) : !hasVisibleEvents ? (
          <div className="page-state page-state-empty">
            <span className="empty-overline">NO EVENTS IN THIS VIEW</span>
            <h3>Nothing here just yet.</h3>
            <p>Try another filter, or suggest an event you&apos;d like the community to host.</p>
            <Link className="text-link" to="/suggestions">
              Suggest an event <ArrowUpRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {current.length > 0 && (
              <section className="event-group" aria-labelledby="upcoming-events-title">
                <div className="event-group-heading">
                  <span className="eyebrow">WHAT'S NEXT</span>
                  <h2 id="upcoming-events-title">Upcoming events</h2>
                </div>
                <div className="event-grid">
                  {current.map((event, index) => <EventCard key={event.id} event={event} index={index} past={false} />)}
                </div>
              </section>
            )}
            {past.length > 0 && (
              <section className="event-group past-event-group" aria-labelledby="past-events-title">
                <div className="event-group-heading">
                  <span className="eyebrow">BUILT TOGETHER</span>
                  <h2 id="past-events-title">Past events</h2>
                  <p>Workshops and build sessions from the community archive.</p>
                </div>
                <div className="event-grid">
                  {past.map((event, index) => <EventCard key={event.id} event={event} index={index} past />)}
                </div>
              </section>
            )}
          </>
        )}

        <div className="members-foot">
          <p>Don&apos;t see the event you want? Tell us what to host next.</p>
          <Link className="button button-orange" to="/suggestions">
            <CalendarDays size={15} /> Suggest an event
          </Link>
        </div>
      </section>
    </>
  );
}
