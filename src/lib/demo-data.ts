import type { Product, Shop, ThemeId } from "./types";
import { STARTER_PRODUCTS } from "./starter-products";

export function demoShop(theme: ThemeId): Shop {
  const luxury = theme === "botanical_luxury";
  return {
    id: "demo",
    slug: `demo/${theme}`,
    shop_name: luxury ? "Maison Gül Çiçekçilik" : "Pudra Çiçek Atölyesi",
    phone: "905550000000",
    logo_url: null,
    address: "Bağdat Cad. No:120, Kadıköy / İstanbul",
    working_hours: "Her Gün 08:30 - 22:00",
    theme,
    is_published: true,
    status: "active",
    trial_ends_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    created_at: new Date().toISOString(),
  };
}

export function demoProducts(): Product[] {
  return STARTER_PRODUCTS.map((p, i) => ({
    id: `demo-${i}`,
    shop_id: "demo",
    name: p.name,
    category: p.category,
    price: p.price,
    description: p.description,
    image_url: p.image_url,
    in_stock: i !== 5, // bir ürün "Tükendi" rozetini göstersin
    sort_order: i,
    created_at: new Date().toISOString(),
  }));
}
