const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const envPath = path.join(root, '.env.local');
let env = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
let generatedPassword;
const hasValue = name => new RegExp('^' + name + '=\\S+', 'm').test(env);
const add = (name, value) => { const pattern = new RegExp('^' + name + '=([^\\r\\n]*)', 'm'); if (!hasValue(name)) { env = pattern.test(env) ? env.replace(pattern, name + '=' + value) : env + '\n' + name + '=' + value + '\n'; return true; } return false; };
const password = randomBytes(24).toString('base64url');
if (add('BOOKING_ADMIN_PASSWORD', password)) generatedPassword = password;
add('BOOKING_ADMIN_SESSION_SECRET', randomBytes(48).toString('base64url'));
add('BOOKING_APP_URL', 'https://acrobat-semifinal-ecard.ngrok-free.dev');
add('BOOKING_PUBLIC_URL', 'https://acrobat-semifinal-ecard.ngrok-free.dev');
add('CRON_SECRET', randomBytes(32).toString('base64url'));
if (!hasValue('BOOKING_PUSH_PUBLIC_KEY') && !hasValue('BOOKING_PUSH_PRIVATE_KEY')) {
  const keys = require('web-push').generateVAPIDKeys();
  add('BOOKING_PUSH_PUBLIC_KEY', keys.publicKey); add('BOOKING_PUSH_PRIVATE_KEY', keys.privateKey);
}
fs.writeFileSync(envPath, env, { mode: 0o600 });
const directory = path.join(root, '.data');
fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
if (generatedPassword) fs.writeFileSync(path.join(directory, 'owner-access.txt'), 'Owner page: /portfolio/admin/bookings\nOwner password: ' + generatedPassword + '\n\nKeep this file private. It is ignored by Git.\n', { mode: 0o600 });
console.log('Booking settings saved in .env.local.');
console.log(generatedPassword ? 'Your new owner password is in .data/owner-access.txt. It was not printed.' : 'Existing owner credentials were kept.');
console.log('Start the portfolio with npm run dev or npm run build followed by npm start.');
