export interface UploadResult {
  container: string;
  blobName: string;
  url: string;
  size: number;
  contentType: string;
  etag?: string;         
  lastModified?: Date;    
}