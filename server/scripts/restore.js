const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/retailmind_ai';

// Recursively convert 24-character hex strings in _id fields back to ObjectId
function parseObjectIds(item) {
  if (!item || typeof item !== 'object') return item;
  if (Array.isArray(item)) {
    return item.map(parseObjectIds);
  }
  const result = {};
  for (const [key, value] of Object.entries(item)) {
    if (key === '_id' && typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value)) {
      result[key] = new mongoose.Types.ObjectId(value);
    } else if (value && typeof value === 'object' && value.$oid) {
      result[key] = new mongoose.Types.ObjectId(value.$oid);
    } else if (value && typeof value === 'object' && value.$date) {
      result[key] = new Date(value.$date);
    } else if (typeof value === 'object') {
      result[key] = parseObjectIds(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

async function restoreBackup() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage: node server/scripts/restore.js [backup-file-or-folder] [options]

Options:
  --drop     Drop existing collections before restoring (fresh restore)
  --dry-run  Validate the backup file and show what would be restored without writing
  --help     Show this help message

Examples:
  node server/scripts/restore.js
  node server/scripts/restore.js backups/retailmind_ai_backup_latest.json --drop
  node server/scripts/restore.js backups/backup_retailmind_ai_2026-09-22_16-26-21 --dry-run
`);
    process.exit(0);
  }

  const isDryRun = args.includes('--dry-run');
  const shouldDrop = args.includes('--drop');
  const targetArg = args.find((arg) => !arg.startsWith('--'));

  const defaultBackupFile = path.join(__dirname, '../../backups/retailmind_ai_backup_latest.json');
  const targetPath = targetArg ? path.resolve(process.cwd(), targetArg) : defaultBackupFile;

  console.log(`\n======================================================`);
  console.log(`🔄 RetailMind AI - Database Restore Utility`);
  console.log(`======================================================`);
  console.log(`Target source : ${targetPath}`);
  console.log(`Mode          : ${isDryRun ? 'DRY-RUN (Validation only)' : 'RESTORE'}`);
  console.log(`Drop existing : ${shouldDrop ? 'YES (All existing collections will be cleared)' : 'NO (Existing docs kept)'}`);
  console.log(`Connecting to : ${MONGODB_URI}`);

  if (!fs.existsSync(targetPath)) {
    console.error(`\n❌ Error: Backup target not found at "${targetPath}".`);
    console.log(`Please verify the path or run "npm run backup" first.\n`);
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;
    console.log(`✅ Connected to database: "${db.databaseName}"\n`);

    const stat = fs.statSync(targetPath);
    const collectionsToRestore = {};

    if (stat.isFile()) {
      const fileData = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));
      if (fileData._metadata && fileData.collections) {
        // Consolidated backup format
        Object.assign(collectionsToRestore, fileData.collections);
      } else if (Array.isArray(fileData)) {
        // Single collection file
        const colName = path.basename(targetPath, '.json');
        collectionsToRestore[colName] = fileData;
      } else {
        throw new Error('Unrecognized JSON backup file format.');
      }
    } else if (stat.isDirectory()) {
      // Directory containing collection JSON files
      const files = fs.readdirSync(targetPath);
      for (const file of files) {
        if (!file.endsWith('.json') || file === 'metadata.json' || file === 'full_backup.json') {
          continue;
        }
        const colName = path.basename(file, '.json');
        const colData = JSON.parse(fs.readFileSync(path.join(targetPath, file), 'utf-8'));
        if (Array.isArray(colData)) {
          collectionsToRestore[colName] = colData;
        }
      }
    }

    const collectionNames = Object.keys(collectionsToRestore);
    if (collectionNames.length === 0) {
      console.log('⚠️ No valid collection data found to restore.');
      await mongoose.disconnect();
      process.exit(0);
    }

    console.log(`Restoring ${collectionNames.length} collections...`);
    const summary = [];

    for (const colName of collectionNames) {
      const rawDocs = collectionsToRestore[colName];
      const collection = db.collection(colName);

      if (isDryRun) {
        summary.push({
          Collection: colName,
          'Source Docs': rawDocs.length,
          Status: 'Valid (Dry-Run)',
        });
        continue;
      }

      if (shouldDrop) {
        try {
          await collection.drop();
        } catch (e) {
          // Ignore if collection did not exist
        }
      }

      let restoredCount = 0;
      if (rawDocs.length > 0) {
        const parsedDocs = rawDocs.map(parseObjectIds);
        try {
          const result = await collection.insertMany(parsedDocs, { ordered: false });
          restoredCount = result.insertedCount;
        } catch (err) {
          if (err.writeErrors) {
            restoredCount = (err.result && err.result.nInserted) || rawDocs.length - err.writeErrors.length;
          } else {
            console.error(`Warning on ${colName}:`, err.message);
          }
        }
      }

      summary.push({
        Collection: colName,
        'Source Docs': rawDocs.length,
        'Restored/Inserted': restoredCount,
      });
    }

    console.table(summary);
    console.log(`\n🎉 Database Restore Finished Successfully!\n`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Restore Error:`, error);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(1);
  }
}

restoreBackup();
