// src/services/types.ts
// Update your Dataset interface to include userId

export interface Dataset {
  id: string;
  name: string;
  description: string;
  fileUrl: string;
  fileType: 'image' | 'csv' | 'document';
  createdAt: string;
  updatedAt: string;
  userId: string;
  originalFileName?: string; // Add this field to match your HomeScreen interface
}

export interface SelectedFile {
  uri: string;
  fileName: string;
  type?: string;
  size?: number;
}

export interface NewDataset {
  name: string;
  description: string;
  files: SelectedFile[];
  fileType: string;
  allowMultiple: boolean;
}

// If you have other interfaces, keep them here too
export interface ChatMessage {
  [x: string]: any;
  text: string;
  isUser: boolean;
  isError?: boolean;
  isSending?: boolean;
  isSent?: boolean;
  chartData?: any;
}

// Add any other interfaces you might have