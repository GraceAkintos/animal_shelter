/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/middleware/upload.js
 * Receives animal photo uploads (#3, #5) and saves them in server/uploads/.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { httpError } from './validate.js';

// server/uploads: two folders up from this file (middleware -> src -> server)
// Tests override the folder so their uploads never touch the normal animal photos.
export const UPLOAD_DIR = process.env.ANIMAL_UPLOAD_DIR
  ? path.resolve(process.env.ANIMAL_UPLOAD_DIR)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true }); // create the folder if it doesn't exist yet

// Only these image types are allowed. The extension comes from the real file type,
// never from the uploaded filename, so nobody can upload "photo.jpg.exe".
const EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // A unique random name, so two uploads never overwrite each other
  filename: (req, file, cb) =>
    cb(null, `animal-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${EXTENSIONS[file.mimetype]}`),
});

// Usage: router.post('/:id/photo', uploadPhoto, handler). The file arrives as req.file.
export const uploadPhoto = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) =>
    EXTENSIONS[file.mimetype] ? cb(null, true) : cb(httpError(400, 'Photos must be JPG, PNG or WEBP images')),
}).single('photo'); // the form field must be named "photo"

// Removes an uploaded photo file when it's replaced or its animal is deleted.
// Seed photos (/animals/...) live in the client folder, so those are left alone.
export async function deleteUploadedPhoto(photoUrl) {
  if (!photoUrl?.startsWith('/uploads/')) return;
  await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(photoUrl))).catch(() => {});
}
