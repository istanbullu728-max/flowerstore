import { formatPrice } from "./utils";

export interface OrderLine {
  name: string;
  qty: number;
  price: number;
}

export interface OrderDetails {
  shopName: string;
  lines: OrderLine[];
  recipient: string;
  phone: string;
  address: string;
  note?: string;
}

export function buildOrderMessage(o: OrderDetails): string {
  const total = o.lines.reduce((s, l) => s + l.price * l.qty, 0);
  const items = o.lines
    .map((l) => `• ${l.qty}x ${l.name} - ${formatPrice(l.price * l.qty)}`)
    .join("\n");

  const parts = [
    "🌸 *YENİ ÇİÇEK SİPARİŞİ* 🌸",
    `*Mağaza:* ${o.shopName}`,
    "",
    "*Sipariş Özeti:*",
    items,
    `*Toplam Tutar:* ${formatPrice(total)}`,
    "",
    "*Teslimat Bilgileri:*",
    `👤 *Alıcı:* ${o.recipient.trim()}`,
    `📞 *Telefon:* ${o.phone.trim()}`,
    `📍 *Adres:* ${o.address.trim().replace(/\s*\n\s*/g, " ")}`,
  ];
  if (o.note?.trim()) parts.push(`💌 *Kart Notu:* ${o.note.trim().replace(/\s*\n\s*/g, " ")}`);
  return parts.join("\n");
}

export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
