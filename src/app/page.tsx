import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  ChevronDown,
  Flower2,
  Link2,
  Lock,
  MessageCircle,
  PackageCheck,
  Palette,
  Percent,
  Smartphone,
  Sparkles,
  Store,
  Timer,
  ToggleRight,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { AuthProvider, OpenAuthButton } from "@/components/landing/AuthModal";
import { STARTER_PRODUCTS } from "@/lib/starter-products";

const FAQ = [
  {
    q: "Gerçekten komisyon yok mu?",
    a: "Hayır. Müşteriler siparişi doğrudan sizin WhatsApp numaranıza gönderir. Ödemeyi kendi yönteminizle (havale, kapıda ödeme, kart) alırsınız; aradan geçen para ve kesinti yoktur.",
  },
  {
    q: "Teknik bilgim yok, yapabilir miyim?",
    a: "Evet. Mağaza adı, telefon ve 4 haneli PIN yeterli. Ürün eklerken fotoğrafı internetten bulup bağlantısını yapıştırmanız yeterli; anında önizleme görürsünüz.",
  },
  {
    q: "7 günlük deneme bitince ne olur?",
    a: "Deneme sürenizin bitiminden önce panelinizde hatırlatma görürsünüz. Süre dolarsa mağazanız geçici olarak kapanır; verileriniz silinmez, aktif ettiğinizde kaldığınız yerden devam edersiniz.",
  },
  {
    q: "Siparişler nasıl geliyor?",
    a: "Müşteri sepeti doldurup alıcı adı, telefonu, adresi ve kart notunu yazar. 'WhatsApp'tan Gönder' dediğinde hazır, okunaklı bir sipariş mesajı WhatsApp numaranıza açılır.",
  },
  {
    q: "Kendi alan adımı kullanabilir miyim?",
    a: "Başlangıçta size özel bir mağaza linki verilir (örn: /gul-cicekcilik). Linki Instagram biyografinize, WhatsApp durumunuza ve kartvizitinize ekleyebilirsiniz.",
  },
];

