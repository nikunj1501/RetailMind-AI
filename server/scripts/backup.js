const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const { EJSON } = require('bson');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/retailmind_ai';

// Format timestamp: YYYY-MM-DD_HH-mm-ss
function getFormattedTimestamp() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());
  return `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
}

async function createBackup() {
  console.log(`\n======================================================`);
  console.log(`💾 RetailMind AI - Database Backup Utility`);
  console.log(`======================================================`);
  console.log(`Connecting to: ${MONGODB_URI}`);

  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;
    const dbName = db.databaseName;
    console.log(`✅ Connected to database: "${dbName}"\n`);

    // Ensure backups directory exists
    const baseBackupsDir = path.join(__dirname, '../../backups');
    if (!fs.existsSync(baseBackupsDir)) {
      fs.mkdirSync(baseBackupsDir, { recursive: true });
    }

    const timestamp = getFormattedTimestamp();
    const backupFolder = path.join(baseBackupsDir, `backup_${dbName}_${timestamp}`);
    fs.mkdirSync(backupFolder, { recursive: true });

    // Fetch all collections
    const collections = await db.listCollections().toArray();
    // Exclude internal system collections
    const filteredCollections = collections.filter((col) => !col.name.startsWith('system.'));

    console.log(`Found ${filteredCollections.length} collections to back up.\n`);

    const summaryReport = [];
    const consolidatedBackup = {
      _metadata: {
        database: dbName,
        createdAt: new Date().toISOString(),
        timestamp: timestamp,
        mongoUri: MONGODB_URI.replace(/\/\/[^@]*@/, '//***:***@'), // Mask credentials if any
        totalCollections: filteredCollections.length,
        totalDocuments: 0,
      },
      collections: {},
    };

    let totalDocCount = 0;

    for (const colInfo of filteredCollections) {
      const colName = colInfo.name;
      const collection = db.collection(colName);
      const docs = await collection.find({}).toArray();
      const count = docs.length;
      totalDocCount += count;

      // Save individual collection JSON in the timestamped folder
      const colFilePath = path.join(backupFolder, `${colName}.json`);
      fs.writeFileSync(colFilePath, JSON.stringify(docs, null, 2), 'utf-8');

      // Add to consolidated backup
      consolidatedBackup.collections[colName] = docs;

      summaryReport.push({
        Collection: colName,
        Documents: count,
        'File Size (KB)': (fs.statSync(colFilePath).size / 1024).toFixed(2),
        'File Path': path.relative(path.join(__dirname, '../../'), colFilePath),
      });
    }

    consolidatedBackup._metadata.totalDocuments = totalDocCount;

    // 1. Write full_backup.json inside the timestamped folder
    const folderConsolidatedPath = path.join(backupFolder, 'full_backup.json');
    fs.writeFileSync(folderConsolidatedPath, JSON.stringify(consolidatedBackup, null, 2), 'utf-8');

    // 2. Write root-level timestamped backup file: backups/backup_<dbname>_<timestamp>.json
    const rootTimestampedPath = path.join(baseBackupsDir, `backup_${dbName}_${timestamp}.json`);
    fs.writeFileSync(rootTimestampedPath, JSON.stringify(consolidatedBackup, null, 2), 'utf-8');

    // 3. Write / update root-level latest backup file: backups/<dbname>_backup_latest.json
    const rootLatestPath = path.join(baseBackupsDir, `${dbName}_backup_latest.json`);
    fs.writeFileSync(rootLatestPath, JSON.stringify(consolidatedBackup, null, 2), 'utf-8');

    // 4. Write metadata.json inside the folder
    const metadataPath = path.join(backupFolder, 'metadata.json');
    fs.writeFileSync(
      metadataPath,
      JSON.stringify(
        {
          ...consolidatedBackup._metadata,
          summary: summaryReport,
        },
        null,
        2
      ),
      'utf-8'
    );

    console.table(
      summaryReport.map((s) => ({
        Collection: s.Collection,
        Documents: s.Documents,
        'Size (KB)': s['File Size (KB)'],
      }))
    );

    console.log(`\n🎉 Backup Completed Successfully!`);
    console.log(`------------------------------------------------------`);
    console.log(`📊 Summary:`);
    console.log(`   - Database Name    : ${dbName}`);
    console.log(`   - Total Collections: ${filteredCollections.length}`);
    console.log(`   - Total Documents  : ${totalDocCount}`);
    console.log(`------------------------------------------------------`);
    console.log(`📁 Generated Backup Files:`);
    console.log(`   1. Single Backup File (Latest)     : ${path.relative(path.join(__dirname, '../../'), rootLatestPath)}`);
    console.log(`   2. Single Backup File (Timestamped): ${path.relative(path.join(__dirname, '../../'), rootTimestampedPath)}`);
    console.log(`   3. Timestamped Backup Folder       : ${path.relative(path.join(__dirname, '../../'), backupFolder)}`);
    console.log(`------------------------------------------------------\n`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error(`❌ Backup Error:`, error);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(1);
  }
}

createBackup();
