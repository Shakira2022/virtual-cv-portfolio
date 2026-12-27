# One ngrok address for the portfolio and test apps

Public address: `https://acrobat-semifinal-ecard.ngrok-free.dev`

The tunnel continues forwarding to `http://localhost:3000`. Port 3000 now belongs to a small local gateway. The portfolio always stays available at `/portfolio`, while an authorised test session opens the running app at the same public address.

```mermaid
flowchart LR
  Visitor[Visitor] --> Ngrok[Existing ngrok address]
  Ngrok --> Gateway[Local gateway :3000]
  Gateway -->|/portfolio and its assets/API| Portfolio[Portfolio :3012]
  Gateway -->|Confirmed time + matching project + visitor cookie| App[Selected app :3001, :3002 or :3003]
  Gateway -->|RVAS API only| RvasApi[RVAS gateway :8080]
  Portfolio --> Database[(Neon PostgreSQL)]
  Gateway --> Database
```

The portfolio and gateway stay running. Accom uses port **3001**, LIVE uses **3002**, RVAS web uses **3003**, and RVAS API uses **8080**. The apps can keep running at the same time. The shared public root serves the project selected in the owner workspace for an active booking; the portfolio remains at `/portfolio`.

## Start the portfolio

Use Node **22.13 or later**. This laptop currently has Node 24.

```powershell
npm run bookings:setup
npm run build
npm start
```

For development, use `npm run dev` instead of the build/start steps. Both commands start the gateway on 3000 and the portfolio on 3012. An existing process on either port must be stopped separately; the launcher does not kill unrelated processes. Keep the existing ngrok tunnel pointing at 3000.

- Public portfolio: `https://acrobat-semifinal-ecard.ngrok-free.dev/portfolio`
- Owner workspace: `https://acrobat-semifinal-ecard.ngrok-free.dev/portfolio/admin/bookings`
- Local owner workspace: `http://127.0.0.1:3000/portfolio/admin/bookings`

The setup command generates an owner password and signing secret in the ignored `.env.local`. The generated password is also in the ignored `.data/owner-access.txt`; it is not printed or bundled into the browser. Re-running setup keeps existing credentials. Restart the portfolio after changing environment settings.

## Run a requested app

In the owner workspace, select **Start LIVE**, **Start RVAS**, or **Start Accom**. The local launcher uses the three project folders on this laptop. It starts the required local services, waits for the web app to respond on its own port, then marks that project available at the shared ngrok address. It does not stop the portfolio or another app. Docker Desktop must be running for Accom and RVAS. LIVE needs its Ollama and translation services configured; its existing startup script checks them.

The Start controls work only while the portfolio is running on this laptop. Set `BOOKING_PUBLIC_URL` to the ngrok origin and keep the tunnel forwarding to port 3000. A visitor with an active confirmed booking sees **Open project** in My test sessions after the owner starts the matching app. The booking sheet checks again automatically while waiting; a direct link is also included in the start email. If an app starts after the session begins, a fresh access email is sent. An email link still requires the visitor's guest account on that browser and only opens during the confirmed time.

In the owner workspace:

1. Review the visitor's project, name, preferred date/time, and requested features.
2. Confirm a start time and duration. Optionally add instructions. All displayed times use Johannesburg (SAST, UTC+2). Requested and confirmed windows cannot overlap, including sessions for different projects. Changing a time releases the original window if the new one is available.
3. Select the matching **Start** button and wait for the owner workspace to report that the project is ready.
4. If you manually start a different project, use **What's running now?** to select it and set the shared ngrok origin. Only one project can be selected for public root access at a time.

The Start buttons check that the selected web app responds before marking it ready. The manual selector remains an owner declaration. If the app later stops, the gateway returns an unavailable message with a route back to the portfolio. If ngrok assigns a new address, update `BOOKING_PUBLIC_URL` and restart the portfolio; browser cookies belong to the address on which the booking was made.

## Receiving and confirming requests as the owner

