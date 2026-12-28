// En üstteki büyük gösterilir. art: hakkimizda.astro içindeki arts listesinden bir ad (kapi, pano, pist).
export const news = [
  { title: 'Alacakaranlık resmen kuruldu', when: 'Duyuru, Haziran 2026', text: 'Savaşan İHA yolculuğumuz başladı. Çekirdek ekip bir araya geldi.', art: 'kapi' },
  { title: 'Departmanlar belirlendi', when: 'Ekip, 2026', text: 'Dört departman: yönetim, bilgisayar/yazılım, elektrik-elektronik, makine.', art: 'pano' },
  { title: 'Hedef: TEKNOFEST 2027', when: 'Yol haritası, 2027', text: 'Tasarım ve üretim takvimi çıkarıldı. Zifir yola çıkıyor.', art: 'pist' },
];

// Gerçek atölye ve saha fotoğrafları. Dosyayı src/assets/galeri içine koyup buraya { file: 'ad.jpg', caption: '…' } ekleyin.
// Liste boşken sayfa "arşiv hazırlanıyor" durumunu gösterir.
export const gallery = [];
