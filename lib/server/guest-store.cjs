module.exports = require('./storage-config.cjs').usesPostgres() ? require('./guest-postgres.cjs') : require('./guest-sqlite.cjs');