The footer has one account control, labelled with the current guest name or **Owner account**. It opens **Your account**, a single dialog with a **Guest / Owner** selector. Choose **Owner**, enter the password from the private `.data/owner-access.txt` file, and select **Sign in**. Successful sign-in closes the account dialog and leaves the current page in place. Use **Test requests** in the header or **View sessions** in the account dialog to open the booking sheet. It then shows requests from every visitor. The project and session sheets contain no owner sign-in form. Visitors continue to see only their own sessions and cannot approve them.

While signed in as owner, the same dialog offers **View sessions**, **Running app**, and **Sign out**. Owner sign-out preserves a signed-in guest's identity and bookings. Signing out without a remembered guest returns to guest entry in the same dialog. The original `?panel=sessions&owner=1` links select the Owner option when sign-in is needed. Switching account type clears passwords and validation messages. The separate owner-workspace login form has also been removed: **Open account** on that page uses this same dialog and keeps the owner on the workspace after successful sign-in.

Each pending row has **Confirm session**. Choose the confirmed date, time, duration, and an optional message, then select **Confirm time**. The visitor sees the confirmed time and your message through the live connection in their saved-session view. A submitted request immediately holds its one-hour window while awaiting approval. You can change the confirmed time or cancel a request; both actions update availability.

Select **Enable alerts on this device** and allow notifications in the browser prompt. The browser registers this owner device for Web Push. New requests are saved to a persistent notification queue in Neon. The request handler schedules delivery after saving, and the local gateway worker also retries queued deliveries. The notification names the requested project and time, and opens this owner sheet when clicked. The laptop and ngrok must remain online. Browser/OS notification settings also control delivery; see the [Push API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Push_API).

While signed in, new requests also update the pending count in the header and browser tab. An on-page notification appears when a new visitor request arrives. The private `/portfolio/admin/bookings` page remains available for changing which app is running. Its confirmation controls and the sheet use the same records and server authorisation checks.

Push subscriptions and delivery jobs are stored in Neon alongside the bookings. The setup script generates the Web Push keys once and keeps the private key in `.env.local`. Up to five owner devices can register. **Disable alerts on this device** removes that device's subscription. Transient delivery errors retry; expired subscriptions are removed. Saving a visitor request does not depend on push delivery succeeding. Visitor booking emails use the configured SMTP account separately.

## Returning as the visitor

On first arrival, the portfolio stays unmounted while the initial session check runs. With no remembered guest, the welcome dialog is the first view; the portfolio appears only after the guest chooses a name or signs in. The initial guest response also checks owner identity, so the dialog does not wait for the separate owner dashboard request. A failed check shows a retry screen and does not assume the visitor has no session.

The welcome dialog explains why the guest name is remembered. Browsing needs no password. The name is remembered through a private HttpOnly cookie; passwords are not put in browser storage. A remembered guest continues directly into the portfolio without a welcome flash. The **Guest: name** control opens the same dialog to manage or switch the current guest.

The request form remains in the right side of the project walkthrough. It uses the chosen guest name, preferred date/time, and what to test. The first successful booking also creates a password for that guest name. Passwords must be 10–128 characters and are stored as salted scrypt hashes. A protected guest name is unique after normalization; typing another person's name alone never opens their records. Password protection and the booking are committed together, so a failed or unavailable request does not create a password-protected account.

**My test sessions** is available from the header, phone navigation, collection, saved-request confirmation, and contact area. Only the current guest account's requests are returned by the visitor API. On another browser or device, select **Guest** in **Your account**, choose **Sign in** beside **Already booked?**, and enter the guest name and password. Sign-in restores that account's sessions with a new opaque cookie. Sign-out revokes the current cookie and app access. Other signed-in devices retain their own sessions. Forgotten-password email recovery is not configured.

Existing bookings made before guest accounts were introduced remain attached to their original browser cookie. That cookie can claim only its own earlier records. The remembered guest can choose **Protect my sessions** in My test sessions to add a password and enable cross-device return. This migration never matches accounts or bookings by name alone.

