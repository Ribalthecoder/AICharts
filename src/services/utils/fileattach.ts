// utils/fileAttachmentUtils.ts

export interface AnalyzeFileDependencies {
  // State variables
  threadId: string | null;
  datasetId: string;
  
  // State setters
  setMessages: React.Dispatch<React.SetStateAction<any[]>>;
  setChatHistory: React.Dispatch<React.SetStateAction<any[]>>;
  setThreadId: React.Dispatch<React.SetStateAction<string | null>>;
  
  // Current state
  messages: any[];
  chatHistory: any[];
  
  // Required functions
  uploadFileToOpenAI: (file: any) => Promise<string>;
  saveChat: (datasetId: string, chatData: any) => Promise<void>;
}

export interface ChatMessage {
  text: string;
  isUser: boolean;
  isError?: boolean;
  isSending?: boolean;
  isSent?: boolean;
  isAnalysis?: boolean;
  attachments?: any[];
}
export interface FileAttachment {
  uri: any;
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  base64?: string;
}

// Supported file types
export const ALLOWED_FILE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png', 
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
];

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Validate file type and size
 */
export const validateFile = (file: File): string | null => {
  if (!ALLOWED_FILE_TYPES.includes(file.type)) {
    return `File type "${file.type}" is not supported. Please upload images, PDFs, or text files.`;
  }
  
  if (file.size > MAX_FILE_SIZE) {
    return `File size must be less than ${MAX_FILE_SIZE / (1024 * 1024)}MB. Current size: ${(file.size / (1024 * 1024)).toFixed(2)}MB`;
  }
  
  return null;
};

/**
 * Convert file to FileAttachment object
 */
export const processFile = (file: File): Promise<FileAttachment> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const fileAttachment: FileAttachment = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        type: file.type,
        size: file.size,
        url: URL.createObjectURL(file),
        uri: URL.createObjectURL(file), // ADD THIS LINE
        base64: e.target?.result as string
      };
      resolve(fileAttachment);
    };
    
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsDataURL(file);
  });
};
export const processFiles = async (files: File[]): Promise<{
  successful: FileAttachment[];
  errors: string[];
}> => {
  const successful: FileAttachment[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const validationError = validateFile(file);
    if (validationError) {
      errors.push(`${file.name}: ${validationError}`);
      continue;
    }

    try {
      const fileAttachment = await processFile(file);
      successful.push(fileAttachment);
    } catch (error) {
      errors.push(`${file.name}: Failed to process file`);
    }
  }

  return { successful, errors };
};

/**
 * Prepare file for OpenAI API
 */

export const prepareFileForOpenAI = (file: FileAttachment) => {
  if (file.type.startsWith('image/')) {
    // For images, send directly for visual analysis
    return {
      type: 'image_url' as const,
      image_url: {
        url: file.base64 || file.url
      }
    };
  } else {
    // For all other files, provide a universal analysis prompt
    return {
      type: 'text' as const,
      text: `I have uploaded a file: "${file.name}" (${formatFileSize(file.size)}, ${file.type}).

Please help me analyze this file. I need you to:

1. **If it contains charts/graphs**: Provide detailed chart analysis including:
   - Chart type and structure
   - Key trends and patterns
   - Data insights and findings
   - Notable peaks, valleys, or outliers
   - Recommendations based on the data

2. **If it contains raw data (like CSV, Excel, etc.)**: 
   - Organize and present the data in a clear, structured format
   - Identify data columns and their types
   - Provide summary statistics if applicable
   - Suggest appropriate visualizations for this data

3. **If it contains text/documents**:
   - Summarize the key content
   - Extract any data points or numerical information
   - Organize findings in a clear format

Since I cannot directly read the file content, please guide me on how to share the data with you so you can provide the analysis I need.`
    };
  }
};
/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Clean up file URLs to prevent memory leaks
 */
export const cleanupFileUrls = (files: FileAttachment[]): void => {
  files.forEach(file => {
    if (file.url && file.url.startsWith('blob:')) {
      URL.revokeObjectURL(file.url);
    }
  });
};

/**
 * Get file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  return filename.split('.').pop()?.toLowerCase() || '';
};

/**
 * Check if file is an image
 */
export const isImageFile = (file: FileAttachment): boolean => {
  return file.type.startsWith('image/');
};

/**
 * Generate chart analysis prompt based on attached files
 */
export const generateChartAnalysisPrompt = (files: FileAttachment[]): string => {
  const imageFiles = files.filter(isImageFile);
  const otherFiles = files.filter(f => !isImageFile(f));

  let prompt = `Please analyze the uploaded file(s) and provide comprehensive insights:

`;

  if (imageFiles.length > 0) {
    prompt += `**IMAGES (${imageFiles.length} file(s)):**
Analyze any charts, graphs, or visual data in the images. Provide:
- Chart type identification and structure analysis
- Trend analysis and pattern recognition
- Key data points and statistical insights
- Comparative analysis between different data series
- Actionable recommendations based on findings

`;
  }

  if (otherFiles.length > 0) {
    prompt += `**DATA FILES (${otherFiles.length} file(s)): ${otherFiles.map(f => f.name).join(', ')}**
For these files, please help me:
- Extract and organize the data in a clear, readable format
- Identify the data structure and key variables
- Provide summary statistics and insights
- Recommend the best chart types for visualization
- Suggest analysis approaches for this type of data

`;
  }

  prompt += `**OUTPUT FORMAT REQUESTED:**
1. **Data Summary**: Clear organization of the information
2. **Key Insights**: Main findings and patterns
3. **Visualization Recommendations**: Suggested chart types
4. **Actionable Conclusions**: What the data tells us

Please provide thorough analysis regardless of file format - I want comprehensive insights into the data.`;

  return prompt;
};
