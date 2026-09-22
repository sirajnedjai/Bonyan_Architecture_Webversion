import { describe, expect, it } from 'vitest';
import { formatFileSize } from './office-documents-format';

describe('formatFileSize', () => {
  it('formats bytes safely', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(1048576)).toBe('1 MB');
  });
});
