-- Sample listings for the assessment dashboard. Prices are in cents and times are UTC.
INSERT INTO "Event" ("eventCode", "name", "venue", "category", "dateTime", "ticketPrice", "seatsAvailable")
VALUES
  ('DEMO-JAZZ-01', 'Rooftop Jazz Sessions', 'Skyline Terrace', 'Concert', '2027-01-16T19:00:00.000Z', 2500, 80),
  ('DEMO-DESIGN-01', 'Design After Hours', 'Civic Studio', 'Workshop', '2027-01-21T18:30:00.000Z', 1500, 32),
  ('DEMO-THEATRE-01', 'One-Act Play Festival', 'Lantern Theatre', 'Theatre', '2027-01-23T18:00:00.000Z', 3200, 65),
  ('DEMO-RUN-01', 'Riverside Community 5K', 'Riverside Park', 'Sports', '2027-01-30T08:00:00.000Z', 1000, 120),
  ('DEMO-TECH-01', 'Open Source Meetup', 'Innovation Hall', 'Technology', '2027-02-04T17:30:00.000Z', 0, 60),
  ('DEMO-FILM-01', 'Independent Shorts Night', 'Arcade Cinema', 'Film', '2027-02-06T19:30:00.000Z', 1200, 48)
ON CONFLICT ("eventCode") DO NOTHING;
