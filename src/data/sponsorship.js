import { site } from './site.js';

// Destekçi geldikçe: { name: 'Firma', href: 'https://…', logo: import edilmiş görsel }
export const sponsors = [];

export const reasons = [
  { icon: 'gorunur', name: 'Marka görünürlüğü', text: 'TEKNOFEST, Türkiye’nin en büyük teknoloji festivali. Logonuz sahada, dijitalde ve İHA’nın üzerinde uçar.' },
  { icon: 'havuz', name: 'Genç mühendis havuzu', text: 'Geleceğin yetenekleriyle erken temas. Staj, işe alım ve ortak proje fırsatları.' },
  { icon: 'arge', name: 'Ar-Ge ve inovasyon', text: 'Otonom sistemler, görüntü işleme ve savunma teknolojilerinde iş birliği ve görünür Ar-Ge desteği.' },
  { icon: 'sorumluluk', name: 'Sosyal sorumluluk', text: 'Eğitime ve milli teknoloji hamlesine destek. Markanızın değerlerini somut bir hikâyeye bağlayın.' },
];

// Kademeler birikimlidir: her paket bir öncekinin tüm ayrıcalıklarını kapsar.
export const tiers = [
  { id: 'bronz', name: 'Bronz', note: 'Başlangıç desteği', perks: ['Web sitesinde logo', 'Sosyal medyada teşekkür paylaşımı'] },
  { id: 'gumus', name: 'Gümüş', note: 'Görünür destek', perks: ['Etkinlik ve stantta logo', 'Takım kıyafetinde küçük logo'] },
  { id: 'altin', name: 'Altın', note: 'Güçlü iş birliği', perks: ['İHA gövdesinde orta boy logo', 'Teknik raporlarda görünürlük', 'Atölye ziyareti'] },
  { id: 'platin', name: 'Platin', note: 'Ana sponsor', main: true, perks: ['İHA üzerinde en büyük logo', 'Özel içerik ve röportaj', 'Tüm mecralarda öncelikli yer', 'İsim hakkı opsiyonu'] },
];

// 2026 ön maliyet tahminleri, en yakın 100 TL'ye yuvarlanmış. Parça temin edilince have: true yazın.
export const parts = [
  { title: 'Uçuş ve görev', items: [
    { name: 'Otopilot ve GPS', desc: 'Uçuşu yöneten ana kart ve hassas konumlama', price: 62500 },
    { name: 'Görev bilgisayarı', desc: 'Rakip İHA’yı görüntüden tespit eder', price: 19900 },
    { name: 'Kayıt diski', desc: 'Müsabaka videosunu uçuş boyunca kaydeder', price: 5600 },
  ] },
  { title: 'Kamera ve haberleşme', items: [
    { name: 'Kamera', desc: 'Hızlı manevrada bozulmayan görüntü', price: 6500 },
    { name: 'Telemetri modemi', desc: 'İHA ile yer istasyonu arasındaki veri bağı', price: 2700 },
    { name: 'RC kumanda sistemi', desc: 'Güvenlik pilotunun kumandası', price: 22600 },
  ] },
  { title: 'İtki ve güç', items: [
    { name: 'İtki motoru', desc: 'Zifir’i ileri taşıyan fırçasız motor', price: 5100 },
    { name: 'Motor sürücüsü (ESC)', desc: 'Bataryadan motora giden gücü ayarlar', price: 1900, upTo: 2200 },
    { name: 'Ana batarya', desc: 'Tüm sistemi besleyen LiPo batarya', price: 14300 },
  ] },
  { title: 'Kontrol ve kartlar', items: [
    { name: 'Servolar (4 adet)', desc: 'Kontrol yüzeylerini hareket ettirir', price: 2300 },
    { name: 'Özgün devre kartları (5 adet)', desc: 'Kendi tasarladığımız kartların üretimi', price: 9000, upTo: 11000 },
    { name: 'Kablo ve konnektör', desc: 'Sistemleri birbirine bağlayan sarf malzemesi', price: 1500, upTo: 2500 },
  ] },
];
export const owned = ['10 m² karbon fiber', 'Model uçak gövdeleri ve kanatları', 'Eğitim kumandaları', 'LiPo şarj cihazları'];

const f = (n) => n.toLocaleString('tr-TR');
export const tl = (lo, hi = lo) => (lo === hi ? `≈ ${f(lo)} TL` : `${f(lo)}–${f(hi)} TL`);
export const missing = parts.flatMap((g) => g.items).filter((p) => !p.have);
const round = (n) => Math.round(n / 1000) * 1000;
export const total = tl(
  round(missing.reduce((s, p) => s + p.price, 0)),
  round(missing.reduce((s, p) => s + (p.upTo ?? p.price), 0)),
);
export const partMail = (p) => `mailto:${site.email}?subject=${encodeURIComponent('Malzeme sponsorluğu: ' + p.name)}`;
export const tierMail = (t) => `mailto:${site.email}?subject=${encodeURIComponent('Sponsorluk: ' + t.name + ' paketi')}`;

export const contacts = [
  { name: 'Eren Can Dönertaş', role: 'Takım Kaptanı', email: 'Alacakaranlik.iha@gmail.com' },
  { name: 'Ahmet Arhan Gürsoy', role: 'Elektronik Takım Kaptanı', email: 'arhangursoy61@gmail.com' },
  { name: 'Kemal Hud Yetgin', role: 'Mekanik Takım Kaptanı', email: 'hudyetgin@gmail.com' },
  { name: 'Yusuf Yankı Ütgün', role: 'Yazılım Ekip Lideri', email: 'utguny@gmail.com' },
  { name: 'Yiğit Eren Yılmaz', role: 'Sosyal Medya Yöneticisi', email: 'yigiterenyilmaz05@gmail.com' },
];
