import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabaseIfEmpty } from './seedData.js';

async function runSeed() {
  try {
    await connectDB();
    await seedDatabaseIfEmpty({ force: true });
    console.log('Database seeded successfully with LabLoop sample data.');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

runSeed();
