// Preserve the local SQLite option; hosted deployments use Postgres.
module.exports = require('./storage-config.cjs').usesPostgres() ? require('./booking-postgres.cjs') : require('./booking-sqlite.cjs');
