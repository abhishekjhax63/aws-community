-- Publish the two confirmed past community events with their dates so they
-- appear in the past-events archive. Dates confirmed as 24 August 2026 and
-- 28 September 2026. Idempotent: inserts when missing, otherwise updates.

insert into public.events (
  title, slug, category, event_format, attendance_note, cover_image_url,
  short_description, full_description, starts_at, registration_status, is_published
)
values
  (
    'Cloud Genesis 1.0 — Guest Lecture Workshop',
    'cloud-genesis-1-0-guest-lecture-workshop',
    'Guest Lecture Workshop',
    'Online event in class',
    '90+ attendees',
    '/assets/gallery/cloud-genesis-1-0-01-workshop.jpeg',
    'An online guest lecture workshop hosted in class, introducing students to cloud computing and AWS fundamentals.',
    'Cloud Genesis 1.0 was an online guest lecture workshop conducted in class. Students were introduced to cloud computing and the AWS fundamentals behind modern applications. Around 90+ students attended the session.',
    '2026-08-24T12:00:00Z',
    'completed',
    true
  ),
  (
    'Prompt2 Pixel — 3 Round Cloud Based Hackathon',
    'prompt2-pixel-3-round-cloud-based-hackathon',
    'Cloud-based Hackathon',
    'Cloud-based hackathon',
    '100+ attendees',
    '/assets/gallery/prompt-to-pixel-01-session.jpeg',
    'A three-round cloud-based hackathon where students turned ideas into working builds on the cloud.',
    'Prompt2 Pixel was a three-round cloud-based hackathon run by the community. Participants moved through every round — from idea to prompt to a working build on the cloud. Around 100+ students took part across the rounds.',
    '2026-09-28T12:00:00Z',
    'completed',
    true
  )
on conflict (slug) do update set
  title = excluded.title,
  category = excluded.category,
  event_format = excluded.event_format,
  attendance_note = excluded.attendance_note,
  cover_image_url = excluded.cover_image_url,
  short_description = excluded.short_description,
  full_description = excluded.full_description,
  starts_at = excluded.starts_at,
  registration_status = 'completed',
  is_published = true,
  updated_at = now();

-- Associate the existing Prompt2 Pixel photographs with its event record.
update public.gallery as gallery
set
  event_id = event.id,
  updated_at = now()
from public.events as event
where event.slug = 'prompt2-pixel-3-round-cloud-based-hackathon'
  and gallery.event_id is null
  and gallery.media_type = 'image'
  and lower(gallery.category) = lower('Prompt to Pixel');
