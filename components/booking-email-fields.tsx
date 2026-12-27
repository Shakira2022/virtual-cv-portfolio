"use client"

export function BookingEmailFields({ email, reminderMinutes, onEmailChange, onReminderChange, disabled }: {
  email: string; reminderMinutes: 30 | 60; onEmailChange: (value: string) => void; onReminderChange: (value: 30 | 60) => void; disabled?: boolean
}) {
  return <div className="booking-email-fields">
    <label>Email for your session reminders<input type="email" name="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" value={email} onChange={event => onEmailChange(event.target.value)} disabled={disabled} aria-describedby="booking-email-help" /></label>
    <label>Remind me before the session<select value={reminderMinutes} onChange={event => onReminderChange(Number(event.target.value) as 30 | 60)} disabled={disabled}><option value={60}>1 hour before</option><option value={30}>30 minutes before</option></select></label>
    <p id="booking-email-help">We will email you when your request is received and when the time is confirmed, then send your chosen reminder and a project link at the start. This email is used for your booking reminders.</p>
  </div>
}
