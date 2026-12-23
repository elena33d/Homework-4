import 'reflect-metadata';
import dataSource from './data-source.js';
async function run() {
  await dataSource.initialize();
  try { await dataSource.runMigrations(); console.log('Migrations applied'); }
  finally { await dataSource.destroy(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
