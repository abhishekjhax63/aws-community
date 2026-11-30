import { Link } from "react-router-dom";
import { ArrowUpRight, Clock, ImageOff, MapPin, Users } from "lucide-react";
import Reveal from "./Reveal";
import { formatDate, humanizeStatus } from "../lib/format";
import { eventPhotoFallback } from "../data/photos";
import type { CommunityEvent } from "../lib/types";

export default function EventCard({ event, index = 0, past }: { event: CommunityEvent; index?: number; past: boolean }) {
  const coverImage = event.cover_image_url || eventPhotoFallback(event.title)?.media_url;
  return (
    <Reveal className="event-card" delay={(index % 3) * 60}>
      <Link className="event-image" to={`/events/${event.slug}`}>
        {coverImage ? (
          <img src={coverImage} alt={`${event.title} event photograph`} loading="lazy" />
        ) : (
          <span className="event-image-empty">
            <ImageOff size={26} />
            {past && <span className="event-image-note">PHOTO TO BE ADDED</span>}
          </span>
        )}
        <span className="event-image-date">{event.starts_at ? formatDate(event.starts_at) : "Date to be confirmed"}</span>
      </Link>
      <div className="event-card-body">
        <div className="event-meta">
          <span>{event.category}</span>
          <span className={`status-badge status-${past ? "completed" : event.registration_status}`}>
            {past ? "Past Event" : humanizeStatus(event.registration_status)}
          </span>
        </div>
        <h3><Link to={`/events/${event.slug}`}>{event.title}</Link></h3>
        <p>{event.short_description}</p>
        <div className="event-facts">
          {event.event_format && <span>{event.event_format}</span>}
          {event.attendance_note && <span><Users size={12} /> {event.attendance_note}</span>}
          {event.starts_at && <span><Clock size={12} /> {formatDate(event.starts_at)}</span>}
          {event.venue && <span><MapPin size={12} /> {event.venue}</span>}
        </div>
        <Link className="text-link event-arrow" to={`/events/${event.slug}`}>
          View event details <ArrowUpRight size={14} />
        </Link>
      </div>
    </Reveal>
  );
}
