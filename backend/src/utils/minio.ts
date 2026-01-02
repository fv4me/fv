import * as Minio from 'minio';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';

const USE_LOCAL = process.env.USE_LOCAL_STORAGE === 'true' || process.env.MINIO_ENDPOINT === 'local';
const LOCAL_STORAGE_PATH = process.env.LOCAL_STORAGE_PATH || path.join(process.cwd(), 'storage');

let minioClient: any = null;
const BUCKET_NAME = process.env.MINIO_BUCKET || 'documents';

if (!USE_LOCAL) {
  minioClient = new Minio.Client({
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: parseInt(process.env.MINIO_PORT || '9000'),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ROOT_USER || 'minioadmin',
    secretKey: process.env.MINIO_ROOT_PASSWORD || 'minioadmin',
  });
}

export async function initializeMinio() {
  if (USE_LOCAL) {
    // Ensure local storage directory exists
    try {
      if (!fs.existsSync(LOCAL_STORAGE_PATH)) {
        fs.mkdirSync(LOCAL_STORAGE_PATH, { recursive: true });
        console.log(`Local storage directory created at ${LOCAL_STORAGE_PATH}`);
      } else {
        console.log(`Using existing local storage at ${LOCAL_STORAGE_PATH}`);
      }
      return;
    } catch (err) {
      console.error('Local storage init error:', err);
      throw err;
    }
  }

  try {
    const exists = await minioClient.bucketExists(BUCKET_NAME);
    if (!exists) {
      await minioClient.makeBucket(BUCKET_NAME, 'us-east-1');
      console.log(`Bucket '${BUCKET_NAME}' created successfully.`);
    }
  } catch (error) {
    console.error('MinIO initialization error:', error);
    throw error;
  }
}

export async function uploadFile(
  key: string,
  fileStreamOrBuffer: Readable | Buffer | Uint8Array | string,
  size: number,
  mimeType: string
): Promise<void> {
  if (USE_LOCAL) {
    try {
      const destPath = path.join(LOCAL_STORAGE_PATH, key);
      const dir = path.dirname(destPath);
      fs.mkdirSync(dir, { recursive: true });

      if (Buffer.isBuffer(fileStreamOrBuffer) || typeof fileStreamOrBuffer === 'string' || fileStreamOrBuffer instanceof Uint8Array) {
        fs.writeFileSync(destPath, fileStreamOrBuffer as any);
      } else {
        const writeStream = fs.createWriteStream(destPath);
        (fileStreamOrBuffer as Readable).pipe(writeStream);
        await new Promise((resolve, reject) => {
          writeStream.on('finish', resolve);
          writeStream.on('error', reject);
        });
      }
      return;
    } catch (err) {
      console.error('Local upload error:', err);
      throw err;
    }
  }

  try {
    await minioClient.putObject(BUCKET_NAME, key, fileStreamOrBuffer as any, size, {
      'Content-Type': mimeType,
    });
  } catch (error) {
    console.error('MinIO upload error:', error);
    throw error;
  }
}

export async function downloadFile(key: string): Promise<Readable> {
  if (USE_LOCAL) {
    try {
      const filePath = path.join(LOCAL_STORAGE_PATH, key);
      if (!fs.existsSync(filePath)) throw new Error('File not found');
      return fs.createReadStream(filePath);
    } catch (err) {
      console.error('Local download error:', err);
      throw err;
    }
  }

  try {
    return await minioClient.getObject(BUCKET_NAME, key);
  } catch (error) {
    console.error('MinIO download error:', error);
    throw error;
  }
}

export async function deleteFile(key: string): Promise<void> {
  if (USE_LOCAL) {
    try {
      const filePath = path.join(LOCAL_STORAGE_PATH, key);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      return;
    } catch (err) {
      console.error('Local delete error:', err);
      throw err;
    }
  }

  try {
    await minioClient.removeObject(BUCKET_NAME, key);
  } catch (error) {
    console.error('MinIO delete error:', error);
    throw error;
  }
}

export async function listFiles(prefix?: string): Promise<any[]> {
  if (USE_LOCAL) {
    const root = path.join(LOCAL_STORAGE_PATH);
    const results: any[] = [];
    function walk(dir: string) {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const full = path.join(dir, item);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          walk(full);
        } else {
          const rel = path.relative(root, full);
          if (!prefix || rel.startsWith(prefix)) {
            results.push({ name: rel, size: stat.size });
          }
        }
      }
    }
    if (fs.existsSync(root)) walk(root);
    return results;
  }

  return new Promise((resolve, reject) => {
    const objectsList: any[] = [];
    const objectsStream = minioClient.listObjects(BUCKET_NAME, prefix);

    objectsStream.on('data', (obj: any) => {
      objectsList.push(obj);
    });

    objectsStream.on('error', (error: any) => {
      reject(error);
    });

    objectsStream.on('end', () => {
      resolve(objectsList);
    });
  });
}

export default minioClient;
