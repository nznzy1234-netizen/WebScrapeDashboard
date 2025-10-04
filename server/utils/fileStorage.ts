import * as fs from 'fs/promises';
import * as path from 'path';

const STORAGE_DIR = path.join(process.cwd(), 'storage');

export async function ensureStorageDir(): Promise<void> {
  try {
    await fs.access(STORAGE_DIR);
  } catch {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
  }
}

export async function saveToFile<T>(filename: string, data: T): Promise<void> {
  await ensureStorageDir();
  const filePath = path.join(STORAGE_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function loadFromFile<T>(filename: string): Promise<T | null> {
  try {
    await ensureStorageDir();
    const filePath = path.join(STORAGE_DIR, filename);
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data) as T;
  } catch {
    return null;
  }
}

export async function fileExists(filename: string): Promise<boolean> {
  try {
    const filePath = path.join(STORAGE_DIR, filename);
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function deleteFile(filename: string): Promise<boolean> {
  try {
    const filePath = path.join(STORAGE_DIR, filename);
    await fs.unlink(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function listFiles(): Promise<string[]> {
  try {
    await ensureStorageDir();
    return await fs.readdir(STORAGE_DIR);
  } catch {
    return [];
  }
}
