export type ThemeId = "botanical_luxury" | "modern_pastel";
export type ShopStatus = "trial" | "active" | "expired";

/** pin_code asla istemciye gönderilmez, bu yüzden tipte yok. */
export interface Shop {
  id: string;
  slug: string;
  shop_name: string;
  phone: string;
  logo_url: string | null;
  address: string;
  working_hours: string;
  theme: ThemeId;
  is_published: boolean;
  status: ShopStatus;
  trial_ends_at: string;
  created_at: string;
}

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  category: string;
  price: number;
  description: string | null;
  image_url: string;
  in_stock: boolean;
  sort_order: number;
  created_at: string;
}

export type ActionResult<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string };

export const SHOP_COLUMNS =
  "id, slug, shop_name, phone, logo_url, address, working_hours, theme, is_published, status, trial_ends_at, created_at";
