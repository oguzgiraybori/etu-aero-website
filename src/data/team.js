// Kadro. Yeni üye eklemek için listeye bir kayıt, src/assets/team içine id ile aynı adda fotoğraf ekleyin.
// Boş bırakılan alanlar sitede hiç görünmez.
export const departments = [
  { id: 'yonetim', label: 'Yönetim' },
  { id: 'yazilim', label: 'Bilgisayar / Yazılım' },
  { id: 'elektrik', label: 'Elektrik-Elektronik' },
  { id: 'makine', label: 'Makine' },
];

// Portre kadrajı: [yüzün x'i, yüzün y'si, kadrajın genişliği], hepsi fotoğrafa oranla (0–1).
// Listede olmayan fotoğraf ortadan kırpılır.
export const crops = {
  'ahmet-arhan-gursoy': [0.49, 0.36, 0.95],
  'atahan-karakas': [0.715, 0.475, 0.4],
  'burak-boz': [0.485, 0.32, 0.92],
  'enes-kerem-goksu': [0.48, 0.52, 0.85],
  'eren-can-donertas': [0.44, 0.5, 0.82],
  'kemal-hud-yetgin': [0.5, 0.46, 0.56],
  'mustafa-ozan-tatar': [0.54, 0.42, 0.56],
  'nihad-mahmood': [0.5, 0.375, 0.76],
  'oguz-giray-bori': [0.5, 0.52, 0.95],
  'yigit-eren-yilmaz': [0.38, 0.46, 0.75],
  'yusuf-enes-kutuk': [0.47, 0.48, 0.66],
  'yusuf-yanki-utgun': [0.54, 0.56, 0.85],
  'zeren-betul-dilek': [0.36, 0.5, 0.92],
};

