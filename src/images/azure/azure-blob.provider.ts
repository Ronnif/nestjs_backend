import { Injectable, InternalServerErrorException, NotFoundException, Logger } from '@nestjs/common';
import { BlobServiceClient, ContainerClient } from '@azure/storage-blob';
import { ConfigService } from '@nestjs/config';
import { UploadResult } from '../interfaces/upload-result.interface';
import { DeleteResult } from '../interfaces/delete-result.interface';

@Injectable()
export class AzureBlobProvider {
  private readonly logger = new Logger(AzureBlobProvider.name);
  private readonly containerClient: ContainerClient;

  constructor(private readonly config: ConfigService) {
    // Lee primero desde configuración (namespaced) y luego fallback a .env
    const connectionString =
      this.config.get<string>('app.azure.connectionString') ??
      process.env.AZURE_STORAGE_CONNECTION_STRING;

    const containerName =
      this.config.get<string>('app.azure.container') ??
      process.env.AZURE_CONTAINER_NAME ??
      'reports';

    if (!connectionString) {
      throw new InternalServerErrorException('Falta AZURE_STORAGE_CONNECTION_STRING');
    }

    try {
      const service = BlobServiceClient.fromConnectionString(connectionString);
      this.containerClient = service.getContainerClient(containerName);
    } catch (e) {
      this.logger.error('Error creando BlobServiceClient', e as any);
      throw new InternalServerErrorException('Azure Blob Storage no está configurado correctamente');
    }
  }

  async upload(file: Express.Multer.File, blobPath: string): Promise<UploadResult> {
  await this.containerClient.createIfNotExists();
  const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);
  const uploadResult = await blockBlobClient.uploadData(file.buffer, {
    blobHTTPHeaders: { blobContentType: file.mimetype },
  });

  // Usa STORAGE_HOST para la URL pública
  const host = process.env.STORAGE_HOST || '10.0.2.2';
  const account = 'devstoreaccount1'; // Puedes obtenerlo de la conexión si lo necesitas
const url = `http://${host}:10000/${account}/${this.containerClient.containerName}/${blobPath}`;

  return {
    container: this.containerClient.containerName,
    blobName: blobPath,
    url, // <-- usa la URL corregida
    size: file.size,
    contentType: file.mimetype,
    etag: uploadResult.etag,
    lastModified: uploadResult.lastModified,
  };
}

  async deleteImage(blobName: string): Promise<DeleteResult> {
    return this.delete(blobName);
  }

  async delete(blobName: string): Promise<DeleteResult> {
    const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);
    const exists = await blockBlobClient.exists();
    if (!exists) {
      throw new NotFoundException('Imagen no encontrada');
    }
    await blockBlobClient.delete();
    return { success: true, message: 'Imagen eliminada correctamente' };
  }
}