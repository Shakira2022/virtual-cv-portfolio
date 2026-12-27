Booking reminder emails
=======================

New requests collect an email address and a choice of 60 or 30 minutes. A saved request immediately queues a receipt explaining that the time still needs confirmation. Owner confirmation sends the confirmed time and any instructions by email. The visitor then receives the chosen reminder and an email at the start. The booking sheet displays the saved address and reminder choice. Existing requests keep their details and can add an address through Change booking.

Changing a booking sends it back for confirmation, suspends the old schedule and sends a revised receipt to the saved address. Cancelled and ended sessions do not send emails; unconfirmed requests receive receipts but no timed reminders. A late worker sends the appropriate current message; it does not send a pre-session reminder after the start. A confirmation inside the reminder window combines both notices into one email. Saving unchanged owner details does not resend a confirmation.

The start email has an Open project button pointing to the portfolio's existing access route. It redirects to the configured ngrok application only for the signed-in guest, during the confirmed session, with the correct project marked as running. On another browser, the visitor first signs in and opens their session. The email does not grant account access by itself. If the project has not started, the email explains that access is waiting for the owner.

Local delivery
--------------

`npm run dev` and `npm start` run the email worker every 15 seconds alongside the gateway. Keep the laptop awake, online and the process running. A separate `npm run bookings:email-worker` is also available, including when the portfolio UI is hosted elsewhere and uses the same Neon database.

Receipts and confirmations also attempt delivery after their saving API request, so they do not wait for the worker's next tick. Failures stay queued for retry. The worker is part of the running process, not a Windows service: after closing the app or restarting the laptop, start `npm run dev` again. Run ngrok against port 3000 to keep email links accessible externally.

The signed-in owner has an Email delivery section in both the sessions sheet and owner workspace. It reports configuration and the last worker check, and provides Send myself a test email. That button only sends to the configured sender mailbox, requires owner sign-in and a same-origin request, and is limited to three tests an hour. The response reports provider acceptance; check the actual inbox or spam folder to verify inbox placement.

The local `.env.local` uses Accom's SMTP host, port, secure setting, username, app password and sender address. These values are server-only and ignored by Git. SMTP uses verified TLS. `BOOKING_PUBLIC_URL` is the public portfolio origin, currently the shared ngrok origin. `BOOKING_APP_URL` and the owner running-app control continue to identify the testing app.

Hosted delivery
---------------

Copy the server environment variables from `.env.local` into the hosting environment, including `DATABASE_URL`, SMTP settings, `BOOKING_PUBLIC_URL` and `CRON_SECRET`. Set `BOOKING_PUBLIC_URL` to the portfolio's actual public origin if hosted separately from ngrok.

A hosted scheduler can call `GET /portfolio/api/internal/booking-emails` every minute with `Authorization: Bearer <CRON_SECRET>`. Do not put the secret in the URL. The endpoint processes one message per invocation and returns 503 on delivery failure or missing configuration, so it can be retried. Scheduling is not installed on an external service by this change. As an alternative, leave the laptop email worker running against Neon.

Vercel's legacy Cron Jobs documentation limits Hobby to once daily, which does not meet these reminder timings. Pro supports per-minute cron. Choose a scheduler that runs every minute, or use the laptop worker; a database connection alone does not run timers. Reference: https://vercel.com/docs/cron-jobs/usage-and-pricing

Delivery records are persisted in `booking_email_deliveries`. Atomic claims prevent concurrent workers from normally sending the same event twice; leases recover interrupted work and failed deliveries back off. SMTP delivery is at least once: a crash after provider acceptance but before recording success can cause a duplicate. Stable Message-ID headers help identify a repeated event. Delivery ultimately depends on the mail provider and recipient mailbox; SMTP acceptance is not proof of inbox placement.

Verification
------------

`npm run test:booking-emails` checks isolated SQLite data; `node scripts/verify-booking-emails.cjs --postgres` checks an isolated temporary Neon schema. Both use an injected mail transport and send no real email. SMTP authentication can be verified separately without sending a message.

On 26 December 2026, the configured SMTP provider accepted a real test email through the owner UI. The investigation found no running reminder worker, no prior delivery attempts, and an old unconfirmed request with an email address. No booking was silently confirmed or moved. Its owner must confirm a future time, or the visitor can change the request, before a timed reminder becomes eligible.
