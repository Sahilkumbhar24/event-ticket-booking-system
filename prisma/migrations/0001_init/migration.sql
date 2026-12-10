CREATE TABLE "User" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'USER' CHECK ("role" IN ('USER', 'ADMIN'))
);
CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");

CREATE TABLE "Event" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "eventCode" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "venue" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "dateTime" DATETIME NOT NULL,
  "ticketPrice" INTEGER NOT NULL CHECK (typeof("ticketPrice") = 'integer' AND "ticketPrice" >= 0),
  "seatsAvailable" INTEGER NOT NULL CHECK (typeof("seatsAvailable") = 'integer' AND "seatsAvailable" >= 0)
);
CREATE UNIQUE INDEX "Event_eventCode_key" ON "Event" ("eventCode");
CREATE INDEX "Event_dateTime_idx" ON "Event" ("dateTime");

CREATE TABLE "Booking" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
  "userId" INTEGER NOT NULL REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "eventId" INTEGER NOT NULL REFERENCES "Event" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "tickets" INTEGER NOT NULL CHECK (typeof("tickets") = 'integer' AND "tickets" >= 1),
  "totalPrice" BIGINT NOT NULL CHECK (typeof("totalPrice") = 'integer' AND "totalPrice" >= 0),
  "bookedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK ("status" IN ('CONFIRMED', 'CANCELLED'))
);
CREATE INDEX "Booking_userId_bookedAt_idx" ON "Booking" ("userId", "bookedAt");
CREATE INDEX "Booking_eventId_idx" ON "Booking" ("eventId");
