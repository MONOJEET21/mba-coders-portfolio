import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { v2 as cloudinary } from 'cloudinary';
import { initial } from '../src/data.js';

const required = ['MONGODB_URI','JWT_SECRET','ADMIN_EMAIL','ADMIN_PASSWORD_HASH','CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'];
const missing = required.filter(k => !process.env[k]);
if (missing.length) console.warn(`Missing environment variables: ${missing.join(', ')}`);
const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || '').split(',').map(x => x.trim()).filter(Boolean);
app.use(helmet());
app.use(cors({ origin(origin, cb) { if (!origin || !allowedOrigins.length || allowedOrigins.includes(origin)) return cb(null, true); cb(new Error('Origin not allowed by CORS')); }, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false }));

cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
const ContentSchema = new mongoose.Schema({ key: { type: String, unique: true, default: 'main' }, content: { type: mongoose.Schema.Types.Mixed, required: true } }, { timestamps: true });
const Content = mongoose.model('SiteContent', ContentSchema);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith('image/')) });

function auth(req, res, next) {
  const value = req.headers.authorization || '';
  const token = value.startsWith('Bearer ') ? value.slice(7) : '';
  try { req.admin = jwt.verify(token, process.env.JWT_SECRET); next(); }
  catch { return res.status(401).json({ message: 'Please sign in again.' }); }
}
app.get('/api/health', (_req,res) => res.json({ ok: true, service: 'mba-coders-api' }));
app.post('/api/auth/login', async (req,res) => {
  const { email, password } = req.body || {};
  if (!email || !password || email.toLowerCase() !== process.env.ADMIN_EMAIL?.toLowerCase()) return res.status(401).json({ message: 'Invalid email or password.' });
  const valid = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH || '');
  if (!valid) return res.status(401).json({ message: 'Invalid email or password.' });
  const token = jwt.sign({ role: 'admin', email: process.env.ADMIN_EMAIL }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, expiresIn: '8h' });
});
app.get('/api/content', async (_req,res,next) => {
  try { let doc = await Content.findOne({ key: 'main' }).lean(); if (!doc) doc = await Content.create({ key: 'main', content: initial }); res.json({ content: doc.content }); }
  catch (e) { next(e); }
});
app.put('/api/content', auth, async (req,res,next) => {
  try {
    const content = req.body;
    if (!content || typeof content !== 'object' || Array.isArray(content)) return res.status(400).json({ message: 'Invalid content payload.' });
    const safe = { ...initial, ...content };
    const doc = await Content.findOneAndUpdate({ key: 'main' }, { $set: { content: safe } }, { upsert: true, new: true, runValidators: true });
    res.json({ message: 'Content published.', content: doc.content });
  } catch (e) { next(e); }
});
app.post('/api/upload', auth, upload.single('image'), async (req,res,next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a valid image file.' });
    const result = await new Promise((resolve,reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: 'mba-coders', resource_type: 'image', transformation: [{ quality: 'auto', fetch_format: 'auto' }] }, (err,data) => err ? reject(err) : resolve(data));
      stream.end(req.file.buffer);
    });
    res.json({ url: result.secure_url, publicId: result.public_id });
  } catch (e) { next(e); }
});
app.use((err,_req,res,_next) => { console.error(err); res.status(500).json({ message: process.env.NODE_ENV === 'production' ? 'Server error. Check API logs.' : err.message }); });

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI).then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`MBA CoDeRs API listening on ${PORT}`));
  }).catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
} else {
  app.listen(PORT, () => console.log(`API listening on ${PORT} (MongoDB not configured)`));
}
