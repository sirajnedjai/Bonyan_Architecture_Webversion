export const documentCategories = [
  'blueprint',
  'technical',
  'contract',
  'financial',
  'general',
] as const;

export type DocumentCategory = (typeof documentCategories)[number];

export const documentCategoryLabels: Record<DocumentCategory, string> = {
  blueprint: 'Blueprint',
  technical: 'Technical',
  contract: 'Contract',
  financial: 'Financial',
  general: 'General',
};

export const formatFileSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / 1024 ** index;
  const display =
    value >= 10 || index === 0 || Number.isInteger(value)
      ? Math.round(value)
      : value.toFixed(1);

  return `${display} ${units[index]}`;
};

export const documentFileType = ({
  name,
  mime_type,
}: {
  name: string;
  mime_type: string;
}) => {
  const filename = name.toLowerCase();
  if (mime_type.includes('pdf') || filename.endsWith('.pdf')) return 'PDF';
  if (mime_type.startsWith('image/')) return 'Image';
  if (filename.endsWith('.dwg')) return 'DWG';
  if (filename.endsWith('.doc') || filename.endsWith('.docx')) return 'Word';
  if (filename.endsWith('.xls') || filename.endsWith('.xlsx')) return 'Excel';
  return 'File';
};
