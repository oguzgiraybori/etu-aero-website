export const intro = 'Sıradaki nesil savaşan İHA. Şimdilik gölgede; teknik veriler kademeli olarak açıklanacak.';

// Değer açıklandığında value alanına yazın, sayfada "Yakında" yerine o görünür.
export const specs = [
  { name: 'Kanat açıklığı', value: '' },
  { name: 'Maksimum hız', value: '' },
  { name: 'Havada kalış', value: '' },
  { name: 'İtki sistemi', value: '' },
  { name: 'Faydalı yük', value: '' },
  { name: 'Hareket kabiliyeti', value: '' },
];

export const capabilities = [
  { icon: 'otonom', name: 'Otonom uçuş', text: 'Kalkıştan inişe kadar görevi pilot müdahalesi olmadan yürütmesi planlanıyor.' },
  { icon: 'kilit', name: 'Hedef tespiti ve kilitlenme', text: 'Rakip İHA’yı havada bulup kilitlenme süresince takip etmesi hedefleniyor.' },
  { icon: 'goruntu', name: 'Görüntü işleme ve yapay zekâ', text: 'Kamera görüntüsünü uçuş sırasında, aracın üzerinde değerlendirecek.' },
  { icon: 'angajman', name: 'Otonom angajman', text: 'Angajman kararını tespit verisine dayanarak kendisi verecek.' },
  { icon: 'telemetri', name: 'Gerçek zamanlı telemetri', text: 'Uçuş verisini yer istasyonuna anlık olarak aktaracak.' },
  { icon: 'gorunurluk', name: 'Düşük görünürlük', text: 'Gökyüzünde fark edilmesi zor bir siluet için tasarlanıyor.' },
];

export const competition = {
  title: 'Savaşan İHA',
  text: 'İHA’lar sahada birbirini otonom olarak tespit eder, kilitlenir ve görüntü işleme ile angaje olur. İnsan müdahalesi yok; karar veren makinedir.',
  // TAHMİNİ final tarihi. TEKNOFEST takvimi kesinleşince burayı güncelleyin.
  target: '2027-08-27T09:00:00+03:00',
};

// state: done | active | next
export const roadmap = [
  { name: 'Takım kuruluşu', when: '2026', state: 'done' },
  { name: 'Başvuru', when: '2026–27', state: 'active' },
  { name: 'Ön Tasarım Raporu', when: 'ÖTR', state: 'next' },
  { name: 'Kritik Tasarım Raporu', when: 'KTR', state: 'next' },
  { name: 'Üretim ve test', when: '', state: 'next' },
  { name: 'Finaller', when: 'TEKNOFEST 2027', state: 'next' },
];
export const stateLabel = { done: 'Tamamlandı', active: 'Sıradaki', next: 'Planlandı' };
