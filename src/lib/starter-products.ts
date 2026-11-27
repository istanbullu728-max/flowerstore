const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=700&q=70&auto=format&fit=crop`;

export interface StarterProduct {
  name: string;
  category: string;
  price: number;
  description: string;
  image_url: string;
}

/** Tek tıkla yüklenen örnek ürünler (esnaf sonra düzenler/siler). */
export const STARTER_PRODUCTS: StarterProduct[] = [
  {
    name: "Tek Pembe Gül (Vazoda)",
    category: "Güller",
    price: 450,
    description: "Şık cam vazoda taze pembe gül. Küçük ama çok anlamlı bir sürpriz.",
    image_url: img("photo-1518895949257-7621c3c786d7"),
  },
  {
    name: "Pembe Gül Buketi",
    category: "Güller",
    price: 1250,
    description: "Özenle seçilmiş pudra pembe güller, zarif şekilde sarılmış.",
    image_url: img("photo-1582794543139-8ac9cb0f7b11"),
  },
  {
    name: "Şeftali Pivot Buketi",
    category: "Buketler",
    price: 1450,
    description: "Şeftali tonlarında gül ve okaliptüs ile romantik hediye buketi.",
    image_url: img("photo-1563241527-3004b7be0ffd"),
  },
  {
    name: "Mevsim Karışık Buket",
    category: "Buketler",
    price: 1100,
    description: "Mevsimin en taze çiçeklerinden renkli, dolgun karışık buket.",
    image_url: img("photo-1457089328109-e5d9bd499191"),
  },
  {
    name: "Pembe Lale Buketi",
    category: "Buketler",
    price: 850,
    description: "Camda sunulan 15 dal çift katlı pembe lale.",
    image_url: img("photo-1561181286-d3fee7d55364"),
  },
  {
    name: "Ayçiçeği Demeti",
    category: "Buketler",
    price: 700,
    description: "Neşe dolu, güneş gibi sarı ayçiçekleri.",
    image_url: img("photo-1455659817273-f96807779a8a"),
  },
  {
    name: "Kırmızı Begonya (Saksı)",
    category: "Saksı Çiçekleri",
    price: 380,
    description: "Bol çiçekli, bakımı kolay dekoratif saksı çiçeği.",
    image_url: img("photo-1519378058457-4c29a0a2efac"),
  },
];

/** Panelde "Hazır Şablon" çipleri: ürün adı/kategori/açıklamayı tek tıkla doldurur. */
export const PRODUCT_TEMPLATES: Array<{ name: string; category: string; description: string }> = [
  { name: "Kırmızı Gül Buketi", category: "Güller", description: "Taze kırmızı güllerden özenle hazırlanmış buket." },
  { name: "Beyaz Orkide", category: "Orkideler", description: "Şık seramik saksıda, uzun ömürlü beyaz phalaenopsis orkide." },
  { name: "Karışık Mevsim Buketi", category: "Buketler", description: "Mevsimin en taze çiçeklerinden renkli buket." },
  { name: "Papatya Demeti", category: "Buketler", description: "Sade, neşeli ve taze papatya demeti." },
  { name: "Saksı Menekşe", category: "Saksı Çiçekleri", description: "Bakımı kolay, bol çiçekli saksı çiçeği." },
  { name: "Açılış Çelengi", category: "Çelenk & Açılış", description: "Açılış, tören ve anma için boyutu seçilebilir çelenk." },
];
