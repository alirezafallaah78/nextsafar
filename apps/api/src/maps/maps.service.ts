import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { WpContentService, WpEntity } from '../ai/wp-content.service';
import { ChatService } from '../ai/chat.service';
import { TripPlannerService } from '../ai/trip-planner.service';

const OSM = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

@Injectable()
export class MapsService {
  constructor(
    private settings: SettingsService, private prisma: PrismaService,
    private wp: WpContentService, private chat: ChatService, private planner: TripPlannerService,
  ) {}

  async config() {
    const m: any = await this.settings.getGroup('maps');
    const osm = { provider: 'osm', tile_url: OSM, fallback_url: OSM, attribution: '© OpenStreetMap contributors', max_zoom: 19 };
    if (!m.access_token && m.provider === 'jawg') return osm;
    const tileUrl = String(m.tile_url || OSM).replace('{style}', m.style || 'jawg-sunny').replace('{token}', m.access_token || '');
    return { provider: m.provider || 'osm', tile_url: tileUrl, fallback_url: m.fallback_url || OSM, attribution: m.attribution || osm.attribution, max_zoom: m.max_zoom || 19 };
  }

  private clean(e: WpEntity) {
    const { meta, content, ...rest } = e;
    return rest;
  }

  async entities(refs: string) {
    const list = (refs || '').split(',').map((r) => r.trim()).filter(Boolean).slice(0, 60);
    const out: any[] = [];
    for (const ref of list) {
      const [type, slug] = ref.split(':');
      if (!type || !slug) continue;
      const e = await this.one(type, slug);
      if (e) out.push(this.clean(e));
    }
    return { entities: out };
  }

  private async one(type: string, slug: string): Promise<WpEntity | null> {
    if (type === 'hotel') {
      const h = await this.prisma.hotel.findUnique({ where: { slug } });
      if (h && h.publishStatus === 'PUBLISHED') return this.chat.hotelEntity(h);
      return null;
    }
    return this.wp.bySlug(type, slug);
  }

  async coords(postType: string, slug: string) {
    const e = await this.one(postType, slug);
    if (e && e.lat != null && e.lng != null) return { has_coords: true, lat: e.lat, lng: e.lng };
    return { has_coords: false };
  }

  private distKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371, dLat = ((lat2 - lat1) * Math.PI) / 180, dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async nearby(lat: number, lng: number, radius = 5, types: string[] = [], exclude = 0, limit = 12) {
    const useTypes = types.length ? types : ['hotel', 'destination', 'restaurant'];
    const pool: WpEntity[] = [];
    if (useTypes.includes('hotel')) {
      const hotels = await this.prisma.hotel.findMany({ where: { publishStatus: 'PUBLISHED', displayStatus: true }, take: 400 });
      pool.push(...hotels.map((h) => this.chat.hotelEntity(h)));
    }
    for (const t of useTypes.filter((x) => x !== 'hotel')) {
      const arr = await this.wp.searchPosts([t], '', 100).catch(() => []);
      pool.push(...arr);
    }
    const places = pool
      .filter((e) => e.lat != null && e.lng != null && e.wpId !== exclude)
      .map((e) => {
        const d = this.distKm(lat, lng, e.lat as number, e.lng as number);
        return { id: e.wpId || 0, type: e.type, title: e.title, slug: e.slug, url: e.url, lat: e.lat, lng: e.lng, image: e.image, stars: e.stars, rating: e.rating, distance_km: Math.round(d * 100) / 100, walking_min: Math.round((d / 5) * 60), driving_min: Math.round((d / 30) * 60) };
      })
      .filter((p) => p.distance_km <= radius)
      .sort((a, b) => a.distance_km - b.distance_km)
      .slice(0, limit);
    return { center: { lat, lng }, radius_km: radius, places, has_center: true };
  }

  async planEntities(planId: number) {
    return this.planner.getPlanEntities(planId);
  }
}
