export type ToolId =
  | 'merge'
  | 'split'
  | 'rotate'
  | 'delete-pages'
  | 'watermark'
  | 'page-numbers'
  | 'image-to-pdf'
  | 'text-to-pdf'
  | 'protect'
  | 'sign'
  | 'text-extractor';

export type CategoryId = 'merge-split' | 'modify' | 'convert' | 'security';

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  iconName: string;
}

export interface PDFTool {
  id: ToolId;
  name: string;
  shortDesc: string;
  description: string;
  categoryId: CategoryId;
  iconName: string;
  badge?: string;
}

export interface FileWithState {
  id: string;
  file: File;
  name: string;
  size: number;
  loading: boolean;
  pageCount?: number;
}
