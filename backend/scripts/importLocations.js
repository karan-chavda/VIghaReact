const { pool, testConnection } = require('../config/db');
const { ensureLocationSchema } = require('../config/locationSchema');
const { ensureBaseLocationData, importAllLocations } = require('../utils/locationImport');

async function main() {
  await testConnection();
  await ensureLocationSchema(pool);

  const mode = process.argv.includes('--all') ? 'all' : 'base';
  if (mode === 'all') {
    console.log('Importing complete LGD location hierarchy for all states/UTs...');
    await importAllLocations();
  } else {
    console.log('Importing LGD states, districts, and subdistricts...');
    await ensureBaseLocationData();
    console.log('Base LGD location import complete. Run with --all to cache every village/town/city.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
