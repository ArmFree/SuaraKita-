import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const NEWS_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/news');

if (!fsSync.existsSync(NEWS_UPLOADS_DIR)) {
  fsSync.mkdirSync(NEWS_UPLOADS_DIR, { recursive: true });
}

export const NEWS_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_IMAGE_MIMES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function hasValidImageMagicBytes(buffer, mimetype) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary?.cloudName &&
      env.cloudinary?.apiKey &&
      env.cloudinary?.apiSecret
  );
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: NEWS_IMAGE_MAX_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_IMAGE_MIMES[file.mimetype] || !ALLOWED_IMAGE_EXTS.has(ext)) {
      const err = new Error('Format foto berita harus JPG, JPEG, PNG, atau WEBP.');
      err.statusCode = 400;
      return cb(err, false);
    }
    return cb(null, true);
  },
});

export function handleNewsImageUpload(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  upload.single('cover_image')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          message: 'Ukuran foto berita maksimal 5 MB.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  });
}

function signCloudinaryParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(`${toSign}${apiSecret}`)
    .digest('hex');
}

export async function uploadNewsCoverImage(file) {
  if (!file) return null;
  if (!hasValidImageMagicBytes(file.buffer, file.mimetype)) {
    const err = new Error('Konten berkas gambar tidak valid atau rusak.');
    err.statusCode = 400;
    throw err;
  }

  if (isCloudinaryConfigured()) {
    const { cloudName, apiKey, apiSecret } = env.cloudinary;
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'suarakita/news';
    const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([file.buffer], { type: file.mimetype }),
      file.originalname || `news${ALLOWED_IMAGE_MIMES[file.mimetype]}`
    );
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(timestamp));
    formData.append('folder', folder);
    formData.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: 'POST', body: formData }
    );
    const result = await response.json();
    if (!response.ok || !result.secure_url) {
      throw new Error(
        result?.error?.message || 'Gagal mengunggah gambar berita ke penyimpanan cloud.'
      );
    }
    return result.secure_url;
  }

  // Local disk fallback for development when Cloudinary credentials are not set
  const ext = ALLOWED_IMAGE_MIMES[file.mimetype] || '.jpg';
  const filename = `${crypto.randomUUID()}${ext}`;
  const fullPath = path.join(NEWS_UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, file.buffer);
  return `/uploads/news/${filename}`;
}

function extractCloudinaryPublicId(url) {
  if (!url || !isCloudinaryConfigured()) return null;
  const { cloudName } = env.cloudinary;
  const marker = `/${cloudName}/image/upload/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  let rest = url.slice(idx + marker.length);
  rest = rest.replace(/^v\d+\//, '');
  const dotIdx = rest.lastIndexOf('.');
  return dotIdx !== -1 ? rest.slice(0, dotIdx) : rest;
}

export async function deleteNewsCoverImage(coverImageUrl) {
  if (!coverImageUrl || typeof coverImageUrl !== 'string') return;

  if (coverImageUrl.startsWith('/uploads/news/')) {
    const filename = path.basename(coverImageUrl);
    if (!filename) return;
    const targetPath = path.join(NEWS_UPLOADS_DIR, filename);
    try {
      await fs.unlink(targetPath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.warn('[NewsUpload] Gagal menghapus file lokal:', err.message);
      }
    }
    return;
  }

  const publicId = extractCloudinaryPublicId(coverImageUrl);
  if (publicId) {
    try {
      const { cloudName, apiKey, apiSecret } = env.cloudinary;
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = signCloudinaryParams(
        { public_id: publicId, timestamp },
        apiSecret
      );
      const formData = new FormData();
      formData.append('public_id', publicId);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('signature', signature);

      await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
        { method: 'POST', body: formData }
      );
    } catch (err) {
      console.warn('[NewsUpload] Gagal menghapus gambar Cloudinary:', err.message);
    }
  }
}
