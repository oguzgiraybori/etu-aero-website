# Alacakaranlık web sitesi

TOBB ETÜ Alacakaranlık takımının ve takımın TEKNOFEST 2027 Savaşan İHA aracı Zifir'in tanıtım ve sponsorluk sitesi. [Astro](https://astro.build) ile üretilen statik bir sitedir.

## Çalıştırma

Node 22.23 veya üstü gerekir.

```sh
npm install
npm run dev      # geliştirme sunucusu
npm run build    # dist/ klasörüne derler
npm run preview  # derlenmiş siteyi açar
```

## Sayfalar

| Adres | Dosya | İçerik |
|---|---|---|
| `/` | `src/pages/index.astro` | Zifir açılışı, destek, misyon, yol haritası, ekip |
| `/hakkimizda` | `src/pages/hakkimizda.astro` | Takım, departmanlar, haberler (`#haberler`), galeri (`#galeri`) |
| `/zifir` | `src/pages/zifir.astro` | Teknik veriler, kabiliyetler, yarışma ve geri sayım (`#yarisma`), yol haritası |
| `/takim` | `src/pages/takim.astro` | Yazılım, elektrik ve mekanik ekipleri, üye ayrıntıları |
| `/sponsorluk` | `src/pages/sponsorluk.astro` | Paketler (`#paketler`), malzeme listesi (`#malzemeler`), iletişim (`#iletisim`) |
| `/oyun` | `src/pages/oyun.astro` | Test Uçuşu mini oyunu |

Eski `*.dc.html` ve `oyun.html` adresleri `vercel.json` ile yeni adreslere yönlenir.

## İçerik güncelleme

Metinlerin çoğu `src/data/` içindedir; sayfa koduna dokunmak gerekmez.

| Ne değişecek | Nerede |
|---|---|
| Teknik değerler | `zifir.js` → `specs`. `value` boşken sitede "Yakında" yazar. |
| Yol haritası | `zifir.js` → `roadmap`. `state`: `done`, `active` ya da `next`. |
| Final tarihi | `zifir.js` → `competition.target`. Şu anki 27 Ağustos 2027 tahminidir. |
| Üyeler | `team.js`. Fotoğraf `src/assets/team/<id>.jpg`, kadraj `crops`. |
| Paketler, malzemeler | `sponsorship.js`. Temin edilen parça `have: true` ile "Elimizde olanlar"a geçer. |
| Haberler | `news.js` → `news` |
| Galeri | Fotoğrafı `src/assets/galeri/` içine koyup `news.js` → `gallery` listesine ekleyin. Geliştirme sunucusunu yeniden başlatın. |
| E-posta, sosyal hesaplar | `site.js` |

## Tasarım

- Renk, yazı ve boşluk değerleri `src/styles/tokens.css` içindedir. Yazı tipleri siteyle birlikte sunulur: Barlow Condensed, Manrope, IBM Plex Mono.
- Açılış `src/scripts/hero.js` ile hareketlenir: gökyüzü ve örtülü araç iki ayrı katmandır; bulutlar ve kumaş oynar, kanatlar sabit kalır. WebGL2 yoksa ya da kullanıcı hareketi azaltmışsa aynı görselin durağan hâli görünür.
- `src/assets/art/` içindeki sahneler, açılış görselinin üslubunda üretilmiş illüstrasyonlardır. Takımın gerçek atölyesini göstermezler. Üye fotoğrafları gerçektir; yalnızca CSS ile hafif renk dengesi uygulanır.
