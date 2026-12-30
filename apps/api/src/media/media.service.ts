import { Injectable, BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuid } from 'uuid';

const DIR = path.join(process.cwd(), 'uploads', 'media');

@Injectable()
export class MediaService {
  constructor() { fs.mkdirSync(DIR, { recursive: true }); }
  private url(req: any, key: string) { return `${req.protocol}://${req.get('host')}/uploads/media/${key}`; }

  async upload(req: any, dataUrl: string, name?: string) {
    const m = /^data:(image\/(png|jpe?g|webp|gif));base64,(.+)$/s.exec(dataUrl || '');
    if (!m) throw new BadRequestException('فرمت تصویر نامعتبر است (png/jpg/webp/gif)');
    const mime = m[1];
    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : mime.includes('gif') ? 'gif' : 'jpg';
    const buf = Buffer.from(m[3], 'base64');
    if (buf.length > 5 * 1024 * 1024) throw new BadRequestException('حجم تصویر بیش از ۵MB است');
    const key = `${uuid()}.${ext}`;
    fs.writeFileSync(path.join(DIR, key), buf);
    return { success: true, data: { key, url: this.url(req, key), name: name || key, size: buf.length } };
  }

  async list(req: any) {
    const files = fs.existsSync(DIR) ? fs.readdirSync(DIR) : [];
    const data = files.map((k) => { const st = fs.statSync(path.join(DIR, k)); return { key: k, url: this.url(req, k), name: k, size: st.size, createdAt: st.mtimeMs }; })
      .sort((a, b) => b.createdAt - a.createdAt);
    return { success: true, data };
  }

  async remove(key: string) {
    const p = path.join(DIR, path.basename(key));
    if (fs.existsSync(p)) fs.unlinkSync(p);
    return { success: true };
  }
}