export const team = [
  {
    id: "eren-can-donertas",
    name: "Eren Can Dönertaş",
    role: "Takım Kaptanı",
    dept: "yonetim",
    also: [
      {
        dept: "yazilim",
        role: "Otonom Görev Algoritmaları"
      }
    ],
    lead: true,
    email: "Alacakaranlik.iha@gmail.com",
    skills: [
      "Python",
      "C",
      "C++",
      "Sponsorluk-İletişim",
      "Algoritma",
      "Sunum",
      "Git"
    ],
    exp: [
      "Solarity AI (12.12.2025 – 19.04.2026)",
      "TUSAŞ (12.05.2026 – )"
    ],
    github: "https://github.com/Eren-Can-Donertas",
    linkedin: "https://www.linkedin.com/in/eren-can-donertas/",
    bio: "ALACAKARANLIK takım kaptanı ve algoritma/yazılım tarafında görev alan Eren Can Dönertaş, TOBB ETU Bilgisayar bölümü öğrencisidir. Python ve C++ alanlarında yazılım geliştirme; algoritma tasarımı, veri analizi, simülasyon ve otonom sistemler konularında çalışmaktadır. TUSAŞ staj deneyimi ve girişimcilik çalışmaları sayesinde savunma, havacılık ve teknoloji ekosistemine yakın bir perspektif kazanmıştır. Zifir projesinde takım koordinasyonu, teknik yol haritası, sponsor iletişimi, otonom görev algoritmaları ve hedef tespit/takip altyapısı üzerine katkı sağlamayı hedeflemektedir."
  },
  {
    id: "ahmet-arhan-gursoy",
    name: "Ahmet Arhan Gürsoy",
    role: "Elektronik Takım Kaptanı",
    dept: "elektrik",
    also: [
      {
        dept: "yonetim",
        role: "Elektronik Takım Kaptanı"
      }
    ],
    lead: true,
    email: "",
    skills: [
      "LTSpice",
      "Altium Designer",
      "Elektronik Devre Tasarımı",
      "Sosyal Medya"
    ],
    exp: [
      "Teknofest 2025"
    ],
    github: "https://github.com/aarhang",
    linkedin: "https://www.linkedin.com/in/ahmetarhangursoy/",
    bio: "ALACAKARANLIK Elektronik Takım Kaptanı olan ve elektronik devre tasarımcısı olarak görev yapan Arhan Gürsoy, TOBB Ekonomi ve Teknoloji Üniversitesi Elektrik & Elektronik Mühendisliği 3. sınıf öğrencisidir. LTSpice ve Altium Designer gibi donanım tasarım uygulamalarında yetkinliği olup, daha önce Teknofest 2025 İnsanlık Yararına Teknoloji yarışması finallerine katılmıştır ve hem takım yönetimi, hem de devre tasarımı anlamında tecrübeler edinmiştir. Zifir projesi boyunca hem İHA'nın tüm elektronik altyapısını sağlayarak hedefe ulaşılmasını, hem de yarışma sürecinin tamamında kaliteli içerikler üretmeyi amaçlamaktadır."
  },
  {
    id: "kemal-hud-yetgin",
    name: "Kemal Hud Yetgin",
    role: "Mekanik Takım Kaptanı",
    dept: "makine",
    also: [
      {
        dept: "yonetim",
        role: "Mekanik Takım Kaptanı"
      }
    ],
    lead: true,
    email: "",
    skills: [
      "SolidWorks Tasarım",
      "ANSYS Analiz"
    ],
    exp: [
      "TÜBİTAK SAGE (05.05.2025 – 14.08.2025)",
      "METALWORM Eklemeli İmalat (15.09.2025 – 15.03.2026)"
    ],
    github: "https://github.com/hudyetgin",
    linkedin: "https://www.linkedin.com/in/kemal-hud-yetgin-44b894244/",
    bio: "Mekanik takımı kaptanı olarak görev yapan Hud Yetgin, Makine Mühendisliği 4. sınıf öğrencisidir. Daha önce Teknofest Savaşan İHA yarışmasında mekanik takımında tasarım görevini üstlenmiştir. Bu takımda daha da deneyimlenerek yarışmalarda dereceye girmeyi hedeflemektedir."
  },
  {
    id: "yusuf-yanki-utgun",
    name: "Yusuf Yankı Ütgün",
    role: "Yazılım Ekip Lideri",
    dept: "yazilim",
    also: [
      {
        dept: "yonetim",
        role: "Yazılım Ekip Lideri"
      }
    ],
    lead: true,
    email: "",
    skills: [
      "ROS",
      "Docker",
      "Gazebo",
      "Python"
    ],
    exp: [
      "Havelsan (11.05.2026 – günümüz)"
    ],
    github: "https://github.com/yusufYankiUtgun",
    linkedin: "https://www.linkedin.com/in/yusuf-yanki-utgun",
    bio: "Yazılım ekibinin koordinasyonunu ve süreçlerin takibini üstlenir. Birinci önceliği yazılım ekibinin hazırladığı modüllerin önce simülasyon ortamında, sonrasında ise gerçek dünyada sorunsuz bir şekilde çalışmasının sağlanmasıdır; bu hedef doğrultusunda yazılım ekibinin hazırladığı modüllerin test edilebileceği uygun simülasyon ortamını geliştirir."
  },
  {
    id: "enes-kerem-goksu",
    name: "Enes Kerem Göksu",
    role: "Computer Vision",
    dept: "yazilim",
    also: [],
    lead: false,
    email: "",
    skills: [
      "Python",
      "C",
      "C++",
      "Git",
      "YOLO",
      "OpenCV"
    ],
    exp: [
      "AI Studio (12.05.2026 – )"
    ],
    github: "https://github.com/enescs",
    linkedin: "https://www.linkedin.com/in/enes-kerem-göksu-198428407",
    bio: "Alacakaranlık Bilgisayar takımında computer vision bölümünde görev yapan Enes Kerem Göksu, TOBB Ekonomi ve Teknoloji Üniversitesi Bilgisayar Mühendisliği 3. sınıf öğrencisidir. Bilgisayarla görü alanında veri mühendisliği ve model eğitimi süreçlerinde bulunur."
  },
  {
    id: "yusuf-enes-kutuk",
    name: "Yusuf Enes Kütük",
    role: "Computer Vision",
    dept: "yazilim",
    also: [],
    lead: false,
    email: "",
    skills: [
      "Python",
      "C",
      "Git",
      "YOLO",
      "OpenCV"
    ],
    exp: [
      "Roketsan (11.05.2026 – )"
    ],
    github: "https://github.com/yusuffeness",
    linkedin: "https://www.linkedin.com/in/yusuf-enes",
    bio: ""
  },
  {
    id: "oguz-giray-bori",
    name: "Oğuz Giray Bori",
    role: "Sunucu Haberleşmesi + YKİ Arayüzü",
    dept: "yazilim",
    also: [],
    lead: false,
    email: "",
    skills: [
      "Java",
      "Python",
      "C",
      "C++",
      "Docker"
    ],
    exp: [
      "TUSAŞ (12.05.2026 – )"
    ],
    github: "https://github.com/oguzgiraybori",
    linkedin: "https://www.linkedin.com/in/oguz-giray-bori",
    bio: "Alacakaranlık Bilgisayar takımında sunucu haberleşmesi ve YKİ arayüzü alanında görev yapan Oğuz Giray Bori, TOBB ETU Bilgisayar Mühendisliği 3. sınıf öğrencisi olmakta olup bilgisayar ağları ve siber güvenlik alanlarıyla ilgilenmektedir. TUSAŞ stajı sayesinde havacılık alanında deneyim kazanmıştır. Takımdaki görevi, İHA modüllerinin arayüz ve sunucu ile haberleşmesinin sağlanmasıdır."
  },
  {
    id: "yigit-eren-yilmaz",
    name: "Yiğit Eren Yılmaz",
    role: "Otonom Görev Algoritmaları",
    dept: "yazilim",
    also: [
      {
        dept: "yonetim",
        role: "Sosyal Medya Yöneticisi"
      }
    ],
    lead: false,
    email: "",
    skills: [
      "Python",
      "C",
      "Algoritma",
      "Git",
      "ROS"
    ],
    exp: [
      "Havelsan (11.05.2026 – )"
    ],
    github: "https://github.com/yigiterenyilmaz",
    linkedin: "https://www.linkedin.com/in/yiğit-eren-yilmaz-807045352/",
    bio: "Alacakaranlık Teknofest takımında Görev Bilgisayarı ve Otonom Sistemler alanında görev alacaktır."
  },
  {
    id: "nihad-mahmood",
    name: "Nihad Mahmood",
    role: "Haberleşme Sistemleri",
    dept: "elektrik",
    also: [],
    lead: false,
    email: "",
    skills: [
      "Diyagramla devre ve mimari tasarımı",
      "GNU Radio",
      "Python",
      "C/C++",
      "Güç ve Isı Hesaplamaları",
      "Analog Devre Tasarımı",
      "Analog-Dijital Sinyal İşleme"
    ],
    exp: [
      "Ankara Arçelik Bulaşık Makinesi İşletmesi (12.01.2026 – 20.04.2026)"
    ],
    github: "https://github.com/nihatgn",
    linkedin: "https://www.linkedin.com/in/nihad-mahmood-309136294",
    bio: "Haberleşme Sistemleri Tasarım ve Entegrasyon Sorumlusu olarak görev yapan Nihad Mahmood, TOBB Ekonomi ve Teknoloji Üniversitesi Elektrik ve Elektronik Mühendisliği 4. sınıf öğrencisidir. Daha önce Uluslararası Sabit Kanat İnsansız Hava Aracı (İHA) yarışmasında yer alarak aracın güç mimarisini başarıyla tasarlamış ve donanım süreçlerinde önemli tecrübeler edinmiştir. Bu proje kapsamında, güç mimarisi ve elektronik altyapı süreçlerine katkı sağlamaya devam etmenin yanı sıra; odak noktasını haberleşme teknolojilerine genişleterek bu alanda kendini geliştirmeyi ve yeni sorumluluklar üstlenmeyi amaçlamaktadır. İHA ile yer istasyonu arasındaki kesintisiz veri aktarımının sağlanması, telemetri altyapılarının tasarlanması ve bu sistemlerin araca sorunsuz entegre edilmesi üzerine çalışmaktadır."
  },
  {
    id: "burak-boz",
    name: "Burak Boz",
    role: "Haberleşme",
    dept: "elektrik",
    also: [],
    lead: false,
    email: "",
    skills: [
      "LTSpice",
      "MATLAB",
      "CST Studio"
    ],
    exp: [
      "Sağlamtek (11.05.2026 – )"
    ],
    github: "https://github.com/burak0b",
    linkedin: "https://www.linkedin.com/in/burak-boz-956678297",
    bio: ""
  },
  {
    id: "zeren-betul-dilek",
    name: "Zeren Betül Dilek",
    role: "Donanım Tasarım – Güç",
    dept: "elektrik",
    also: [],
    lead: false,
    email: "",
    skills: [
      "LTSpice"
    ],
    exp: [
      "Roketsan (11.05.2026 – )"
    ],
    github: "",
    linkedin: "",
    bio: ""
  },
  {
    id: "mustafa-ozan-tatar",
    name: "Mustafa Ozan Tatar",
    role: "",
    dept: "makine",
    also: [],
    lead: false,
    email: "",
    skills: [
      "Tasarım",
      "Dinamik/Yapısal Analiz",
      "Topoloji Optimizasyonu"
    ],
    exp: [],
    github: "",
    linkedin: "https://www.linkedin.com/in/mustafa-ozan-tatar-0a87223a8",
    bio: "Mekanik biriminde çalışan Mustafa Ozan Tatar, Makine Mühendisliği 3. sınıf öğrencisidir. Daha önce Teknofest roket yarışmasında tasarım ve yapısal analiz görevlerini üstlenmiştir. Bu takımda yeni beceriler geliştirmek istemektedir."
  },
  {
    id: "atahan-karakas",
    name: "Atahan Karakaş",
    role: "",
    dept: "makine",
    also: [],
    lead: false,
    email: "",
    skills: [
      "SolidWorks Tasarım",
      "MATLAB & Simulink Performans Analizleri ve Simülasyon"
    ],
    exp: [
      "FNSS Savunma Sistemleri – Analiz, Modelleme ve Simülasyon Birimi (12.01.2026 – 20.04.2026)"
    ],
    github: "https://github.com/atahankarakas",
    linkedin: "https://www.linkedin.com/in/atahan-karakaş-204806293",
    bio: ""
  }
];

export const deptLabel = (id) => departments.find((d) => d.id === id)?.label ?? '';
