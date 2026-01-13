import { StyleSheet, Platform, Dimensions } from 'react-native';
const { width } = Dimensions.get('window');

export const styles = StyleSheet.create({
  loadingContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 12,
  paddingHorizontal: 16,
},
loadingDot: {
  width: 8,
  height: 8,
  borderRadius: 4,
  marginHorizontal: 3,
},
aiMessageBubble: {
  backgroundColor: '#f5f5f5',
  padding: 12,
  borderRadius: 18,
  marginVertical: 4,
  maxWidth: '80%',
  alignSelf: 'flex-start',
},
  loadingTextSmall: {
    marginLeft: 8,
    fontSize: 14,
    fontStyle: 'italic',
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  emptyStateSubtitle: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 2,
    opacity: 0.7,
  },
  selectedFilesContainer: {
    marginTop: 16,
  },
  selectedFilesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  selectedFile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  selectedFileName: {
    flex: 1,
    fontSize: 14,
  },
  removeFileButton: {
    padding: 4,
    borderRadius: 4,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  descriptionInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  uploadSection: {
    marginTop: 8,
  },
  uploadButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modalFooter: {
    padding: 16,
    borderTopWidth: 1,
  },
  saveButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  welcomeText: {
    fontSize: 16,
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 24,
  },
  skipButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  menuButton: {
    padding: 8,
    borderRadius: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  settingsButton: {
    padding: 8,
    borderRadius: 8,
  },

  attachmentPreview: {
    backgroundColor: '#f8f9fa',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    padding: 12,
    maxHeight: 120,
  },
  attachmentCount: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    marginRight: 8,
    maxWidth: 200,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  attachmentImage: {
    width: 32,
    height: 32,
    borderRadius: 4,
    marginRight: 8,
  },
  attachmentFileIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  attachmentInfo: {
    flex: 1,
    marginRight: 8,
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#333',
  },
  attachmentSize: {
    fontSize: 10,
    color: '#666',
  },
  removeButton: {
    padding: 2,
  },
  messageAttachments: {
    marginTop: 8,
    marginLeft: 8,
  },
  messageAttachment: {
    marginBottom: 4,
  },
  messageAttachmentImage: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginBottom: 4,
  },
  messageAttachmentFile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 4,
    padding: 4,
    marginBottom: 4,
  },
  messageAttachmentText: {
    fontSize: 11,
    color: '#333',
    marginLeft: 4,
  },
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  fullScreenLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff'
  },
  loadingAnimation: {
    width: 150,
    height: 150
  },
  loadingText: {
    marginTop: 20,
    fontSize: 16,
    color: '#6c757d'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    zIndex: 10
  },
  thumbnail: {
    width: 40,
    height: 40,
    borderRadius: 8,
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    flex: 1
  },

  chartTypeBadge: {
    backgroundColor: '#e9ecef',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#495057'
  },
  suggestionsContainer: {
    backgroundColor: 'white', // Ensure visible background
    paddingVertical: 4,      // Add vertical padding
  },
  suggestionsScrollContainer: {
    paddingHorizontal: 16,    // Add horizontal padding
    alignItems: 'center',     // Center items vertically
    paddingVertical: 0,
  },
  suggestionPill: {
    backgroundColor: '#f1f3f5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
    height: 36,               // Fixed height for consistency
    justifyContent: 'center', // Center text vertically
  },
  suggestionText: {
    fontSize: 14,
    color: '#495057',
    fontWeight: '500',
    includeFontPadding: false // Remove extra font padding
  },
  messagesContainer: {
    padding: 15,
    paddingTop: 8,
    paddingBottom: 25
  },
  messageContainer: {
    marginBottom: 12
  },
  userMessageContainer: {
    alignItems: 'flex-end'
  },


  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  errorText: {
    color: '#ff6b6b',
    marginLeft: 8,
    marginRight: 12,
    fontSize: 16
  },
  retryButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12
  },
  retryText: {
    color: '#7C3AED',
    fontWeight: '500'
  },
  chartPreview: {
    marginTop: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 10
  },
  mockChart: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e9ecef',
    borderRadius: 8
  },
  mockChartText: {
    color: '#6c757d'
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10
  },
  suggestionButton: {
    backgroundColor: '#f1f3f5',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8
  },
  suggestionButtonText: {
    color: '#7C3AED',
    fontSize: 14
  },
  analyzingContainer: {
    alignItems: 'center',
    marginTop: 20
  },
  analyzingAnimation: {
    width: 100,
    height: 100
  },
  analyzingText: {
    marginTop: 8,
    color: '#6c757d',
    fontSize: 14
  },
  dataPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2
  },
  dataPreviewTitle: {
    fontWeight: '500',
    color: '#495057'
  },
  dataPreview: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12
  },
  dataSample: {
    color: '#6c757d',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace'
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'white',
  },
  input: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    maxHeight: 120,
    marginHorizontal: 8
  },
  attachButton: {
    padding: 8
  },
  sendButton: {
    backgroundColor: '#7C3AED',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  }
});