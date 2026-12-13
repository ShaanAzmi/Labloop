import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedDatabaseIfEmpty } from './utils/seedData.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    const seeded = await seedDatabaseIfEmpty();
    if (seeded) {
      console.log('Initialized database with LabLoop demo data.');
    }

    app.listen(PORT, () => {
      console.log(`LabLoop server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start LabLoop server:', err);
    process.exit(1);
  }
}

startServer();