Availability loads immediately when a booking form opens and updates when another booking reserves, changes, or releases a time. The scrolling hour/minute picker offers start times to the minute from **09:00 through 18:00 SAST**, inclusive. Each start holds a one-hour window; the latest start is 18:00. Unavailable hours and overlapping minutes are hidden in the picker. If a visitor selects a time and then changes the date, the selection is retained when available; otherwise a visible warning explains that it is unavailable and asks for another time. The availability API returns only start-time options and available/unavailable flags, with no names, guest IDs, project names, or request descriptions. PostgreSQL transactions recheck conflicts at submission time, and a database exclusion constraint independently prevents overlapping held windows across server instances. The one-laptop schedule applies across all projects.

**Change booking** lets a signed-in visitor update the date, time, and requested features on their own pending or upcoming confirmed request. The editor excludes only that visitor's selected booking from its availability check, so its current time can be kept. Saving returns the booking to pending confirmation, immediately holds the new window, releases the previous window, and removes any prior confirmed app access. The owner receives the updated request through the same pending list and notification queue. An outdated editor cannot overwrite a newer owner or visitor update. Cancelled and already-started confirmed sessions cannot be edited; a pending request whose preferred time passed can still be moved into the future.

Owner replies appear in a highlighted **Message from Muhle** area with an unread label and **Mark as read** button. Read state is stored with the booking and follows the guest across signed-in browsers. Changing a reply creates a new version that becomes unread. A read action for an older version cannot acknowledge a newer message. Owners see whether their latest reply has been read. Existing saved replies are preserved by an additive database migration and start unread.

The session view receives live change signals and fetches the latest authorized records automatically. It also resynchronizes when the connection returns or the window regains focus, and checks the session start/end boundaries using the server clock. It shows pending, scheduled, waiting for the app, available, ended, or cancelled states. A live link appears only when the owner has confirmed the session, the server's clock is within its time window, and the chosen running project matches the booking. Opening it sets an HttpOnly test-session cookie and redirects to the shared ngrok origin.

The gateway checks that booking on each app request. It never sends the portfolio's visitor or owner cookies to the app. Cancellation, expiry, or changing the running project blocks subsequent app requests; active proxied sockets are rechecked every five seconds. `/portfolio` remains reachable throughout the session. Visitors can return there using browser Back or the portfolio address.

## Storage and availability

The active booking store is Neon PostgreSQL. Guest identities, salted password hashes, guest and owner sessions, bookings, owner replies and read receipts, running-project settings, rate limits, push subscriptions, and queued alerts are persisted in the cloud database. The portfolio APIs and local gateway use the same server-only connection from the ignored `.env.local` file. Database traffic uses certificate-verified TLS. No database credential is sent to the browser.

With `DATABASE_URL` set, PostgreSQL is selected automatically; this laptop also sets `BOOKING_DB_DRIVER=postgres` explicitly. The default database schema is `portfolio`; `BOOKING_DB_SCHEMA` is optional. An explicit `BOOKING_DB_DRIVER=sqlite` remains available for isolated local work, but it does not synchronize changes with Neon. The original SQLite database and private pre-import snapshots remain in the ignored `.data` folder as migration backups. Do not switch back to an old snapshot expecting it to contain later cloud bookings.

For an existing local installation, stop the gateway and portfolio before running `npm run bookings:migrate-neon`. The command takes a consistent SQLite backup, copies every saved field in a single PostgreSQL transaction, verifies the imported values, and records a migration marker. It refuses to overwrite a populated cloud schema. Running it again after a successful import does not overwrite newer cloud records. The verification report contains counts only: [Neon migration review](./neon-migration-review.json).

While the website is served through ngrok, the laptop, portfolio process, gateway, and tunnel must remain online for visitors to reach it. Cloud records remain saved when the laptop is off. App availability additionally depends on the selected app and its backend services running.

## Preparing for Vercel

This change connects storage; it does not deploy the website. Add these **server-only** variables in the Vercel project's environment settings, using the existing values from the private local environment file:

