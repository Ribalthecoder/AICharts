
const functions = require('firebase-functions');
const admin = require('firebase-admin');

// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();
const auth = admin.auth();

/**
 * Cloud Function to migrate datasets from anonymous account to authenticated account
 */
exports.migrateDatasets = functions.https.onCall(async (data, context) => {
  console.log('🔄 Dataset migration function called');
  
  try {
    // 1. AUTHENTICATION & VALIDATION
    if (!context.auth) {
      console.error('❌ No authentication context');
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { fromUid, toUid } = data;
    const currentUserUid = context.auth.uid;

    // Validate input parameters
    if (!fromUid || !toUid) {
      throw new functions.https.HttpsError(
        'invalid-argument', 
        'Both fromUid and toUid are required'
      );
    }

    // Security: Ensure the current user is the target user
    if (currentUserUid !== toUid) {
      console.error(`❌ Security violation: Current user ${currentUserUid} != target user ${toUid}`);
      throw new functions.https.HttpsError(
        'permission-denied', 
        'You can only migrate data to your own account'
      );
    }

    console.log(`🔄 Starting migration: ${fromUid} → ${toUid}`);

    // 2. LOAD DATASETS FROM BOTH ACCOUNTS
    console.log('📂 Loading datasets from both accounts...');
    
    const anonymousDatasets = await loadUserDatasets(fromUid);
    console.log(`📂 Anonymous datasets: ${anonymousDatasets.length}`);
    
    const authDatasets = await loadUserDatasets(toUid);
    console.log(`☁️ Authenticated datasets: ${authDatasets.length}`);

    // 3. MERGE DATASETS INTELLIGENTLY
    console.log('🔄 Merging datasets...');
    const mergeResult = await mergeDatasets(anonymousDatasets, authDatasets, fromUid, toUid);
    
    // 4. SAVE MERGED DATASETS
    console.log('💾 Saving merged datasets...');
    const saveResult = await saveMergedDatasets(toUid, mergeResult.mergedDatasets);
    
    // 5. CLEANUP ANONYMOUS DATA
    console.log('🧹 Cleaning up anonymous data...');
    await cleanupAnonymousData(fromUid);
    
    // 6. RETURN RESULT
    const result = {
      success: true,
      message: 'Migration completed successfully',
      statistics: {
        originalAnonymous: anonymousDatasets.length,
        originalAuthenticated: authDatasets.length,
        finalMerged: mergeResult.mergedDatasets.length,
        added: mergeResult.addedCount,
        duplicatesSkipped: mergeResult.duplicatesSkipped,
        saved: saveResult.savedCount,
        errors: saveResult.errorCount
      },
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    };
    
    console.log('✅ Migration completed:', result.statistics);
    return result;

  } catch (error) {
    console.error('❌ Migration failed:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError(
      'internal', 
      `Migration failed: ${error.message}`
    );
  }
});

/**
 * Load all datasets for a specific user
 */
async function loadUserDatasets(uid) {
  try {
    const datasetsRef = db.collection('users').doc(uid).collection('datasets');
    const snapshot = await datasetsRef.get();
    
    const datasets = [];
    snapshot.forEach(doc => {
      const data = doc.data();
      // Only include datasets with valid names
      if (data.name && data.name.trim().length > 0 && doc.id !== 'welcome') {
        datasets.push({
          id: doc.id,
          ...data
        });
      }
    });
    
    return datasets;
  } catch (error) {
    console.error(`❌ Error loading datasets for ${uid}:`, error);
    return [];
  }
}

/**
 * Intelligently merge datasets from anonymous and authenticated accounts
 */
async function mergeDatasets(anonymousDatasets, authDatasets, fromUid, toUid) {
  const mergedDatasets = [...authDatasets]; // Start with authenticated datasets
  let addedCount = 0;
  let duplicatesSkipped = 0;
  
  for (const anonDataset of anonymousDatasets) {
    // Check for duplicates using multiple criteria
    const isDuplicate = authDatasets.some(authDataset => 
      // Same ID
      authDataset.id === anonDataset.id ||
      // Same name and similar structure
      (authDataset.name === anonDataset.name && 
       authDataset.fileType === anonDataset.fileType) ||
      // Same name and file URL (if both exist)
      (authDataset.name === anonDataset.name && 
       authDataset.fileUrl && anonDataset.fileUrl &&
       authDataset.fileUrl === anonDataset.fileUrl)
    );
    
    if (!isDuplicate) {
      // Create migrated dataset with new metadata
      const migratedDataset = {
        ...anonDataset,
        // Ensure unique ID
        id: anonDataset.id || `migrated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        // Add migration metadata
        migrationInfo: {
          migratedFrom: fromUid,
          migratedTo: toUid,
          migratedAt: admin.firestore.FieldValue.serverTimestamp(),
          originalId: anonDataset.id,
          method: 'cloud_function'
        },
        // Update timestamps
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        // Ensure required fields exist
        name: anonDataset.name || `Dataset_${Date.now()}`,
        description: anonDataset.description || '',
        fileType: anonDataset.fileType || 'document',
        createdAt: anonDataset.createdAt || admin.firestore.FieldValue.serverTimestamp(),
        // Ensure data property exists
        data: anonDataset.data || []
      };
      
      mergedDatasets.push(migratedDataset);
      addedCount++;
      
      console.log(`➕ Adding dataset: ${anonDataset.name || anonDataset.id}`);
    } else {
      duplicatesSkipped++;
      console.log(`⏭️ Skipping duplicate: ${anonDataset.name || anonDataset.id}`);
    }
  }
  
  return {
    mergedDatasets,
    addedCount,
    duplicatesSkipped
  };
}

/**
 * Save merged datasets to the authenticated user's account
 */
async function saveMergedDatasets(uid, datasets) {
  let savedCount = 0;
  let errorCount = 0;
  
  // Use batched writes for better performance (max 500 per batch)
  const batchSize = 500;
  const batches = [];
  
  for (let i = 0; i < datasets.length; i += batchSize) {
    const batch = db.batch();
    const batchDatasets = datasets.slice(i, i + batchSize);
    
    for (const dataset of batchDatasets) {
      try {
        const docRef = db.collection('users').doc(uid).collection('datasets').doc(dataset.id);
        batch.set(docRef, dataset, { merge: true });
        savedCount++;
      } catch (error) {
        console.error(`❌ Error preparing dataset ${dataset.id}:`, error);
        errorCount++;
      }
    }
    
    batches.push(batch);
  }
  
  // Execute all batches
  try {
    await Promise.all(batches.map(batch => batch.commit()));
    console.log(`✅ Batch writes completed: ${savedCount} datasets`);
  } catch (error) {
    console.error('❌ Batch write failed:', error);
    throw error;
  }
  
  return { savedCount, errorCount };
}

/**
 * Clean up anonymous user data
 */
async function cleanupAnonymousData(fromUid) {
  try {
    console.log(`🧹 Cleaning up data for anonymous user: ${fromUid}`);
    
    // Delete all datasets from anonymous account
    const anonymousDatasetsRef = db.collection('users').doc(fromUid).collection('datasets');
    const snapshot = await anonymousDatasetsRef.get();
    
    if (!snapshot.empty) {
      const batch = db.batch();
      snapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      await batch.commit();
      console.log(`🧹 Deleted ${snapshot.size} anonymous datasets`);
    }
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    // Don't throw - cleanup failure shouldn't fail the migration
  }
}