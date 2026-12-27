function usesPostgres() {
  const driver = process.env.BOOKING_DB_DRIVER;
  if (driver && !['sqlite', 'postgres'].includes(driver)) throw new Error('Choose sqlite or postgres for BOOKING_DB_DRIVER.');
  if (process.env.VERCEL && (driver === 'sqlite' || !process.env.DATABASE_URL)) throw new Error('Vercel booking storage requires DATABASE_URL.');
  if (driver === 'postgres' && !process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for Postgres booking storage.');
  return driver === 'postgres' || driver !== 'sqlite' && Boolean(process.env.DATABASE_URL);
}
module.exports = { usesPostgres };