function PhoneMockup() {
  const items = STARTER_PRODUCTS.slice(1, 5);
  return (
    <div className="relative mx-auto w-[270px] sm:w-[300px]">
      <div className="absolute -inset-6 rounded-full bg-gold-500/20 blur-3xl" />
      <div className="relative animate-float rounded-[2.6rem] border-[7px] border-stone-900 bg-[#FAF8F5] shadow-2xl">
        <div className="absolute left-1/2 top-0 z-10 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-stone-900" />
        <div className="overflow-hidden rounded-[2.1rem]">
          <div className="bg-brand-900 px-4 pb-4 pt-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white ring-2 ring-gold-500 ring-offset-2 ring-offset-brand-900">
              <Flower2 size={22} className="text-brand-900" />
            </div>
            <p className="mt-2 font-serif text-lg font-bold text-white">Gül Çiçekçilik</p>
            <p className="mt-1 inline-flex items-center gap-1 rounded-sm border border-gold-500/60 px-2 py-0.5 text-[10px] font-semibold text-gold-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Açık · 08:30 - 22:00
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 p-2.5">
            {items.map((p) => (
              <div key={p.name} className="overflow-hidden border border-stone-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image_url} alt={p.name} className="aspect-[4/5] w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                <div className="p-1.5">
                  <p className="truncate font-serif text-[11px] font-semibold">{p.name}</p>
                  <p className="text-[11px] font-bold text-brand-900">{p.price.toLocaleString("tr-TR")} ₺</p>
                </div>
              </div>
            ))}
          </div>
          <div className="px-3 pb-3">
            <div className="flex items-center justify-between border-t-2 border-gold-500 bg-brand-900 px-3 py-2.5 text-white">
              <span className="text-[11px] font-semibold">Sepeti Gör · 2</span>
              <span className="font-serif text-sm font-bold">2.700 ₺</span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-16 -left-14 hidden w-56 animate-fade-up rounded-2xl rounded-bl-sm bg-[#DCF8C6] p-3 text-[11px] leading-relaxed text-stone-800 shadow-xl sm:block">
        <p className="font-bold">🌸 YENİ ÇİÇEK SİPARİŞİ 🌸</p>
        <p>• 1x Pembe Gül Buketi - 1.250 ₺</p>
        <p>• 1x Pembe Lale Buketi - 850 ₺</p>
        <p className="font-bold">Toplam: 2.100 ₺</p>
        <p>💌 İyi ki doğdun anneciğim!</p>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <AuthProvider>
      <div className="overflow-x-hidden">
        {/* NAV */}
        <header className="absolute inset-x-0 top-0 z-30">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Brand light />
            <nav className="hidden items-center gap-7 text-sm font-medium text-white/80 md:flex">
              <a href="#nasil" className="hover:text-white">Nasıl Çalışır</a>
              <a href="#temalar" className="hover:text-white">Temalar</a>
              <a href="#ozellikler" className="hover:text-white">Özellikler</a>
              <a href="#sss" className="hover:text-white">SSS</a>
            </nav>
            <div className="flex items-center gap-2">
              <OpenAuthButton mode="login" className="rounded-full px-4 py-2 text-sm font-semibold text-white/90 hover:bg-white/10">
                Giriş
              </OpenAuthButton>
              <OpenAuthButton mode="register" className="rounded-full bg-gold-500 px-4 py-2 text-sm font-bold text-brand-950 shadow hover:bg-gold-400">
                Ücretsiz Dene
              </OpenAuthButton>
            </div>
          </div>
        </header>

        {/* HERO */}
        <section className="relative bg-brand-950 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background:
                "radial-gradient(60% 50% at 80% 20%, rgba(201,162,74,0.18), transparent 70%), radial-gradient(50% 50% at 10% 90%, rgba(16,185,129,0.18), transparent 70%)",
            }}
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-32 md:grid-cols-[1.15fr_1fr] md:pb-28 md:pt-36">
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-4 py-1.5 text-xs font-semibold text-gold-300">
                <Sparkles size={14} /> Çiçekçiler için WhatsApp'lı e-ticaret
              </span>
              <h1 className="mt-5 text-balance font-serif text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">
                Komisyon Yok, <span className="text-gold-400">Sanal POS</span> Beklemek Yok.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-emerald-50/85 sm:text-xl">
                <b className="text-white">10 Dakikada</b> Çiçekçi Mağazanı Kur, WhatsApp'tan Sipariş Almaya Başla!
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <OpenAuthButton mode="register" className="btn-gold px-8 py-4 text-lg">
                  Ücretsiz Dene <ArrowRight size={20} />
                </OpenAuthButton>
                <Link
                  href="/demo/botanical_luxury"
                  className="btn border border-white/25 px-8 py-4 text-lg text-white hover:bg-white/10"
                >
                  Canlı Demoyu Gör
                </Link>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-emerald-50/80">
                {["7 gün ücretsiz", "Kredi kartı gerekmez", "E-posta / karmaşık form yok"].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check size={16} className="text-gold-400" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="pb-6">
              <PhoneMockup />
            </div>
          </div>
        </section>

        {/* AVANTAJ ŞERİDİ */}
        <section className="border-b border-stone-200 bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-8 md:grid-cols-4">
            {[
              { icon: Percent, big: "%0", small: "Komisyon, sipariş başı kesinti yok" },
              { icon: Timer, big: "10 dk", small: "Kayıttan ilk siparişe" },
              { icon: MessageCircle, big: "WhatsApp", small: "Siparişler doğrudan numaranıza" },
              { icon: BadgeCheck, big: "7 gün", small: "Tam özellikli ücretsiz deneme" },
            ].map(({ icon: Icon, big, small }) => (
              <div key={big} className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-800">
                  <Icon size={22} />
                </span>
                <div>
                  <p className="font-serif text-xl font-bold text-brand-900">{big}</p>
                  <p className="text-xs leading-snug text-stone-500">{small}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* NASIL ÇALIŞIR */}
        <section id="nasil" className="bg-[#FAF8F5] px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">Nasıl Çalışır</p>
              <h2 className="mt-2 text-balance font-serif text-3xl font-bold text-brand-900 sm:text-4xl">3 adımda kur, bugün sipariş almaya başla</h2>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {[
                { n: 1, icon: Store, t: "Bilgilerini Gir", d: "Mağaza adı, WhatsApp numaran ve 4 haneli PIN. Mağaza adresin otomatik oluşur." },
                { n: 2, icon: Camera, t: "Görsel Linkiyle Ürün Ekle", d: "İnternetten bulduğun çiçek fotoğrafının bağlantısını yapıştır, anında önizle. Dosya yüklemek yok." },
                { n: 3, icon: Link2, t: "Linkini Paylaş, WhatsApp'tan Sipariş Al", d: "Linkini Instagram'a ve WhatsApp'a koy. Sipariş hazır mesaj olarak cebine gelir." },
              ].map(({ n, icon: Icon, t, d }) => (
                <div key={n} className="relative rounded-3xl border border-stone-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                  <span className="absolute -top-4 left-7 flex h-9 w-9 items-center justify-center rounded-full bg-gold-500 font-serif text-lg font-bold text-brand-950 shadow">
                    {n}
                  </span>
                  <span className="mt-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-900 text-gold-400">
                    <Icon size={26} />
                  </span>
                  <h3 className="mt-5 font-serif text-xl font-bold text-brand-900">{t}</h3>
                  <p className="mt-2 leading-relaxed text-stone-600">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TEMALAR */}
        <section id="temalar" className="bg-white px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">Hazır Tasarımlar</p>
              <h2 className="mt-2 text-balance font-serif text-3xl font-bold text-brand-900 sm:text-4xl">Tek tıkla profesyonel görünüm</h2>
              <p className="mt-3 text-stone-600">Tasarımcıya gerek yok. İki hazır tema arasından seç, istediğin zaman tek tıkla değiştir.</p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-2">
              {/* Botanical Luxury */}
              <div className="group overflow-hidden rounded-3xl border border-stone-200 bg-[#FAF8F5] shadow-sm transition hover:shadow-2xl">
                <div className="bg-[#064E3B] p-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white ring-2 ring-[#B8923A] ring-offset-2 ring-offset-[#064E3B]">
                    <Flower2 className="text-[#064E3B]" />
                  </div>
                  <p className="mt-3 font-serif text-2xl font-bold text-[#FAF8F5]">Maison Gül</p>
                  <div className="mx-auto mt-3 h-px w-24 bg-[#B8923A]" />
                </div>
                <div className="grid grid-cols-3 gap-3 p-5">
                  {STARTER_PRODUCTS.slice(1, 4).map((p) => (
                    <div key={p.name} className="border border-[#E7E0D3] bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image_url} alt="" className="aspect-square w-full object-cover" loading="lazy" referrerPolicy="no-referrer" />
                      <div className="p-2">
                        <div className="h-1.5 w-3/4 bg-stone-200" />
                        <div className="mt-1.5 h-2 w-1/2 bg-[#064E3B]" />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[#E7E0D3] bg-white px-6 py-5">
                  <div>
                    <p className="font-serif text-lg font-bold text-brand-900">Zümrüt & Altın Butik</p>
                    <p className="text-sm text-stone-500">Lüks butik çiçekçi hissi</p>
                  </div>
                  <Link href="/demo/botanical_luxury" className="btn-primary shrink-0 px-5 py-2.5 text-sm">
                    Canlı Önizle
                  </Link>
                </div>
              </div>

              {/* Modern Pastel */}
              <div className="group overflow-hidden rounded-3xl border border-stone-200 bg-[#FBF8F4] shadow-sm transition hover:shadow-2xl">
                <div className="rounded-b-[2rem] bg-gradient-to-br from-[#E6EFE7] via-[#F3EDE4] to-[#F8E4E3] p-6">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow ring-4 ring-white">
                      <Flower2 className="text-[#4A7C59]" />
                    </div>
                    <div>
                      <p className="text-2xl font-extrabold text-[#2F3A33]">Pudra Atölye</p>
                      <span className="mt-1 inline-block rounded-full bg-white/80 px-3 py-0.5 text-xs font-semibold text-[#2F3A33]">● Açık · 09:00 - 20:00</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 p-5">
                  {STARTER_PRODUCTS.slice(3, 6).map((p) => (
                    <div key={p.name} className="rounded-2xl bg-white p-1.5 shadow-sm">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.image_url} alt="" className="aspect-square w-full rounded-xl object-cover" loading="lazy" referrerPolicy="no-referrer" />
                      <div className="px-1 pb-1 pt-2">
                        <div className="h-1.5 w-3/4 rounded-full bg-stone-200" />
                        <div className="mt-1.5 h-2 w-1/2 rounded-full bg-[#D9777F]" />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[#EDE6DC] bg-white px-6 py-5">
                  <div>
                    <p className="text-lg font-extrabold text-[#2F3A33]">Pudra & Adaçayı Minimal</p>
                    <p className="text-sm text-stone-500">Modern, yumuşak, yuvarlak hatlı</p>
                  </div>
                  <Link href="/demo/modern_pastel" className="shrink-0 rounded-full bg-[#4A7C59] px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110">
                    Canlı Önizle
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ÖZELLİKLER */}
        <section id="ozellikler" className="bg-brand-950 px-5 py-20 text-white md:py-28">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-widest text-gold-400">Özellikler</p>
              <h2 className="mt-2 text-balance font-serif text-3xl font-bold sm:text-4xl">Çiçekçinin ihtiyacı olan her şey, fazlası yok</h2>
            </div>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: Smartphone, t: "Telefondan yönetim", d: "Panel baştan telefon için tasarlandı. Tezgâhın başında ürün ekle, fiyat güncelle." },
                { icon: Camera, t: "Anında görsel önizleme", d: "Bağlantıyı yapıştırdığın an fotoğrafı görürsün. Dosya yükleme derdi yok." },
                { icon: ToggleRight, t: "Tek tıkla stok", d: "Biten ürünü 'Tükendi' yap, müşteri sepete ekleyemesin. Geri gelince tekrar aç." },
                { icon: MessageCircle, t: "Hazır WhatsApp siparişi", d: "Alıcı, telefon, adres, kart notu ve toplam tutar düzenli bir mesajla gelir." },
                { icon: Palette, t: "2 profesyonel tema", d: "Butik lüks ya da modern pastel. İstediğin zaman tek tıkla değiştir." },
                { icon: Lock, t: "Basit ve güvenli giriş", d: "Telefon + 4 haneli PIN. PIN'ler şifrelenmiş saklanır, şifre karmaşası yok." },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-gold-500/40 hover:bg-white/[0.07]">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-500/15 text-gold-400">
                    <Icon size={24} />
                  </span>
                  <h3 className="mt-4 font-serif text-xl font-bold">{t}</h3>
                  <p className="mt-2 leading-relaxed text-emerald-50/70">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SSS */}
        <section id="sss" className="bg-[#FAF8F5] px-5 py-20 md:py-24">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center font-serif text-3xl font-bold text-brand-900 sm:text-4xl">Sık Sorulan Sorular</h2>
            <div className="mt-10 space-y-3">
              {FAQ.map((f) => (
                <details key={f.q} className="group rounded-2xl border border-stone-200 bg-white px-6 py-4 open:shadow-md">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-900">
                    {f.q}
                    <ChevronDown size={20} className="shrink-0 text-stone-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 leading-relaxed text-stone-600">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* FİNAL CTA */}
        <section className="px-5 pb-20">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-brand-900 px-6 py-14 text-center text-white md:py-20">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-500/20 blur-3xl" />
            <PackageCheck size={40} className="mx-auto text-gold-400" />
            <h2 className="mx-auto mt-4 max-w-2xl text-balance font-serif text-3xl font-bold sm:text-4xl">
              Bugün kur, bugün sipariş al.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-emerald-50/80">7 gün boyunca tüm özellikler ücretsiz. Kredi kartı yok, taahhüt yok.</p>
            <OpenAuthButton mode="register" className="btn-gold mt-8 px-10 py-4 text-lg">
              Ücretsiz Dene <ArrowRight size={20} />
            </OpenAuthButton>
          </div>
        </section>

        <footer className="border-t border-stone-200 bg-white px-5 py-8">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-stone-500 sm:flex-row">
            <Brand />
            <p>© {new Date().getFullYear()} ÇiçekVitrin · Çiçekçiler için komisyonsuz WhatsApp mağazası</p>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}
