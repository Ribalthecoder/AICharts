// 1. FIXED: Enhanced File Picker with Persistent Access (src/services/filepicker.ts)
import DocumentPicker, {
  types,
  DocumentPickerResponse,
} from 'react-native-document-picker';
import RNFS from 'react-native-fs';

const getFileInfo = (file: DocumentPickerResponse) => {
  let fileName = file.name || 'document';
  let mimeType = file.type || 'application/octet-stream';
  let extension = '';

  if (fileName && fileName.includes('.')) {
    const parts = fileName.split('.');
    extension = parts[parts.length - 1].toLowerCase();
  } else {
    const mimeToExt: { [key: string]: string } = {
      'text/csv': 'csv',
      'application/pdf': 'pdf',
      'application/vnd.ms-excel': 'xls',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
      'text/plain': 'txt',
      'application/json': 'json',
      'text/html': 'html',
      'text/css': 'css',
      'application/javascript': 'js',
      'text/javascript': 'js',
      'application/xml': 'xml',
      'text/xml': 'xml',
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'application/zip': 'zip',
      'application/x-tar': 'tar'
    };
    
    extension = mimeToExt[mimeType] || 'txt';
  }

  if (!fileName.endsWith(`.${extension}`)) {
    fileName = `${fileName.replace(/\.[^/.]+$/, '')}.${extension}`;
  }

  return { fileName, mimeType, extension };
};

// NEW: Function to create persistent copy of file
const createPersistentCopy = async (file: DocumentPickerResponse): Promise<DocumentPickerResponse> => {
  const { fileName, mimeType } = getFileInfo(file);
  const timestamp = Date.now();
  const persistentPath = `${RNFS.DocumentDirectoryPath}/uploads/${timestamp}_${fileName}`;
  
  try {
    // Ensure uploads directory exists
    const uploadsDir = `${RNFS.DocumentDirectoryPath}/uploads`;
    const dirExists = await RNFS.exists(uploadsDir);
    if (!dirExists) {
      await RNFS.mkdir(uploadsDir);
    }

    // Copy file to persistent location IMMEDIATELY after selection
    console.log('📁 Creating persistent copy:', { from: file.uri, to: persistentPath });
    await RNFS.copyFile(file.uri, persistentPath);
    
    // Verify copy was successful
    const copyExists = await RNFS.exists(persistentPath);
    if (!copyExists) {
      throw new Error('Failed to create persistent copy');
    }

    const stats = await RNFS.stat(persistentPath);
    console.log('✅ Persistent copy created:', { 
      path: persistentPath, 
      size: stats.size,
      exists: copyExists 
    });

    return {
      ...file,
      uri: persistentPath, // Use persistent path instead of content URI
      name: fileName,
      type: mimeType
    };
  } catch (error) {
    console.error('❌ Failed to create persistent copy:', error);
    // Fallback to original file
    return {
      ...file,
      name: fileName,
      type: mimeType
    };
  }
};

export const pickFile = async (): Promise<DocumentPickerResponse | null> => {
  try {
    const res = await DocumentPicker.pick({
      type: [types.allFiles],
      allowMultiSelection: false,
      copyTo: 'cachesDirectory', // This helps with initial access
    });
    
    const file = res[0];
    // Create persistent copy immediately
    const persistentFile = await createPersistentCopy(file);
    
    return persistentFile;
  } catch (err) {
    if (DocumentPicker.isCancel(err)) {
      console.log('User cancelled file picker');
    } else {
      console.error('DocumentPicker error:', err);
    }
    return null;
  }
};

export const pickMultipleFiles = async (selectionLimit: number = 10): Promise<DocumentPickerResponse[]> => {
  try {
    const res = await DocumentPicker.pick({
      type: [types.allFiles],
      allowMultiSelection: true,
      copyTo: 'cachesDirectory',
    });
    
    // Create persistent copies for all files
    const persistentFiles = await Promise.all(
      res.slice(0, selectionLimit).map(file => createPersistentCopy(file))
    );
    
    return persistentFiles;
  } catch (err) {
    if (DocumentPicker.isCancel(err)) {
      console.log('User cancelled file picker');
    } else {
      console.error('DocumentPicker error:', err);
    }
    return [];
  }
};
