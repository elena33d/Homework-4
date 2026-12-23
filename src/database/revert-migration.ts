import 'reflect-metadata';
import dataSource from './data-source.js';
async function revert() {
  await dataSource.initialize();
  try { await dataSource.undoLastMigration(); console.log('Last migration reverted'); }
  finally { await dataSource.destroy(); }
}
revert().catch(error => { console.error(error); process.exitCode = 1; });