- `DATABASE_URL`: the supplied pooled Neon connection string.
- `BOOKING_DB_DRIVER=postgres` and, only if overridden locally, `BOOKING_DB_SCHEMA`.
- `BOOKING_ADMIN_PASSWORD` and `BOOKING_ADMIN_SESSION_SECRET`: retain the same values so owner credentials stay unchanged.
- `BOOKING_APP_URL`: the public test-app origin used by the local gateway.
- `BOOKING_PUSH_PUBLIC_KEY` and `BOOKING_PUSH_PRIVATE_KEY`: retain the existing pair for registered alert devices.

Keep these variables out of `NEXT_PUBLIC_*`. Vercel does not receive the ignored local environment file from Git. `vercel.json` requests Frankfurt (`fra1`) to match the selected Neon region. PostgreSQL pooling is attached to the Vercel function lifecycle. The cloud runtime refuses to fall back to ephemeral SQLite when `DATABASE_URL` is missing.

Next.js runs an initial alert-delivery attempt after a booking or visitor edit. The local gateway worker provides continuing queue retries while it is running. If only Vercel is running, automatic retries without subsequent traffic need a separately configured scheduled worker; this migration does not provision one.

The existing app-access flow still assumes the portfolio and demo app share one public address. A portfolio hosted on a Vercel domain and an app hosted on a different ngrok domain cannot share the current access cookie. That deployment arrangement requires an additional secure handoff/proxy design before live demo links work across the two addresses. Cloud booking storage, owner review, replies, and visitor sessions do not depend on that separate routing work.

## Validation

`npm run test:bookings` uses an isolated temporary database and loopback upstreams. It covers restart persistence, visitor isolation, time boundaries, overlap rejection, project matching, rate limits, cancellation, gateway routing, and cookie separation. It does not touch the real `.data` folder.

The browser review in [bookings-browser-review.json](./bookings-browser-review.json) exercises the real request form, API, owner sign-in, confirmation, delayed access, shared-address redirect, return visit, and phone layout. Its application upstream is an isolated HTTP target; it does not claim to validate a full LIVE/RVAS/Accom backend deployment.

`npm run test:owner-alerts` checks the persistent push queue, delivery payload, retries, cancellation, expired subscriptions, and destination validation with a fake sender. The [owner browser review](./owner-notifications-browser-review.json) uses separate visitor and owner contexts to verify confirmation within the same sheet, the visitor's updated state, automatic pending counts, on-page alerts, authenticated push registration/removal, and phone layout. It simulates the browser subscription and does not send real external notifications.

Screenshots: [Owner confirms in the sheet](./previews/owner-confirm-in-session-sheet.png), [Visitor sees confirmation](./previews/visitor-confirmed-session.png), [Owner receives a new-request notice](./previews/owner-new-request-alert.png), [Owner phone view](./previews/owner-requests-mobile.png).

`npm run test:guests` covers password-free browsing, first-booking protection, case-insensitive guest recovery, privacy between guests, sign-out revocation, immediate holds, anonymous availability, rescheduling, cancellation, and preservation of earlier cookie-based bookings. The [guest browser review](./guest-browser-review.json) checks the welcome dialog, actual booking form, returning guest sign-in, disabled slots, concurrent requests, and phone layout using an isolated database.

The [session-entry review](./session-entry-browser-review.json) deliberately delays session responses to verify that no homepage appears before the check, that the welcome opens before the separate owner dashboard request finishes, and that returning guests avoid a welcome flash. It also checks first-screen sign-in recovery, failed-check retry, and phone layout. [First view preview](./previews/guest-first-view.png).

The [booking-save review](./booking-save-browser-review.json) delays successful and failed responses to check that every input and sheet control is disabled while saving, except the top close button. It verifies that controls recover after either outcome and after closing a pending request. Responses are intercepted without changing real bookings. [Saving preview](./previews/booking-saving.png).

`npm run test:booking-changes` verifies existing-record migration, private edits, conflicts and rollback, reconfirmation, stale editor rejection, versioned reply acknowledgements, self-exclusion from availability, and the allowed start-time range. The [booking-changes browser review](./booking-changes-browser-review.json) uses an isolated server/database to check the real API, returning guests, new unread replies, the scrolling picker, date-change warnings, saved edits, and phone layout.

