// src/services/utils/mediaPicker.ts
import { launchCamera, launchImageLibrary, CameraOptions, ImageLibraryOptions, PhotoQuality, MediaType } from 'react-native-image-picker';
import { Alert } from 'react-native';
import DocumentPicker from 'react-native-document-picker';
import { FileAttachment } from './fileattach';

type ImageResult = {
  uri: string;
  fileName?: string;
  type?: string;
};

export const pickImage = async (source: 'camera' | 'gallery'): Promise<ImageResult | null> => {
  // Define the options with proper typing
  const options: CameraOptions | ImageLibraryOptions = {
    mediaType: 'photo',
    quality: 1 as PhotoQuality, // Cast to PhotoQuality type
    maxWidth: 1000,
    maxHeight: 1000,
    includeBase64: false,
    includeExtra: false,
  };

  try {
    const response = source === 'camera'
      ? await launchCamera(options)
      : await launchImageLibrary(options);

    if (response.didCancel) {
      return null;
    }

    if (response.errorCode || response.errorMessage) {
      throw new Error(response.errorMessage || 'Unknown error');
    }

    if (!response.assets?.[0]?.uri) {
      throw new Error('No image selected');
    }

    const asset = response.assets[0];
    
    return {
      uri: asset.uri,
      fileName: asset.fileName || `image_${Date.now()}.jpg`,
      type: asset.type || 'image/jpeg',
    };
  } catch (error) {
    console.error('Image picker error:', error);
    throw error;
  }
};

// NEW: Multiple image picker function
export const pickMultipleImages = async (source: 'camera' | 'gallery', selectionLimit: number = 10): Promise<ImageResult[]> => {
  if (source === 'camera') {
    // Camera can only take one photo at a time, so we'll just return single result in array
    const result = await pickImage(source);
    return result ? [result] : [];
  }

  // For gallery, we can select multiple images
  const options: ImageLibraryOptions = {
    mediaType: 'photo',
    quality: 1 as PhotoQuality,
    maxWidth: 1000,
    maxHeight: 1000,
    includeBase64: false,
    includeExtra: false,
    selectionLimit: selectionLimit, // Allow multiple selection
  };

  try {
    const response = await launchImageLibrary(options);

    if (response.didCancel) {
      return [];
    }

    if (response.errorCode || response.errorMessage) {
      throw new Error(response.errorMessage || 'Unknown error');
    }

    if (!response.assets || response.assets.length === 0) {
      throw new Error('No images selected');
    }

    // Convert all assets to ImageResult format
    return response.assets.map((asset, index) => ({
      uri: asset.uri!,
      fileName: asset.fileName || `image_${Date.now()}_${index}.jpg`,
      type: asset.type || 'image/jpeg',
    }));
  } catch (error) {
    console.error('Multiple image picker error:', error);
    throw error;
  }
};

// ✅ FIXED: Now accepts setAttachedFiles as parameter
export const openCamera = (setAttachedFiles: React.Dispatch<React.SetStateAction<FileAttachment[]>>) => {
  const options = {
    mediaType: 'photo' as MediaType,
    quality: 0.8 as PhotoQuality,
    maxWidth: 2000,
    maxHeight: 2000,
  };

  launchCamera(options, (response) => {
    if (response.assets && response.assets[0]) {
      processSelectedFile(response.assets[0], setAttachedFiles);
    }
  });
};

// ✅ FIXED: Now accepts setAttachedFiles as parameter
export const openGallery = (setAttachedFiles: React.Dispatch<React.SetStateAction<FileAttachment[]>>) => {
  const options = {
    mediaType: 'photo' as MediaType,
    quality: 0.8 as PhotoQuality,
    selectionLimit: 0,
  };

  launchImageLibrary(options, (response) => {
    if (response.assets) {
      response.assets.forEach(asset => {
        processSelectedFile(asset, setAttachedFiles);
      });
    }
  });
};

// ✅ FIXED: Now accepts setAttachedFiles as parameter
export const openDocumentPicker = async (setAttachedFiles: React.Dispatch<React.SetStateAction<FileAttachment[]>>) => {
  try {
    const results = await DocumentPicker.pick({
      type: [
        DocumentPicker.types.allFiles, // This allows ALL file types including CSV and PDF
      ],
      allowMultiSelection: true,
    });

    results.forEach(file => {
      processSelectedFile(file, setAttachedFiles);
    });
  } catch (err) {
    if (!DocumentPicker.isCancel(err)) {
      Alert.alert('Error', 'Failed to pick document');
    }
  }
};

// ✅ FIXED: Now accepts setAttachedFiles as parameter and actually calls it
export const processSelectedFile = (
  file: any, 
  setAttachedFiles: React.Dispatch<React.SetStateAction<FileAttachment[]>>
) => {
  // Validate file size (10MB limit)
  const fileSize = file.fileSize || file.size || 0;
  if (fileSize > 10 * 1024 * 1024) {
    Alert.alert('Error', 'File size must be less than 10MB');
    return;
  }

  const fileAttachment: FileAttachment = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name: file.fileName || file.name || 'file',
    type: file.type || 'unknown',
    size: fileSize,
    url: file.uri,
    uri: file.uri,
  };

  // ✅ FIXED: Now actually calls setAttachedFiles
  setAttachedFiles(prev => [...prev, fileAttachment]);
  console.log('✅ File attached successfully:', fileAttachment.name);
};

export const convertImageToBase64 = async (imageUri: string): Promise<string> => {
  try {
    const response = await fetch(imageUri);
    const blob = await response.blob();

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to convert image to base64'));
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error converting image to base64:', error);
    throw error;
  }
};