export interface VisaPrice { id: string; type: string; duration: string; person: string; price: number; price_raw: string; currency: string; }
export interface VisaDocument { name: string; note: string; }
export interface Visa {
  id: number; slug: string; title: string; excerpt: string;
  image: string | null; banner: string | null;
  category: string | null; categorySlug: string | null;
  date: string | null;
  price_min: number | null; currency: string | null;
  issue: string | null; expiry: string | null;
  prices: VisaPrice[]; documents: VisaDocument[]; description: string | null;
  content: string | null;
  flag: string | null; countryIso: string | null;
  issueFrom: number; issueTo: number; formFile: string | null;
}
export interface VisaBookingRow { variantId: string | null; type: string; duration: string | null; person: string | null; price: number; currency: string; }
export interface VisaCategory { id: number; slug: string; name: string; count: number; parent: number; }
export interface VisasData { visas: Visa[]; categories: VisaCategory[]; }