The [new-booking time review](./new-booking-time-review.json) checks first-time booking at an individual minute, password creation, a failed save followed by a successful retry, and the close-only save lock. The [phone scroller review](./booking-scroller-focus-review.json) verifies that opening the picker scrolls the selected hour and minute into view. Screenshots: [Highlighted reply](./previews/booking-reply-unread.png), [time scroller](./previews/booking-time-scroller.png), [phone editor](./previews/booking-edit-mobile.png).

The [footer access review](./footer-access-browser-review.json) uses isolated accounts and a temporary database to check the shared guest/owner popup, wrong-password feedback, owner sign-in and revocation, guest booking preservation, direct owner links, and desktop/phone footer layouts. Screenshots: [Desktop footer](./previews/footer-access-desktop.png), [phone footer](./previews/footer-access-mobile.png), [owner popup](./previews/owner-login-popup-desktop.png), [phone owner popup](./previews/owner-login-popup-mobile.png).

The later [unified account review](./unified-account-browser-review.json) checks the single footer entry, role switching within the same dialog, consistent fields and typography, cleared passwords, guest and owner session recovery, and the owner workspace's shared sign-in and data provider. It also exercises real running-app updates and booking confirmation with an isolated database. Current previews: [guest entry](./previews/account-guest-name.png), [guest sign-in](./previews/account-guest-sign-in.png), [owner sign-in](./previews/account-owner-sign-in.png), [phone guest account](./previews/account-guest-mobile.png), [phone owner sign-in](./previews/account-owner-mobile.png).


`npm run test:neon` exercises the PostgreSQL implementation in a fresh, disposable schema on Neon, including concurrent holds, database-level exclusion, account privacy, edits, recovery, versioned replies, access boundaries, rate limits, notification claims, and persistence after reconnect. It removes only its own test schema and sends no external notifications. See [Neon storage review](./neon-storage-review.json). The [Neon browser review](./neon-browser-review.json) checks the unchanged request, edit, owner confirmation, read-receipt, and recovery screens plus HTTP/upgraded gateway routing against isolated cloud records.


## Live booking updates

Bookings, confirmations, cancellations, owner messages, visitor read receipts, running-app changes, and available times update automatically through one authenticated server-sent event connection per visible browser tab. The former Refresh controls are replaced with a small **Live updates** status. No sheet opens because a live event arrives. Guest and owner sign-in also leave the sheet closed; header, account, notification, and direct session links remain explicit ways to open it. A stale sessions URL is cleared during sign-in.

PostgreSQL triggers publish change signals only after their transaction commits. A shared direct Neon listener receives these signals across app instances; ordinary database queries still use the supplied pooled `DATABASE_URL` unchanged. Neon endpoint conversion for the listener is internal and uses the same credentials with certificate-verified TLS. If another database provider requires a different direct endpoint, the optional server-only `BOOKING_LIVE_DATABASE_URL` can supply it. [Neon documents why LISTEN needs a direct connection](https://neon.com/docs/connect/connection-pooling).

The stream carries only empty change signals. Names, descriptions, messages, booking IDs, and account hashes are never streamed. Guest booking changes are scoped to the signed-in account; other guests receive only anonymous availability signals. Record retrieval always goes through the existing authenticated APIs. Stream access is checked initially and every ten seconds, and revoked sessions are disconnected.

Streams reconnect and resynchronize before the configured 60-second function duration. A disconnected browser catches up from Neon when it returns. Hidden tabs close their listener and reconnect when visible; the final subscriber leaving an app instance releases its direct database connection. Visible live tabs keep a Neon listener active and use hosted function capacity. If streaming is blocked, automatic 15-second checks recover updates; offline SQLite mode uses that same fallback. On Vercel, streaming still requires the server environment variables described above. See [Vercel streaming guidance](https://vercel.com/docs/functions/streaming-functions).

The [live browser review](./realtime-booking-review.json) checks separate owner and guest browsers, availability changes, private event scoping, replies and read receipts, offline recovery, bounded stream reconnection, explicit sheet navigation after sign-in, expired authorization, phone layout, and listener cleanup. Only isolated Neon test records are used.
