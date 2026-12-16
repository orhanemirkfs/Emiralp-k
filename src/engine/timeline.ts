export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const WIDE_VIDEO_WIDTH = 1920;
export const WIDE_VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 30;

export type VideoAspect = '9:16' | '16:9';
export type EpisodeId =
  | 'beetle'
  | 'woodpecker'
  | 'jellyfish'
  | 'biology'
  | 'mirror'
  | 'oilfire'
  | 'badger'
  | 'hypnic'
  | 'voice'
  | 'sinan'
  | 'tea'
  | 'earworm'
  | 'lightning'
  | 'soz';

export const CLOSING_HOLD_SEC = 0.48;

export const DEFAULT_CHARACTER_IMAGE_URL =
  '/assets/aistudio/Renkli___p_Adam_Deniz_Manzaras__cca9c692.png';

export const BEETLE_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-06T22_56_45_Roger_-_Laid-Back__Casual__Resonant_pre_s50_sim75_v4_acbee5b3.mp3';

export const WOODPECKER_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-07T21_24_02_Adam_-_Dominant__Firm_pre_s50_sim75_v4_59f1e5b3.mp3';

export const JELLYFISH_AUDIO_URL =
  '/assets/aistudio/jellyfish_v2_mastered.mp3';

export const BIOLOGY_AUDIO_URL =
  '/assets/aistudio/biology_v2_mastered.mp3';

export const MIRROR_AUDIO_URL =
  '/assets/aistudio/mirror_v2_mastered.mp3';

export const OILFIRE_AUDIO_URL =
  '/assets/aistudio/oilfire_v3_mastered.mp3';

export const BADGER_AUDIO_URL =
  '/assets/aistudio/badger_v3_mastered.mp3';

export const HYPNIC_AUDIO_URL =
  '/assets/aistudio/hypnic_v3_mastered.mp3';

export const VOICE_AUDIO_URL =
  '/assets/aistudio/voice_v3_mastered.mp3';

export const SINAN_AUDIO_URL =
  '/assets/aistudio/sinan_v2_mastered.mp3';

export const TEA_AUDIO_URL =
  '/assets/aistudio/tea_v2_mastered.mp3';

export const EARWORM_AUDIO_URL =
  '/assets/aistudio/earworm_duet_mastered.mp3';

export const LIGHTNING_AUDIO_URL =
  '/assets/aistudio/lightning_duet_mastered.mp3';

export const PROJECT_TITLE = 'Ağaçkakanın Beyni Neden Sarsılmıyor?';
export const PROJECT_SLUG = 'agackakan-efsane-vs-gercek-oriwoodkid';
export const DEFAULT_DURATION = 28.43;
export const DEFAULT_AUDIO_URL = WOODPECKER_AUDIO_URL;

/**
 * oriwoodkid Kanal Stil Kartı — Akdeniz Saha Paleti + Orman/Tahta Vurguları
 */
export const PALETTE = {
  ink: '#14191F',
  paper: '#F6ECD8',
  paperDark: '#E6D6B8',
  turquoise: '#14B8C4',
  turquoiseLight: '#5DE0E8',
  olive: '#6BBF3B',
  oliveDark: '#478B24',
  chalkboard: '#264B3A',
  chalkboardDark: '#1A3629',
  cobalt: '#1B4D89',
  cobaltDark: '#123663',
  amber: '#F4B83A',
  amberDark: '#D1921D',
  coral: '#D9483B',
  coralLight: '#F47669',
  wood: '#8C5A34',
  woodDark: '#633C1F',
  woodLight: '#C88E56',
  charcoal: '#23262A',
  charcoalShadow: '#15171A',
  white: '#F7F8FA',
  skin: '#F6EFE6',
  skinShadow: '#DFD2C2',
  skyTop: '#4FB8E8',
  skyBot: '#BFEAF9',
  nightBg: '#101E1B',
} as const;

export type ShotKind =
  // Episode 2: Woodpecker
  | 'versus_myth'
  | 'trunk_hammer'
  | 'chalkboard_hammer_lab'
  | 'skull_impact_xray'
  | 'brain_scale_balance'
  | 'pressure_chart_board'
  | 'woodland_opinion'
  | 'comic_panel_finale'
  // Episode 1: Bombardier Beetle
  | 'beetle_spray_hook'
  | 'beetle_specimen_card'
  | 'beetle_curious_question'
  | 'beetle_two_chambers'
  | 'beetle_reaction_chamber'
  | 'beetle_pulsed_jet'
  | 'beetle_mediterranean_opinion'
  | 'beetle_comic_finale'
  // Episode 3: Immortal Jellyfish
  | 'jelly_rewind_hook'
  | 'jelly_scale_mediterranean'
  | 'jelly_cell_reset'
  | 'jelly_butterfly_gag'
  | 'jelly_fish_caveat'
  | 'jelly_akdeniz_opinion'
  | 'jelly_comic_finale'
  // Episode 4: 16:9 Widescreen — Female & Male Biology (Hormones, Metabolism, Psychology)
  | 'bio_intro_hook'
  | 'bio_thermal_engine'
  | 'bio_stress_brain'
  | 'bio_color_vision'
  | 'bio_tears_chemistry'
  | 'bio_energy_strategy'
  | 'bio_closing_harmony'
  // Episode 5: 9:16 High-Retention Shorts — Fotoğraflarda Neden Çirkin Çıkıyorsun? (Aşinalık Etkisi)
  | 'mirror_shock_hook'
  | 'mirror_vs_camera_snap'
  | 'mirror_brain_trick'
  | 'mirror_flip_habit'
  | 'mirror_mere_exposure'
  | 'mirror_rear_camera'
  | 'mirror_not_ugly_reveal'
  | 'mirror_good_news_finale'
  // Episode 6: 9:16 Viral Science Shorts — Yanan Yağa Neden ASLA Su Dökmemelisin? (1.700× Buhar Patlaması)
  | 'oil_pan_grab_hook'
  | 'oil_fireball_sim'
  | 'oil_density_cutaway'
  | 'oil_steam_1700_macro'
  | 'oil_three_rules_rapid'
  | 'oil_calm_finale'
  // Episode 7: 9:16 Viral Wildlife Science + Comedy Shorts — Bal Porsuğu (Doğanın Hile Kodu!)
  | 'badger_lion_hook'
  | 'badger_cheat_code'
  | 'badger_loose_skin'
  | 'badger_venom_mutation'
  | 'badger_cobra_nap'
  | 'badger_tv_finale'
  // Episode 8 (Tek Seferlik Deney): Uykuya Dalarken Neden Boşluğa Düşüp Zıplıyoruz? (Hipnik Sıçrama)
  | 'hypnic_bed_drop_hook'
  | 'hypnic_mert_reaction'
  | 'hypnic_brain_control_room'
  | 'hypnic_shock_jolt'
  | 'hypnic_ancestor_tree'
  | 'hypnic_triggers_rapid'
  | 'hypnic_finale_loop'
  // Episode 9: Kendi Ses Kaydımızı Dinleyince Neden Garip Geliyor? (Kemik İletimi)
  | 'voice_whatsapp_cringe_hook'
  | 'voice_mert_denial'
  | 'voice_two_paths_xray'
  | 'voice_phone_mic_truth'
  | 'voice_brain_stranger_shock'
  | 'voice_finale_cta'
  // Episode 10 (Yeni Format — Tuhaf Olay -> Gizli Sebep): Süleymaniye'ye Neden Devekuşu Yumurtası Astılar?
  | 'sinan_egg_hook'
  | 'sinan_weird_question'
  | 'sinan_spider_problem'
  | 'sinan_scent_shield'
  | 'sinan_finale_cta'
  // Episode 11 (Yeni Format — Günlük Sır -> Gizli Mühendislik): Çay Bardağı Neden İnce Bellidir?
  | 'tea_pour_hook'
  | 'tea_myth_twist'
  | 'tea_thermal_physics'
  | 'tea_ergo_clarity'
  | 'tea_finale_cta'
  // Episode 12 (Temiz Editorial Stil — Günlük Hayat + İkili Diyalog): Aynı Şarkı Kafanda Neden Takılı Kalır? (Kulak Kurdu)
  | 'earworm_hum_hook'
  | 'earworm_reveal'
  | 'earworm_vinyl_loop'
  | 'earworm_two_fixes'
  | 'earworm_gum_finale'
  // Episode 13 (Editorial Bilim + Mizah · 37.30 sn · Orhan + Mert): Yıldırım Çarparsa Vücuduna Ne Olur?
  | 'lightning_90_hook'
  | 'lightning_sun_react'
  | 'lightning_flashover_xray'
  | 'lightning_lichtenberg'
  | 'lightning_tree_finale'
  // Episode 14 (Sessiz + Metinli Hikâye · 61.0 sn): Zenginin Tutamadığı Söz...
  | 'soz_intro_note'
  | 'soz_walk_meet'
  | 'soz_ask_cold'
  | 'soz_promise_coat'
  | 'soz_palace_forget'
  | 'soz_morning_rush'
  | 'soz_tragic_discovery'
  | 'soz_note_flashback'
  | 'soz_moral_lesson'
  | 'soz_ending_note';

export interface ShotSpec {
  id: string;
  index: number;
  title: string;
  kind: ShotKind;
  start: number;
  end: number;
  spoken: string;
  cueWord: string;
  location: string;
}

export interface EpisodeDefinition {
  id: EpisodeId;
  shortLabel: string;
  title: string;
  slug: string;
  aspect: VideoAspect;
  width: number;
  height: number;
  audioUrl: string;
  audioLabel: string;
  defaultDuration: number;
  closingHoldSec?: number;
  shots: ShotSpec[];
  shortsMetadata: string;
}

/**
 * Episode 1: Bombardıman Böceği — exact acoustic boundaries (32.76s + 0.48s closing hold = 33.24s)
 */
export const BEETLE_SHOTS: ShotSpec[] = [
  {
    id: 'b_shot_1',
    index: 1,
    title: 'Orman Zemini: 100°C Kaynar Savunma',
    kind: 'beetle_spray_hook',
    start: 0.0,
    end: 5.8,
    spoken:
      'Şu küçücük böcek, kendine saldıran bir kurbağaya tam yüz derece kaynar sıvı püskürtüyor.',
    cueWord: 'yüz derece',
    location: 'Orman Zemini · Pusu',
  },
  {
    id: 'b_shot_2',
    index: 2,
    title: 'Saha Masası: Bombardıman Böceği',
    kind: 'beetle_specimen_card',
    start: 5.8,
    end: 7.8,
    spoken: 'Adı bombardıman böceği.',
    cueWord: 'bombardıman böceği',
    location: 'Saha İnceleme Masası',
  },
  {
    id: 'b_shot_3',
    index: 3,
    title: 'Merak Sorusu: Kendi İçi Neden Yanmıyor?',
    kind: 'beetle_curious_question',
    start: 7.8,
    end: 10.33,
    spoken: 'Peki kendi içi neden yanmıyor?',
    cueWord: 'neden yanmıyor',
    location: 'Akdeniz Tepesi · Yakın Plan',
  },
  {
    id: 'b_shot_4',
    index: 4,
    title: 'Kimya Planı: İki Ayrı Güvenli Oda',
    kind: 'beetle_two_chambers',
    start: 10.33,
    end: 15.26,
    spoken:
      'Çünkü karnında iki ayrı odada hidrojen peroksit ve hidrokinon tutuyor.',
    cueWord: 'iki ayrı odada',
    location: 'Teknik Blueprint Şeması',
  },
  {
    id: 'b_shot_5',
    index: 5,
    title: '3. Reaksiyon Odası: Anında 100°C Kaynama',
    kind: 'beetle_reaction_chamber',
    start: 15.26,
    end: 19.6,
    spoken:
      'Tehlike anında kapaklar açılıyor, sıvılar üçüncü odada birleşip anında kaynıyor',
    cueWord: 'anında kaynıyor',
    location: 'Reaksiyon Odası Kesiti',
  },
  {
    id: 'b_shot_6',
    index: 6,
    title: 'Kesik Atışlar: Saniyede Yüzlerce Püskürtme',
    kind: 'beetle_pulsed_jet',
    start: 19.6,
    end: 23.8,
    spoken: 've saniyede yüzlerce kesik atışla dışarı fırlıyor.',
    cueWord: 'kesik atışla',
    location: 'Orman Zemini · Yüksek Hız',
  },
  {
    id: 'b_shot_7',
    index: 7,
    title: 'Benim Yorumum: Ekosistem Savunma Stratejisi',
    kind: 'beetle_mediterranean_opinion',
    start: 23.8,
    end: 29.87,
    spoken:
      'Bana göre bu, doğanın kendi döngüsündeki ekosistem savunma stratejilerinin harika bir örneği.',
    cueWord: 'savunma stratejilerinin',
    location: 'Akdeniz Sahil Patikası',
  },
  {
    id: 'b_shot_8',
    index: 8,
    title: 'Kapanış: 3 Kareli Çizgi Roman Özeti',
    kind: 'beetle_comic_finale',
    start: 29.87,
    end: 33.24,
    spoken: 'Küçük olmak, doğada savunmasız olmak değil.',
    cueWord: 'savunmasız olmak değil',
    location: 'Çizgi Roman Kapanışı',
  },
];

/**
 * Episode 2: Ağaçkakan — exact acoustic boundaries (27.95s + 0.48s closing hold = 28.43s)
 */
export const DEFAULT_SHOTS: ShotSpec[] = [
  {
    id: 'shot_1',
    index: 1,
    title: 'Efsane vs Gerçek: Sünger Kask Yanılgısı',
    kind: 'versus_myth',
    start: 0.0,
    end: 5.68,
    spoken:
      'Ağaçkakanın kafasında şok emici sünger yok — bu yıllardır tekrarlanan bir efsaneymiş.',
    cueWord: 'efsane',
    location: 'Bölünmüş Ekran · Efsane vs Gerçek',
  },
  {
    id: 'shot_2',
    index: 2,
    title: 'Çam Gövdesi: Saniyede 20 Vuruş',
    kind: 'trunk_hammer',
    start: 5.68,
    end: 8.9,
    spoken: 'Saniyede yirmi kez ağaca vuran kuşun kafatası,',
    cueWord: 'saniyede yirmi kez',
    location: 'Çam Ormanı Gövdesi',
  },
  {
    id: 'shot_3',
    index: 3,
    title: 'Kara Tahta Deneyi: Sünger vs Sert Çekiç',
    kind: 'chalkboard_hammer_lab',
    start: 8.9,
    end: 12.31,
    spoken: 'enerjiyi kaybetmemek için sert bir çekiç gibi davranıyor.',
    cueWord: 'sert bir çekiç',
    location: 'Sınıf Kara Tahtası',
  },
  {
    id: 'shot_4',
    index: 4,
    title: 'Kafatası Kesiti: Doğrudan Darbe İletimi',
    kind: 'skull_impact_xray',
    start: 12.31,
    end: 14.57,
    spoken: 'Darbe doğrudan beyne iletiliyor.',
    cueWord: 'doğrudan beyne',
    location: 'Biyomekanik Kesit',
  },
  {
    id: 'shot_5',
    index: 5,
    title: 'Ölçek Terazisi: Birkaç Gramlık Beyin',
    kind: 'brain_scale_balance',
    start: 14.57,
    end: 17.91,
    spoken: 'Ama beyni yalnızca birkaç gram ağırlığında olduğu için,',
    cueWord: 'birkaç gram',
    location: 'Fizik Ölçek Terazisi',
  },
  {
    id: 'shot_6',
    index: 6,
    title: 'Basınç Grafiği: Sarsıntı Eşiğinin Altında',
    kind: 'pressure_chart_board',
    start: 17.91,
    end: 21.0,
    spoken: 'iç basınç sarsıntı eşiğinin çok altında kalıyor.',
    cueWord: 'sarsıntı eşiğinin altında',
    location: 'Kara Tahta Grafiği',
  },
  {
    id: 'shot_7',
    index: 7,
    title: 'Benim Yorumum: Yaratılış Harikası',
    kind: 'woodland_opinion',
    start: 21.0,
    end: 24.89,
    spoken: 'Bence bu milimetrik fizik uyumu tam bir yaratılış harikası.',
    cueWord: 'yaratılış harikası',
    location: 'Çam Ormanı Açıklığı',
  },
  {
    id: 'shot_8',
    index: 8,
    title: 'Kapanış: 3 Kareli Çizgi Roman Özeti',
    kind: 'comic_panel_finale',
    start: 24.89,
    end: 28.43,
    spoken: 'Doğa şok emici yerine ölçeği kullanmış.',
    cueWord: 'ölçeği kullanmış',
    location: 'Çizgi Roman Kapanışı',
  },
];

/**
 * Episode 3: Ölümsüz Denizanası — exact acoustic boundaries of Orhan's 32.76s recording + 0.48s closing hold = 33.24s
 */
export const JELLYFISH_SHOTS: ShotSpec[] = [
  {
    id: 'j_shot_1',
    index: 1,
    title: 'Su Altı Kanca: Geri Saran Biyolojik Saat',
    kind: 'jelly_rewind_hook',
    start: 0.0,
    end: 4.32,
    spoken:
      'Yaşlanınca ölmek yerine tekrar bebek olan gerçek bir hayvan var.',
    cueWord: 'tekrar bebek',
    location: 'Derin Akdeniz · Biyolojik Saat',
  },
  {
    id: 'j_shot_2',
    index: 2,
    title: 'Ölçek & Akdeniz: Tırnaktan Bile Küçük (~4.5 mm)',
    kind: 'jelly_scale_mediterranean',
    start: 4.32,
    end: 10.62,
    spoken:
      "Adı ölümsüz denizanası — serçe parmağının tırnağından bile küçük ve Akdeniz'de bile yaşıyor.",
    cueWord: 'akdeniz',
    location: 'Saha Ölçek Defteri · 10× Büyüteç',
  },
  {
    id: 'j_shot_3',
    index: 3,
    title: 'Hücre Sıfırlama: Yetişkinden Polip Bebekliğine',
    kind: 'jelly_cell_reset',
    start: 10.62,
    end: 15.97,
    spoken:
      'Yaralandığında ya da yaşlandığında ölmek yerine hücrelerini sıfırlayıp en başa dönüyor.',
    cueWord: 'hücrelerini sıfırlayıp',
    location: 'Biyoloji Kesiti · Sıfırlama Döngüsü',
  },
  {
    id: 'j_shot_4',
    index: 4,
    title: 'Görsel Benzetme: Kelebek ↺ Tırtıl Gibi!',
    kind: 'jelly_butterfly_gag',
    start: 15.97,
    end: 18.8,
    spoken: 'Tıpkı bir kelebeğin tekrar tırtıla dönmesi gibi!',
    cueWord: 'kelebeğin tekrar tırtıla',
    location: 'Saha Defteri · Görsel Benzetme',
  },
  {
    id: 'j_shot_5',
    index: 5,
    title: 'Gerçeklik Kontrolü: Yem Olursa Ölür, Yaşlılıktan Asla!',
    kind: 'jelly_fish_caveat',
    start: 18.8,
    end: 23.37,
    spoken: 'Elbette bir balığa yem olursa ölür, ama yaşlılıktan asla ölmüyor.',
    cueWord: 'yaşlılıktan asla',
    location: 'Resif · Biyolojik Ölümsüzlük',
  },
  {
    id: 'j_shot_6',
    index: 6,
    title: 'Benim Yorumum: Biyolojik Sıfırlama Mucizesi',
    kind: 'jelly_akdeniz_opinion',
    start: 23.37,
    end: 28.62,
    spoken:
      'Bence doğanın bu biyolojik sıfırlama kodu insanı hayrete düşüren tam bir mucize.',
    cueWord: 'tam bir mucize',
    location: 'Akdeniz Sahil Patikası',
  },
  {
    id: 'j_shot_7',
    index: 7,
    title: 'Kapanış: 3 Kareli Çizgi Roman & İzleyici Sorusu',
    kind: 'jelly_comic_finale',
    start: 28.62,
    end: 33.24,
    spoken: 'Peki sen, hayatı en baştan sıfırlama şansın olsa kullanır mıydın?',
    cueWord: 'kullanır mıydın',
    location: 'Çizgi Roman Kapanışı',
  },
];

/**
 * Episode 4: 16:9 Yatay Uzun Video — Kadın ve Erkek Vücudu: 5 Bilimsel Fark
 * Exact acoustic boundaries of Orhan's 116.04s recording + 0.72s warm closing hold = 116.76s
 */
export const BIOLOGY_SHOTS: ShotSpec[] = [
  {
    id: 'bio_shot_1',
    index: 1,
    title: 'Giriş: Aynı Oda, İki Farklı Biyoloji',
    kind: 'bio_intro_hook',
    start: 0.0,
    end: 14.59,
    spoken:
      'Aynı odada oturan iki kişiden biri tişörtle terlerken diğeri neden battaniyeye sarılır? Ya da aynı krize biri susup kapanarak, diğeri konuşup dertleşerek tepki verir? Cevap karakter değil; milyonlarca yıllık biyoloji ve hormonlar.',
    cueWord: 'biyoloji ve hormonlar',
    location: 'Giriş · Biyoloji & Hormonlar',
  },
  {
    id: 'bio_shot_2',
    index: 2,
    title: '01 · İç Motor: Testosteron vs Östrojen Isı Dengesi',
    kind: 'bio_thermal_engine',
    start: 14.59,
    end: 34.27,
    spoken:
      'İlk fark içerideki motordan geliyor. Erkeklerde testosteron, kas kütlesini artırdığı için vücut dinlenirken bile daha fazla ısı üretir. Kadınlarda ise östrojen, soğukta kan damarlarını daraltıp ısıyı hayati organlarda toplar. Bu yüzden bir kadının elleri ve ayakları buz gibiyken, iç sıcaklığı aslında daha stabildir.',
    cueWord: 'iç sıcaklığı daha stabildir',
    location: '01 · Metabolizma & Isı',
  },
  {
    id: 'bio_shot_3',
    index: 3,
    title: '02 · Stres & Beyin: Savaş-Kaç vs Bağ Kur',
    kind: 'bio_stress_brain',
    start: 34.27,
    end: 54.49,
    spoken:
      'İkinci fark, stres anında beynin verdiği komut. Baskı altında erkek beyninde adrenalin öne çıkar ve klasik savaş ya da kaç modu açılır; bu yüzden sorunları tek başına, sessizce çözme eğilimi artar. Kadınlarda ise kortizolün yanında oksitosin de salgılanır; bu hormon beyni bağ kur ve paylaş moduna yönlendirir.',
    cueWord: 'bağ kur ve paylaş',
    location: '02 · Stres & Nörobilim',
  },
  {
    id: 'bio_shot_4',
    index: 4,
    title: '03 · Renk Algısı: Çift X Kromozomu Avantajı',
    kind: 'bio_color_vision',
    start: 54.49,
    end: 69.59,
    spoken:
      'Üçüncü fark gözlerimizde saklı. Kırmızı ve yeşil tonlarını ayırt eden genler X kromozomu üzerinde taşınır. Kadınlarda iki X kromozomu bulunduğu için, bir erkeğin sadece kırmızı deyip geçtiği bir renkte, kadın gözü birkaç farklı tonu rahatça seçebilir.',
    cueWord: 'birkaç farklı tonu',
    location: '03 · Optik & Genetik',
  },
  {
    id: 'bio_shot_5',
    index: 5,
    title: '04 · Ağlama Biyolojisi: Prolaktin ve Anatomi',
    kind: 'bio_tears_chemistry',
    start: 69.59,
    end: 87.14,
    spoken:
      'Dördüncü fark duygusallıktan çok kimya meselesi. Kadınlarda gözyaşı üretimini destekleyen prolaktin hormonu daha yüksektir; üstelik gözyaşı kanalları yapısal olarak biraz daha dardır. Yani duygusal bir anda gözyaşının daha hızlı taşması zayıflık değil, doğrudan hormonların ve anatominin bir sonucudur.',
    cueWord: 'hormonların ve anatominin',
    location: '04 · Prolaktin & Kimya',
  },
  {
    id: 'bio_shot_6',
    index: 6,
    title: '05 · Enerji Stratejisi: Patlayıcı Hız vs Dayanıklılık',
    kind: 'bio_energy_strategy',
    start: 87.14,
    end: 104.6,
    spoken:
      'Son farksa enerji stratejisi. Erkek vücudu testosteron sayesinde kısa süreli patlayıcı güçte öne çıkarken, kadın vücudu enerji depolarını daha verimli kullanır ve kas yorgunluğuna karşı daha dirençlidir. Yani biri kısa mesafe hızına, diğeri uzun soluklu dayanıklılığa göre optimize edilmiştir.',
    cueWord: 'uzun soluklu dayanıklılık',
    location: '05 · Metabolik Strateji',
  },
  {
    id: 'bio_shot_7',
    index: 7,
    title: 'Kapanış: Doğanın Tamamlayıcı Tasarımı & Soru',
    kind: 'bio_closing_harmony',
    start: 104.6,
    end: 116.76,
    spoken:
      'Bence bu farkların hiçbiri bir üstünlük yarışı değil; doğanın iki tarafı birbirini tamamlayacak şekilde tasarlamasının kanıtı. Peki bu beş maddeden sende en çok hangisi birebir tutuyor? Yorumlarda buluşalım.',
    cueWord: 'yorumlarda buluşalım',
    location: 'Kapanış · Benim Yorumum',
  },
];

/**
 * Episode 5: Fotoğraflarda Neden Çirkin Çıkıyorsun? (Aşinalık Etkisi)
 * Exact silencedetect boundaries of Orhan's 33.724s recording + 0.48s closing hold = 34.20s
 */
export const MIRROR_SHOTS: ShotSpec[] = [
  {
    id: 'm_shot_1',
    index: 1,
    title: '0. Saniye Kanca: Ayna vs Kamera Şoku!',
    kind: 'mirror_shock_hook',
    start: 0.0,
    end: 2.45,
    spoken: 'Fotoğraflarda neden hep çirkin çıkıyorsun?',
    cueWord: 'çirkin çıkıyorsun',
    location: 'Bölünmüş Ekran · Ayna vs Kamera',
  },
  {
    id: 'm_shot_2',
    index: 2,
    title: 'Aynada 10/10 · Arka Kamera Flaşı!',
    kind: 'mirror_vs_camera_snap',
    start: 2.45,
    end: 7.05,
    spoken:
      'Aynada gayet iyi görünürken, biri kamerayı açtığı an yüzün garip mi duruyor?',
    cueWord: 'kamerayı açtığı an',
    location: 'Oda Aynası · Flaş Anı',
  },
  {
    id: 'm_shot_3',
    index: 3,
    title: 'Sorun Sende Değil · Beyninin Hilesi',
    kind: 'mirror_brain_trick',
    start: 7.05,
    end: 10.35,
    spoken: 'Sorun sende değil, tamamen beyninin bir hilesi.',
    cueWord: 'beyninin bir hilesi',
    location: 'Psikoloji Mührü · Beyin Şeması',
  },
  {
    id: 'm_shot_4',
    index: 4,
    title: 'Optik Yansıma: Soldan Sağa Ters & Alışma',
    kind: 'mirror_flip_habit',
    start: 10.35,
    end: 16.02,
    spoken:
      'Ayna seni her gün soldan sağa ters gösterir. Beynin de yıllarca bu ters yüzüne alışır.',
    cueWord: 'ters yüzüne alışır',
    location: 'Kara Tahta · Optik Yansıma',
  },
  {
    id: 'm_shot_5',
    index: 5,
    title: 'Psikoloji Kuralı: Aşinalık Etkisi',
    kind: 'mirror_mere_exposure',
    start: 16.02,
    end: 18.8,
    spoken: 'Buna psikolojide Aşinalık Etkisi denir.',
    cueWord: 'aşinalık etkisi',
    location: 'Psikoloji Notu · Mere-Exposure',
  },
  {
    id: 'm_shot_6',
    index: 6,
    title: 'Arka Kamera: İnsanların Gördüğü Gerçek Yüz',
    kind: 'mirror_rear_camera',
    start: 18.8,
    end: 24.05,
    spoken:
      'Ama arka kamera seni çevirmeden, yani insanların seni gerçekte gördüğü gibi çeker.',
    cueWord: 'gerçekte gördüğü gibi',
    location: 'Vizör · Gerçek Açı',
  },
  {
    id: 'm_shot_7',
    index: 7,
    title: 'Çirkin Değilsin: Beynin Gerçek Yüzüne Yabancı!',
    kind: 'mirror_not_ugly_reveal',
    start: 24.05,
    end: 29.02,
    spoken:
      'Yani aslında çirkin çıkmıyorsun; sadece beynin kendi gerçek yüzüne yabancı!',
    cueWord: 'gerçek yüzüne yabancı',
    location: 'Çizgi Komedi · Dedektif Beyin',
  },
  {
    id: 'm_shot_8',
    index: 8,
    title: 'İyi Haber: Herkes O Yüzüne Çoktan Alıştı!',
    kind: 'mirror_good_news_finale',
    start: 29.02,
    end: 34.2,
    spoken:
      'İyi haber şu: seni gören herkes zaten o yüzüne çoktan alışmış durumda.',
    cueWord: 'çoktan alışmış durumda',
    location: '3 Kareli Çizgi Roman Kapanışı',
  },
];

/**
 * Episode 6: 9:16 Yüksek Kalite Bilim Shorts — Yanan Yağa Neden ASLA Su Dökmemelisin?
 * Ultra sıkı 0. saniye şok kancalı + İki Sesli (Orhan + Taha Mert) ses kaydına (50.28s + 0.48s kapanış = 50.76s) milisaniye kilitli zamanlama!
 */
export const OILFIRE_SHOTS: ShotSpec[] = [
  {
    id: 'of_shot_1',
    index: 1,
    title: '0. Saniye Şok Kanca: DUR! Sakın Dökme! & Bilekten Yakalama',
    kind: 'oil_pan_grab_hook',
    start: 0.0,
    end: 5.51,
    spoken:
      'Dur, sakın dökme! Tavada yağ alev aldı! — (Mert): "Ama ateş bu, su söndürmez mi?"',
    cueWord: 'Dur, sakın dökme!',
    location: 'Mutfak · 0. Saniye Şok Kanca',
  },
  {
    id: 'of_shot_2',
    index: 2,
    title: 'Yanlış Hamle: Alev Tavana Fırlar!',
    kind: 'oil_fireball_sim',
    start: 5.51,
    end: 13.01,
    spoken:
      'Bak, o suyu kızgın yağa döktüğün an ateş sönmez; aksine dev bir alev topu saniyeler içinde tavana kadar fırlar.',
    cueWord: 'tavana kadar fırlar',
    location: 'Ocak · Alev Simülasyonu',
  },
  {
    id: 'of_shot_3',
    index: 3,
    title: 'Bilim 1: Yoğunluk Kuralı (Su Dibe Çöker)',
    kind: 'oil_density_cutaway',
    start: 13.01,
    end: 21.85,
    spoken:
      'Çünkü yağ sudan hafiftir ve suyla karışmaz. Döktüğün su alevin üstünde durmaz, yağın içinden geçip doğrudan kızgın tavanın dibine çöker.',
    cueWord: 'dibine çöker',
    location: 'Tava Kesiti · Yoğunluk Fiziği',
  },
  {
    id: 'of_shot_4',
    index: 4,
    title: 'Makro Fizik: 350°C ve 1.700 Kat Buhar Patlaması!',
    kind: 'oil_steam_1700_macro',
    start: 21.85,
    end: 33.06,
    spoken:
      'Su yüz derecede kaynar ama yanan yağ üç yüz elli derecedir. Dibe inen damla anında buhara dönüşüp hacmini tam bin yedi yüz kat büyütür ve yanan yağı havaya püskürtür.',
    cueWord: 'bin yedi yüz kat',
    location: 'Makro Kesit · 1.700× Buhar',
  },
  {
    id: 'of_shot_5',
    index: 5,
    title: '3 Altın Kural: Ocağı Kapat, Kapakla Ört!',
    kind: 'oil_three_rules_rapid',
    start: 33.06,
    end: 43.51,
    spoken:
      'O yüzden yağ yangınında su yok! Önce ocağı kapatıyorsun. Sonra metal bir kapakla tavanın üstünü yavaşça örtüp oksijeni kesiyorsun. Alev saniyeler içinde söner.',
    cueWord: 'oksijeni kesiyorsun',
    location: 'Hızlı Kurgu · 3 Altın Kural',
  },
  {
    id: 'of_shot_6',
    index: 6,
    title: 'Kapanış: Sakin Mutfak & Mert Bardağı Bırakıyor',
    kind: 'oil_calm_finale',
    start: 43.51,
    end: 50.76,
    spoken:
      'Tava tamamen soğuyana kadar kapağı sakın açma. Mert bu sefer elindeki su bardağını sessizce tezgâha bırakıyor.',
    cueWord: 'kapağı sakın açma',
    location: 'Mutfak · Kapanış',
  },
];

/**
 * Episode 7: 9:16 Yüksek Kalite Bilim + Mizah Shorts — Bal Porsuğu (Doğanın Hile Kodu!)
 * İki Sesli (Orhan + Taha Mert) doğal ritimli ses kaydına (49.97s + 0.57s kapanış = 50.54s) milisaniye kilitli zamanlama!
 */
export const BADGER_SHOTS: ShotSpec[] = [
  {
    id: 'bg_shot_1',
    index: 1,
    title: '0.0 sn Kanca: Porsuk Aslana Kafa Tutuyor & Mert’in Tepkisi',
    kind: 'badger_lion_hook',
    start: 0.0,
    end: 7.61,
    spoken:
      'Yok artık! Küçücük bal porsuğu, koskoca aslana kafa tutuyor! — (Mert): "Ne? Kedi kadar hayvan aslana mı atar yapıyor?"',
    cueWord: 'kafa tutuyor',
    location: 'Savan · Aslan vs Porsuk',
  },
  {
    id: 'bg_shot_2',
    index: 2,
    title: 'Doğanın Hile Kodu (RPG Stat Kartı)',
    kind: 'badger_cheat_code',
    start: 7.61,
    end: 14.14,
    spoken:
      'İnanılmaz! Ama gerçekten geri adım atmıyor! Çünkü bal porsuğu doğanın hile kodunu açmış gibi.',
    cueWord: 'doğanın hile kodunu',
    location: 'Hile Kodu · Stat Kartı',
  },
  {
    id: 'bg_shot_3',
    index: 3,
    title: '1. Sır: 6 mm Gevşek Deri & 180° Ters Dönüş',
    kind: 'badger_loose_skin',
    start: 14.14,
    end: 27.19,
    spoken:
      'İlk sırrı derisi. Tam altı milimetre kalınlığında ve lastik gibi gevşek. Bir aslan ya da sırtlan onu ensesinden yakalasa bile, porsuk kendi derisinin içinde ters dönüp rakibinin burnunu ısırabiliyor.',
    cueWord: 'kendi derisinin içinde ters dönüp',
    location: 'Makro Deri · 180° Isırık',
  },
  {
    id: 'bg_shot_4',
    index: 4,
    title: '2. Sır: Mutasyonlu Sinir Hücreleri & Kobra Zehri',
    kind: 'badger_venom_mutation',
    start: 27.19,
    end: 35.24,
    spoken:
      'İkinci sırrıysa daha çılgın. Sinir hücreleri özel bir mutasyona sahip olduğu için kobra zehri ona neredeyse hiç etki etmiyor.',
    cueWord: 'özel bir mutasyona',
    location: 'Sinir Reseptörü · Zehir Blok',
  },
  {
    id: 'bg_shot_5',
    index: 5,
    title: 'Kobra Isırığı -> 2 Saat Şekerleme -> Yemeğe Devam!',
    kind: 'badger_cobra_nap',
    start: 35.24,
    end: 43.04,
    spoken:
      'Zehirli bir kobra onu ısırsa bile en fazla iki saat bayılıp kestiriyor... uyanınca da yılanı kaldığı yerden yemeye devam ediyor!',
    cueWord: 'iki saat bayılıp kestiriyor',
    location: 'Savan · 2 Saat Şekerleme',
  },
  {
    id: 'bg_shot_6',
    index: 6,
    title: 'Kapanış: Yenilmez Porsuk & Mert Belgeseli Kapatıyor',
    kind: 'badger_tv_finale',
    start: 43.04,
    end: 50.54,
    spoken:
      'Kısacası doğada her şeyin bir düşmanı vardır; bal porsuğu hariç. Mert şimdiden belgeseli kapattı bile.',
    cueWord: 'belgeseli kapattı bile',
    location: 'Salon · Kapanış',
  },
];

/**
 * Episode 8 (Tek Seferlik Deney): 9:16 Dinamik Açılı Günlük Gizem Shorts — Hipnik Sıçrama
 * İki Sesli (Orhan + Taha Mert) doğal ritimli ses kaydına (50.60s + 0.48s kapanış = 51.08s) milisaniye kilitli zamanlama!
 */
export const HYPNIC_SHOTS: ShotSpec[] = [
  {
    id: 'hy_shot_1',
    index: 1,
    title: '0.0 sn Kanca: Mert Boşluğa Düşüyor & oriwoodkid Spawn!',
    kind: 'hypnic_bed_drop_hook',
    start: 0.0,
    end: 7.02,
    spoken:
      '(Mert): "Ah! Yine boşluğa düştüm! Düz yataktayım, niye düşüyorum?!" — (Orhan): "Rahat ol Mert... beynin az önce ölmediğini test etti!"',
    cueWord: 'ölmediğini test etti',
    location: 'Rüya Düşüşü -> Yatak Odası',
  },
  {
    id: 'hy_shot_2',
    index: 2,
    title: 'Sessizlik Kırılması: Mert Şokta & Hipnik Sıçrama',
    kind: 'hypnic_mert_reaction',
    start: 7.02,
    end: 13.34,
    spoken:
      '(Mert): "Ne?! Ölmediğimi mi test etti?!" — (Orhan): "Buna Hipnik Sıçrama deniyor. Bak kafanın içinde az önce ne oldu!"',
    cueWord: 'Hipnik Sıçrama',
    location: 'Yakın Plan · Hologram HUD',
  },
  {
    id: 'hy_shot_3',
    index: 3,
    title: 'Beyin Kontrol Odası: Nabız Düşüşü & Kırmızı Alarm!',
    kind: 'hypnic_brain_control_room',
    start: 13.34,
    end: 22.67,
    spoken:
      'Sen uykuya dalarken nabzın yavaşlıyor, kasların tamamen gevşiyor. Beyin bunu yanlışlıkla "Eyvah, düşüyoruz!" alarmı sanıp acil şok butonuna basıyor!',
    cueWord: 'acil şok butonuna',
    location: 'Beyin Kontrol Merkezi',
  },
  {
    id: 'hy_shot_4',
    index: 4,
    title: 'X-Ray Sinir Şoku & Yatakta Zıplama!',
    kind: 'hypnic_shock_jolt',
    start: 22.67,
    end: 30.94,
    spoken:
      'Sinirlerinden kaslarına anlık bir elektrik sinyali yolluyor, sen de yatakta zıplayıp uyanıyorsun. Beyin de "Tamam, hâlâ hayattayız!" deyip rahatlıyor.',
    cueWord: 'elektrik sinyali',
    location: 'X-Ray Sinir · Yatak Odası',
  },
  {
    id: 'hy_shot_5',
    index: 5,
    title: 'Atalarımızdan Kalan Ağaç Refleksi!',
    kind: 'hypnic_ancestor_tree',
    start: 30.94,
    end: 38.89,
    spoken:
      'Bilim insanlarına göre bu, atalarımız ağaç dallarında uyurken düşmesinler diye milyonlarca yıl önce gelişmiş eski bir hayatta kalma refleksi!',
    cueWord: 'ağaç dallarında',
    location: 'Tarih Öncesi Orman',
  },
  {
    id: 'hy_shot_6',
    index: 6,
    title: '3 Tetikleyici: Kafein, Stres, Uykusuzluk!',
    kind: 'hypnic_triggers_rapid',
    start: 38.89,
    end: 44.45,
    spoken:
      'Özellikle aşırı kafein, yoğun stres ve uykusuzlukta beynin bu alarmı çok daha sık çalıyor!',
    cueWord: 'aşırı kafein',
    location: 'Hızlı 3 Kart Montaj',
  },
  {
    id: 'hy_shot_7',
    index: 7,
    title: 'Kapanış + Yorum Kancası (Loop)',
    kind: 'hypnic_finale_loop',
    start: 44.45,
    end: 51.08,
    spoken:
      'Yani korkma, beynin sadece seni kolluyor! Peki sen en son rüyanda neyden düşüp zıpladın? Yorumlara yaz!',
    cueWord: 'Yorumlara yaz',
    location: 'Yatak Odası · Kapanış',
  },
];

/**
 * Episode 9: 9:16 Sıkı & Akıcı Günlük Gizem Shorts — Kendi Ses Kaydımız Neden Garip Geliyor?
 * İki Sesli (Orhan + Taha Mert) doğal ritimli ses kaydına (41.67s + 0.48s kapanış = 42.15s) milisaniye kilitli zamanlama!
 */
export const VOICE_SHOTS: ShotSpec[] = [
  {
    id: 'vo_shot_1',
    index: 1,
    title: '0.0 sn Hızlı Kanca: Ses Kaydı Şoku & oriwoodkid Spawn!',
    kind: 'voice_whatsapp_cringe_hook',
    start: 0.0,
    end: 7.45,
    spoken:
      '(Mert): "Iyy... ya bu benim sesim olamaz!" — (Orhan): "Sana kötü bir haberim var Mert... dışarıdaki herkes seni gerçekten öyle duyuyor!"',
    cueWord: 'gerçekten öyle duyuyor',
    location: 'Salon · Hızlı Kanca',
  },
  {
    id: 'vo_shot_2',
    index: 2,
    title: 'Sessizlik Şoku: "Yok Artık!" & Kafatasının Oyunu',
    kind: 'voice_mert_denial',
    start: 7.45,
    end: 13.45,
    spoken:
      '(Mert): "Yok artık!" — (Orhan): "Dur abartma, sesin çirkin değil. Sadece kafatasın sana küçük bir oyun oynuyor!"',
    cueWord: 'kafatasın sana küçük bir oyun',
    location: 'Yakın Plan · İkili Tepki',
  },
  {
    id: 'vo_shot_3',
    index: 3,
    title: 'X-Ray İki Yol: Hava Yolu vs. Kemik İletimi (Radyo Bası!)',
    kind: 'voice_two_paths_xray',
    start: 13.45,
    end: 26.32,
    spoken:
      'Sen konuşurken sesin kulaklarına iki yoldan gidiyor. Biri normal havadan, diğeri ise doğrudan kafatası kemiklerinin titreşimiyle! Kemikler sesi çok daha tok ve baslı ilettiği için, kendini hep radyo spikeri gibi dolgun duyuyorsun.',
    cueWord: 'radyo spikeri gibi dolgun',
    location: 'X-Ray Kafatası · Kemik İletimi',
  },
  {
    id: 'vo_shot_4',
    index: 4,
    title: 'Bölünmüş Ekran: Kafanın İçi vs. Telefon Mikrofonu',
    kind: 'voice_phone_mic_truth',
    start: 26.32,
    end: 32.32,
    spoken:
      'Ama telefon mikrofonu kemiklerinden geçen o bedava bası kaydedemiyor; sadece havadaki çıplak sesi alıyor.',
    cueWord: 'bedava bası kaydedemiyor',
    location: 'Kıyaslama · Mikrofon Gerçeği',
  },
  {
    id: 'vo_shot_5',
    index: 5,
    title: 'Samimi Kapanış & Yorum Kancası',
    kind: 'voice_finale_cta',
    start: 32.32,
    end: 42.15,
    spoken:
      'Yani kimse sesine garip bakmıyor, rahat rahat sesli mesaj atabilirsin! Peki sen kendi attığın ses kaydını utanmadan baştan sona dinleyebiliyor musun? Yorumlara yaz!',
    cueWord: 'Yorumlara yaz',
    location: 'Salon · Kapanış',
  },
];

/**
 * Episode 10 (Yeni Yapı — Tuhaf Olay -> Gizli Sebep · Tek Anlatıcı · Atmosferik Tarih & Bilim):
 * Süleymaniye'ye Neden Devekuşu Yumurtası Astılar?
 * Orhan'ın doğal ritimli 41.69s ses kaydına (+0.48s kapanış = 42.17s) milisaniye kilitli zamanlama!
 */
export const SINAN_SHOTS: ShotSpec[] = [
  {
    id: 'sn_shot_1',
    index: 1,
    title: '0.0 sn Tuhaf Olay Kancası: 1557 Süleymaniye & Devekuşu Yumurtası!',
    kind: 'sinan_egg_hook',
    start: 0.0,
    end: 7.15,
    spoken:
      "1557 yılında, Süleymaniye Camii'nin dev avizelerine yüzlerce gerçek devekuşu yumurtası asıldı.",
    cueWord: 'gerçek devekuşu yumurtası',
    location: 'İstanbul · 1557 · Süleymaniye',
  },
  {
    id: 'sn_shot_2',
    index: 2,
    title: 'Ters Köşe: Süs Değil ✕ · Akustik Değil ✕ · Gizli Plan!',
    kind: 'sinan_weird_question',
    start: 7.15,
    end: 13.12,
    spoken:
      'İlk bakışta süs sanabilirsin. Ama Mimar Sinan bunları ne dekor diye astı, ne de ses için...',
    cueWord: 'ne dekor ne ses',
    location: 'Avize Yakın Plan · Ters Köşe',
  },
  {
    id: 'sn_shot_3',
    index: 3,
    title: '53 Metrelik Kubbe & İmkânsız Temizlik Sorunu!',
    kind: 'sinan_spider_problem',
    start: 13.12,
    end: 20.92,
    spoken:
      'O devirde elli üç metrelik dev kubbeye çıkıp her hafta temizlik yapmak imkânsızdı. Kısa sürede her yeri örümcek ağları saracaktı.',
    cueWord: 'elli üç metrelik kubbe',
    location: 'Süleymaniye Kubbesi · 53 Metre',
  },
  {
    id: 'sn_shot_4',
    index: 4,
    title: 'Gizli Sebep: Gözenekli Kabuk & Görünmez Koku Kalkanı!',
    kind: 'sinan_scent_shield',
    start: 20.92,
    end: 33.85,
    spoken:
      "İşte Sinan'ın dahice çözümü buradaydı: Devekuşu yumurtası kurudukça, insan burnunun hiç alamadığı ama örümcek ve akreplerin nefret ettiği bir koku yayar! Bu sayede dev kubbe yüzyıllarca ağ tutmadı.",
    cueWord: 'örümceklerin nefret ettiği koku',
    location: 'Makro Kesit · Doğal Kalkan',
  },
  {
    id: 'sn_shot_5',
    index: 5,
    title: 'Altın Kapanış & Yorum Kancası',
    kind: 'sinan_finale_cta',
    start: 33.85,
    end: 42.17,
    spoken:
      "Tek bir ilaç kullanmadan, sadece doğayı okuyarak... Peki sence Mimar Sinan'ın başka hangi gizli sırrı var? Yorumlara yaz!",
    cueWord: 'Yorumlara yaz',
    location: 'Süleymaniye · Altın Kapanış',
  },
];

/**
 * Episode 11 (Sinematik Mekân Yolculuğu — Yağmurlu Sokak -> Kıraathane -> Bardağın İçi -> Sokak):
 * Çay Bardağı Neden İnce Bellidir?
 * Orhan'ın doğal ritimli 39.42s ses kaydına (+0.48s kapanış = 39.90s) milisaniye kilitli zamanlama!
 */
export const TEA_SHOTS: ShotSpec[] = [
  {
    id: 'tea_shot_1',
    index: 1,
    title: 'Dıştan İçe Giriş: Yağmurlu Sokak -> Kıraathane Kapısı & Askılı Tepsi!',
    kind: 'tea_pour_hook',
    start: 0.0,
    end: 6.55,
    spoken:
      'Her gün elimize aldığımız bu küçücük ince belli çay bardağının şekli sence sadece güzel dursun diye mi böyle?',
    cueWord: 'ince belli çay bardağı',
    location: 'İstanbul · Yağmurlu Sokak -> Kıraathane',
  },
  {
    id: 'tea_shot_2',
    index: 2,
    title: 'Masada Gerçek Kıyas: Lale Silüeti -> Soğuyan Düz Kupa vs. İnce Belli!',
    kind: 'tea_myth_twist',
    start: 6.55,
    end: 12.6,
    spoken:
      'Çoğu kişi bunu sadece lale gibi görünsün diye sanır. Ama işin arkasında resmen bir ısı mühendisliği var!',
    cueWord: 'ısı mühendisliği',
    location: 'Kıraathane Masası · Gerçek Kanıt',
  },
  {
    id: 'tea_shot_3',
    index: 3,
    title: 'Makro Kamera Dalışı: Geniş Ağız Ilıtır (~68°C) -> Dar Bel Sıcak Tutar (~88°C)!',
    kind: 'tea_thermal_physics',
    start: 12.6,
    end: 22.14,
    spoken:
      'Bardağın üstü geniş olduğu için üstteki yudumlar hızla ılınır ve dilini yakmaz. Dar bel ise ısı dolaşımını yavaşlatıp alt kısmı son yuduma kadar sımsıcak tutar!',
    cueWord: 'dar bel ısı dolaşımını yavaşlatır',
    location: 'Bardağın İçi · Bokeh Makro Dalış',
  },
  {
    id: 'tea_shot_4',
    index: 4,
    title: 'Yağmurlu Pencere Ters Işığı: Tavşan Kanı & Parmak Kilidi Ergonomisi!',
    kind: 'tea_ergo_clarity',
    start: 22.14,
    end: 30.48,
    spoken:
      'Üstelik şeffaf camı sayesinde demin rengini, yani tavşan kanını gözünle görürsün. İnce beli de parmaklarının arasına tam oturur, elin yanmaz!',
    cueWord: 'tavşan kanı ve elin yanmaz',
    location: 'Kıraathane Penceresi · Ters Işık & Tutuş',
  },
  {
    id: 'tea_shot_5',
    index: 5,
    title: 'Dairesel Film Kapanışı: Masadan Pencere Dışına Yağmurlu Sokağa Geri Çekilme!',
    kind: 'tea_finale_cta',
    start: 30.48,
    end: 39.9,
    spoken:
      'Yani her gün masanda duran o küçük bardak, aslında cep boy bir fizik laboratuvarı! Peki sen çayını ince bellide mi seversin, büyük kupada mı? Yorumlara yaz!',
    cueWord: 'Yorumlara yaz',
    location: 'Kıraathane -> Yağmurlu İstanbul Akşamı',
  },
];

/**
 * Episode 12 (Temiz Editorial Stil · Kısa & Sıkı ~33.7 sn · Orhan + Mert İkili Diyalog):
 * Aynı Şarkı Kafanda Neden Takılı Kalır? (Kulak Kurdu / Zeigarnik Döngüsü)
 * Birleştirilmiş & dengelenmiş 31.34s ses kaydı + 2.35s temiz kapanış soru kartı = 33.69s!
 */
export const EARWORM_SHOTS: ShotSpec[] = [
  {
    id: 'ew_shot_1',
    index: 1,
    title: '0.0 sn Kanca: Mert Şarkı Mırıldanıp Sızlanıyor',
    kind: 'earworm_hum_hook',
    start: 0.0,
    end: 6.8,
    spoken:
      '(Mert): "Hım hım hımm, dı dı dı dıı... Ya yeter! Şu şarkı sabahtan beri ağzımdan bir düşmedi!"',
    cueWord: 'ağzımdan bir düşmedi',
    location: 'Oda · 0.0 sn Kanca',
  },
  {
    id: 'ew_shot_2',
    index: 2,
    title: 'Kulak Kurdu Tanısı & Merak Kancası',
    kind: 'earworm_reveal',
    start: 6.8,
    end: 12.5,
    spoken:
      '(Orhan): "Geçmiş olsun Mert, beynine kulak kurdu girmiş. Ama sebebi çok garip!"',
    cueWord: 'kulak kurdu girmiş',
    location: 'Tanı · Kulak Kurdu',
  },
  {
    id: 'ew_shot_3',
    index: 3,
    title: 'Bilimsel Sebep: Yarım Kalan Nakarat & Bozuk Plak Döngüsü',
    kind: 'earworm_vinyl_loop',
    start: 12.5,
    end: 20.78,
    spoken:
      'Bir şarkının sadece nakaratını duyduğunda, beynin onu yarım kalmış bir görev sayar. Tamamlamak için de bozuk plak gibi sürekli başa sarar.',
    cueWord: 'bozuk plak gibi',
    location: 'Beyin Döngüsü · Plak',
  },
  {
    id: 'ew_shot_4',
    index: 4,
    title: '2 Kolay Çözüm: Şarkıyı Bitir veya Sakız Çiğne!',
    kind: 'earworm_two_fixes',
    start: 20.78,
    end: 29.32,
    spoken:
      'Susturmanın iki kolay yolu var: Ya şarkıyı baştan sona dinleyip döngüyü kapatacaksın... ya da birkaç dakika sakız çiğneyeceksin!',
    cueWord: 'sakız çiğneyeceksin',
    location: '2 Kolay Çözüm',
  },
  {
    id: 'ew_shot_5',
    index: 5,
    title: 'Final: Sakız Testi, "Harbiden Sustu!" & Yorum Kartı',
    kind: 'earworm_gum_finale',
    start: 29.32,
    end: 33.69,
    spoken:
      '(Mert): "Harbiden sustu!" — (Kapanış Kartı): "Şu an aklında hangi şarkı dönüyor? Yorumlara yaz!"',
    cueWord: 'Harbiden sustu!',
    location: 'Kapanış · Yorum Kancası',
  },
];

/**
 * Episode 13 (Editorial Bilim + Mizah · 37.30 sn · Orhan + Mert):
 * "Yıldırım Çarparsa Vücuduna Ne Olur? (%90'ı Neden Hayatta Kalıyor!)"
 * 36.22s doğal 1.0x hız seslendirme + 1.08s kesintisiz kapanış = 37.30s!
 */
export const LIGHTNING_SHOTS: ShotSpec[] = [
  {
    id: 'ln_shot_1',
    index: 1,
    title: '0.0 sn Şok Kancası: Yıldırım Çakışı & %90 Hayatta Kalıyor!',
    kind: 'lightning_90_hook',
    start: 0.0,
    end: 4.1,
    spoken:
      'Yıldırım çarpan insanların yaklaşık yüzde doksanı aslında hayatta kalıyor!',
    cueWord: 'yüzde doksanı',
    location: 'Fırtına Parkı · 0.0 sn Kanca',
  },
  {
    id: 'ln_shot_2',
    index: 2,
    title: 'Mert Şokta: Güneş 5.500°C vs Yıldırım!',
    kind: 'lightning_sun_react',
    start: 4.1,
    end: 7.5,
    spoken: 'Ne?! Yıldırım güneşin yüzeyinden bile sıcak değil mi?',
    cueWord: 'güneşin yüzeyinden',
    location: 'Sıcaklık Düellosu · Yakın Plan',
  },
  {
    id: 'ln_shot_3',
    index: 3,
    title: 'X-Ray Fizik: 30.000°C, 0.001 sn & Flashover Yüzey Akışı',
    kind: 'lightning_flashover_xray',
    start: 7.5,
    end: 19.75,
    spoken:
      'Evet, havayı yaklaşık otuz bin dereceye kadar ısıtabiliyor. Ama vücudundan saniyenin binde biri kadar kısa sürede geçiyor! Üstelik akımın büyük kısmı organlara girmeden, nemli derinin yüzeyinden toprağa kayıyor.',
    cueWord: 'yüzeyinden toprağa kayıyor',
    location: 'X-Ray Laboratuvar · Flashover',
  },
  {
    id: 'ln_shot_4',
    index: 4,
    title: 'Makro Lens: Canlı Büyüyen Lichtenberg Şimşek Ağacı İzi',
    kind: 'lightning_lichtenberg',
    start: 19.75,
    end: 27.1,
    spoken:
      'Bu şok bazen kılcal damarları çatlatıp deride ağaç dalı gibi geçici şimşek desenleri bırakıyor. Bunlara Lichtenberg izi deniyor.',
    cueWord: 'Lichtenberg izi',
    location: 'Makro Lens · Lichtenberg',
  },
  {
    id: 'ln_shot_5',
    index: 5,
    title: 'Komik Ağaç Refleksi & Fırtına Yorum Kancası (Kesintisiz Final)',
    kind: 'lightning_tree_finale',
    start: 27.1,
    end: 37.3,
    spoken:
      '(Mert): "Havalıymış... Ama yine de fırtınada tek ağacın altına asla girmem! Peki, sen fırtınada ilk nereye saklanırdın? Yoruma yaz!"',
    cueWord: 'tek ağacın altına',
    location: 'Yağmurlu Park · Kapanış',
  },
];

/**
 * Episode 14 (Sessiz + Metinli Hikâye · 61.0 sn):
 * "Zenginin Tutamadığı Söz..." — Karlı gece, unutulan mont ve not.
 */
export const SOZ_SHOTS: ShotSpec[] = [
  {
    id: 'soz_shot_1',
    index: 1,
    title: 'Karlı Gece & Süzülen Not',
    kind: 'soz_intro_note',
    start: 0.0,
    end: 4.0,
    spoken:
      'İnanın bu videoyu izledikten sonra bir daha hayata eskisi gibi bakamayacaksınız.',
    cueWord: 'eskisi gibi',
    location: 'Karlı Gece Sokağı',
  },
  {
    id: 'soz_shot_2',
    index: 2,
    title: 'Milyarder ve Yaşlı Adamın Karşılaşması',
    kind: 'soz_walk_meet',
    start: 4.0,
    end: 9.2,
    spoken:
      'Bir milyarder sokağa çıkmış, soğuk bir gecede yürürken yaşlı bir adamla karşılaşıyor.',
    cueWord: 'yaşlı bir adamla',
    location: 'Karlı Sokak',
  },
  {
    id: 'soz_shot_3',
    index: 3,
    title: 'Soğuk Hava Sohbeti & Yakın Planlar',
    kind: 'soz_ask_cold',
    start: 9.2,
    end: 18.2,
    spoken:
      'Adama diyor ki: Üstünüzde mont yok, palto yok, bu soğuk havada üşümüyor musunuz? Adam da diyor ki: Ben bu duruma alıştım, böyle bir isteğim yok.',
    cueWord: 'alıştım',
    location: 'Sokak · Yakın Plan',
  },
  {
    id: 'soz_shot_4',
    index: 4,
    title: 'Mont Sözü & Hayal Balonu',
    kind: 'soz_promise_coat',
    start: 18.2,
    end: 24.4,
    spoken:
      'Dur ama, evde çok güzel bir montum var, onu sana getireyim, giyince daha sıcak hissedersin.',
    cueWord: 'montum var',
    location: 'Karlı Sokak · Söz',
  },
  {
    id: 'soz_shot_5',
    index: 5,
    title: 'Saray İçi Telaşe & Askıda Unutulan Mont',
    kind: 'soz_palace_forget',
    start: 24.4,
    end: 28.8,
    spoken:
      'Adam evine gidiyor fakat evin telaşesine dalıyor ve unutuyor o zavallı adama mont götürmeyi.',
    cueWord: 'unutuyor',
    location: 'Saray Salonu',
  },
  {
    id: 'soz_shot_6',
    index: 6,
    title: 'Sabah Uyanışı: Eyvah! & Montla Dışarı Koşuş',
    kind: 'soz_morning_rush',
    start: 28.8,
    end: 34.4,
    spoken:
      'Sabah bir uyanıyor: Eyvah, ben bu adama mont götürecektim! Hemen montu alıyor, acele acele dışarıya çıkıyor.',
    cueWord: 'Eyvah',
    location: 'Sabah · Acele',
  },
  {
    id: 'soz_shot_7',
    index: 7,
    title: 'Yerde Hareketsiz Adam & Üstündeki Not',
    kind: 'soz_tragic_discovery',
    start: 34.4,
    end: 38.8,
    spoken:
      'Bir bakıyor adam yerde hareketsiz bir şekilde yatıyor. Üstünde de bir not...',
    cueWord: 'bir not',
    location: 'Sabah Sokağı',
  },
  {
    id: 'soz_shot_8',
    index: 8,
    title: 'Nottaki Sözler: Hayalimde Kurduğum Mont',
    kind: 'soz_note_flashback',
    start: 38.8,
    end: 50.8,
    spoken:
      'Sıcak giysilerim olmadığında soğuklarla savaşacak gücüm vardı. Ama siz bana söz verdiğinizde o söze bağlandım ve o montu hep hayalimde kurdum. Dolayısıyla artık sanırım dayanacak gücüm kalmadı.',
    cueWord: 'hayalimde kurdum',
    location: 'Gece Hatırası',
  },
  {
    id: 'soz_shot_9',
    index: 9,
    title: 'Ders: Tutmayacağınız Sözü Vermeyin',
    kind: 'soz_moral_lesson',
    start: 50.8,
    end: 56.6,
    spoken:
      'Sözünüzü eğer tutmayacaksanız, o sözü insanlara vermeyin. Sizin için bir önem arz etmiyor olabilir,',
    cueWord: 'tutmayacaksanız',
    location: 'Sabah · Kapanış',
  },
  {
    id: 'soz_shot_10',
    index: 10,
    title: 'Final: Kar Üstünde Kalan Not',
    kind: 'soz_ending_note',
    start: 56.6,
    end: 61.0,
    spoken:
      'ama söz verdiğiniz insan için hayati önem arz eden bir söz olabilir o.',
    cueWord: 'hayati önem',
    location: 'Karlı Gece · Final',
  },
];

export const EPISODES: Record<EpisodeId, EpisodeDefinition> = {
  beetle: {
    id: 'beetle',
    shortLabel: 'Bölüm 1 · Böcek',
    title: 'Bombardıman Böceği: 100°C Kimyasal Savunma',
    slug: 'bombardiman-bocegi-100c-savunma-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: BEETLE_AUDIO_URL,
    audioLabel: 'Bölüm 1 Seslendirme Kaydı (MP3)',
    defaultDuration: 33.24,
    shots: BEETLE_SHOTS,
    shortsMetadata: `Başlık Önerisi:
100°C Kaynar Sıvı Püskürten Böcek Kendini Neden Yakmıyor? #shorts

Video Açıklaması:
Küçücük bombardıman böceği, kendisine saldıran bir kurbağaya tam 100 derece kaynar sıvı püskürtüyor! Sırrı ise karnındaki iki ayrı odada tuttuğu kimyasalları sadece tehlike anında birleştirmesi.

Bana göre bu, doğanın kendi döngüsündeki ekosistem savunma stratejilerinin harika bir örneği. Küçük olmak, doğada savunmasız olmak değil!

#oriwoodkid #bombardımanböceği #doğa #bilim #shorts #ilginçbilgiler #animasyon`,
  },
  woodpecker: {
    id: 'woodpecker',
    shortLabel: 'Bölüm 2 · Ağaçkakan',
    title: 'Ağaçkakanın Beyni Neden Sarsılmıyor?',
    slug: 'agackakan-efsane-vs-gercek-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: WOODPECKER_AUDIO_URL,
    audioLabel: 'Bölüm 2 Seslendirme Kaydı (MP3)',
    defaultDuration: 28.43,
    shots: DEFAULT_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Ağaçkakanın Beyni Neden Sarsılmıyor? (Sünger Efsanesi Çürüdü!) #shorts

Video Açıklaması:
Yıllardır ağaçkakanların kafasında şok emici sünger olduğu söylenir ama gerçek bambaşkaymış! Saniyede 20 kez ağaca vuran bu kuşun sırrı sünger değil, ölçek fiziği.

Bence bu milimetrik fizik uyumu tam bir yaratılış harikası. Sence doğadaki en şaşırtıcı tasarım hangi hayvanda? Yorumlara yaz!

#oriwoodkid #ağaçkakan #bilim #doğa #shorts #ilginçbilgiler #animasyon`,
  },
  jellyfish: {
    id: 'jellyfish',
    shortLabel: 'Bölüm 3 · Denizanası',
    title: 'Ölümsüz Denizanası: Yaşlanınca Bebek Olan Hayvan',
    slug: 'olumsuz-denizanasi-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: JELLYFISH_AUDIO_URL,
    audioLabel: 'Orhan — Kendi Ses Kaydım (MP3)',
    defaultDuration: 33.24,
    shots: JELLYFISH_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Yaşlanınca Tekrar Bebek Olan Gerçek Hayvan! (Akdeniz'de Yaşıyor) #shorts

Video Açıklaması:
Yaşlanınca ölmek yerine biyolojik saatini sıfırlayıp tekrar bebek hâline dönen gerçek bir canlı var: Ölümsüz Denizanası (Turritopsis dohrnii)!

Serçe parmağının tırnağından bile küçük olan bu canlı, tıpkı bir kelebeğin tekrar tırtıla dönmesi gibi hücrelerini dönüştürüp hayata en baştan başlıyor. Üstelik Akdeniz'de bile yaşıyor!

Bence doğanın bu biyolojik sıfırlama kodu tam bir mucize. Peki sen hayatı en baştan sıfırlama şansın olsa kullanır mıydın? Yorumlarda buluşalım!

#oriwoodkid #ölümsüzdenizanası #doğa #bilim #shorts #ilginçbilgiler #animasyon #akdeniz`,
  },
  biology: {
    id: 'biology',
    shortLabel: 'Bölüm 4 · 16:9 Biyoloji',
    title: 'Kadın ve Erkek Vücudu Neden Bu Kadar Farklı Çalışır?',
    slug: 'kadin-vs-erkek-biyoloji-5-fark-oriwoodkid',
    aspect: '16:9',
    width: WIDE_VIDEO_WIDTH,
    height: WIDE_VIDEO_HEIGHT,
    audioUrl: BIOLOGY_AUDIO_URL,
    audioLabel: 'Orhan — 2 Dakikalık Uzun Anlatım (MP3)',
    defaultDuration: 116.76,
    shots: BIOLOGY_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Kadın ve Erkek Vücudu Neden Bu Kadar Farklı Çalışır? (5 Bilimsel Gerçek)

Video Açıklaması:
Aynı odada biri tişörtle terlerken diğeri neden battaniyeye sarılır? Stres anında neden biri susup kapanırken diğeri konuşup dertleşmek ister? Cevap karakter değil; milyonlarca yıllık biyoloji, hormonlar ve metabolizma!

Bu 2 dakikalık çizimli bölümde bilim ve psikoloji gözüyle 5 şaşırtıcı biyolojik farkı inceliyoruz:
00:00 Aynı oda, iki farklı biyoloji
00:15 1. İç motor: Testosteron ve östrojen ısı dengesi
00:34 2. Stres anında beyin: Adrenalin vs Oksitosin
00:54 3. Renk algısı ve çift X kromozomu
01:10 4. Ağlama biyolojisi: Prolaktin ve gözyaşı kanalları
01:27 5. Enerji stratejisi: Kısa mesafe hızı vs dayanıklılık
01:45 Doğanın tamamlayıcı tasarımı

Peki bu 5 maddeden sende en çok hangisi birebir tutuyor? Yorumlarda buluşalım! 👇

#oriwoodkid #bilim #psikoloji #hormonlar #biyoloji #metabolizma #animasyon #ilginçbilgiler`,
  },
  mirror: {
    id: 'mirror',
    shortLabel: 'Bölüm 5 · Ayna vs Kamera',
    title: 'Fotoğraflarda Neden Hep Çirkin Çıkıyorsun? (Aşinalık Etkisi)',
    slug: 'fotograflarda-neden-cirkin-cikiyorsun-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: MIRROR_AUDIO_URL,
    audioLabel: 'Orhan — Kendi Ses Kaydım · Ayna vs Kamera (MP3)',
    defaultDuration: 34.2,
    shots: MIRROR_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Fotoğraflarda Neden Hep Çirkin Çıkıyorsun? 😱 (Beyin Hilesi!) #shorts

Video Açıklaması:
Aynada gayet iyi görünürken arka kamera açıldığı an yüzün garip mi duruyor? Sorun sende değil — psikolojide buna "Aşinalık Etkisi" (Mere-Exposure Effect) deniyor!

Ayna seni her gün soldan sağa ters gösterdiği için beynin o ters yüzüne alışıyor; arka kamera ise seni çevirmeden, insanların gerçekte gördüğü gibi çekiyor. İyi haber: seni gören herkes zaten gerçek yüzüne çoktan alışmış durumda!

Sende de aynada iyi çıkıp fotoğrafta şoka girme durumu oluyor mu? Yorumlara yaz! 👇

#oriwoodkid #psikoloji #bilim #aşinalıketkisi #ilginçbilgiler #beyin #shorts #animasyon`,
  },
  oilfire: {
    id: 'oilfire',
    shortLabel: 'Bölüm 6 · Yağ Yangını',
    title: 'Yanan Yağa Neden ASLA Su Dökmemelisin? (1.700× Patlama)',
    slug: 'yanan-yaga-neden-su-dokmemelisin-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: OILFIRE_AUDIO_URL,
    audioLabel: 'Orhan (Hızlı Şok Kanca) + Taha Mert — 2 Sesli Düet (MP3)',
    defaultDuration: 50.76,
    shots: OILFIRE_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Yanan Yağa Neden ASLA Su Dökmemelisin? 🔥 (1.700 Kat Patlama!) #shorts

Video Açıklaması:
Tavada yağ alev aldığında refleksle su dökmek mutfaktaki en tehlikeli hatadır! Peki su ateşi söndürmek yerine neden dev bir alev topuna dönüştürür?

1) Yoğunluk farkı: Su yağdan ağır olduğu için üstte kalmaz, doğrudan kızgın tavanın dibine çöker.
2) 1.700× Buhar Patlaması: 100°C'de kaynayan su, 350°C'lik yağın altında milisaniyede buharlaşıp hacmini 1.700 kat büyütür ve yanan yağı havaya püskürtür!
3) Doğru hamle: Su yok! Ocağı kapat, metal kapakla tavanın üstünü yavaşça örtüp oksijeni kes ve soğuyana kadar açma.

#oriwoodkid #bilim #fizik #güvenlik #mutfak #ilginçbilgiler #shorts #animasyon`,
  },
  badger: {
    id: 'badger',
    shortLabel: 'Bölüm 7 · Bal Porsuğu',
    title: 'Aslana Kafa Tutan Hayvan: Bal Porsuğu (Doğanın Hile Kodu!)',
    slug: 'bal-porsugu-doganin-hile-kodu-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: BADGER_AUDIO_URL,
    audioLabel: 'Orhan + Taha Mert — 2 Sesli Düet (MP3 · 50 sn)',
    defaultDuration: 50.54,
    shots: BADGER_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Aslana Kafa Tutan Küçücük Hayvan: Bal Porsuğu! 😂 (Doğanın Hile Kodu) #shorts

Video Açıklaması:
Orta boy bir köpek kadar olan bal porsuğu nasıl oluyor da aslanlara, sırtlanlara ve zehirli kobralara bile geri adım atmıyor? Cevap doğanın adeta "hile kodu" gibi çalışan iki biyolojik sırrında:

1) 6 mm Lastik Gibi Gevşek Deri: Bir aslan onu ensesinden yakalasa bile, porsuk kendi derisinin içinde 180 derece dönüp rakibinin burnunu ısırabiliyor!
2) Mutasyonlu Sinir Hücreleri: Kobra zehri sinir reseptörlerine tutunamıyor; ısırılsa bile en fazla 2 saat şekerleme yapıp uyanınca yılanı yemeye devam ediyor!

Sence doğadaki en korkusuz hayvan hangisi? Yorumlara yaz! 👇

#oriwoodkid #balporsuğu #doğa #bilim #hayvanlar #ilginçbilgiler #shorts #animasyon`,
  },
  hypnic: {
    id: 'hypnic',
    shortLabel: 'Bölüm 8 · Uykuda Düşme',
    title: 'Uykuya Dalarken Neden Boşluğa Düşüp Zıplıyoruz? (Hipnik Sıçrama)',
    slug: 'uykuda-bosluga-dusme-hipnik-sicrama-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: HYPNIC_AUDIO_URL,
    audioLabel: 'Orhan + Taha Mert — 2 Sesli Düet (MP3 · 51 sn)',
    defaultDuration: 51.08,
    shots: HYPNIC_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Tam Uykuya Dalarken Neden Boşluğa Düşüp Zıplıyoruz?! 😱 (Hipnik Sıçrama) #shorts

Video Açıklaması:
Tam uykuya dalmak üzereyken bir anda merdivenden ya da boşluktan düşüyormuş gibi hissedip yataktan zıpladığın oldu mu? Buna "Hipnik Sıçrama" (Hypnic Jerk) deniyor!

Sen uykuya geçerken nabzın yavaşlayıp kasların gevşeyince, beynin bunu yanlışlıkla tehlikeli bir düşüş sanıyor ve seni test etmek için kaslarına anlık elektrik sinyali yolluyor. Özellikle aşırı kafein, stres ve uykusuzlukta çok daha sık yaşanıyor!

Peki sen en son rüyanda neyden düşüp zıpladın? Yorumlara yaz! 👇

#oriwoodkid #uyku #bilim #beyin #hipniksıçrama #ilginçbilgiler #shorts #animasyon`,
  },
  voice: {
    id: 'voice',
    shortLabel: 'Bölüm 9 · Kendi Sesimiz',
    title: 'Kendi Ses Kaydımızı Dinleyince Neden İğreniyoruz? (Kemik İletimi)',
    slug: 'kendi-ses-kaydimiz-neden-garip-geliyor-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: VOICE_AUDIO_URL,
    audioLabel: 'Orhan + Taha Mert — 2 Sesli Düet (MP3 · 42 sn)',
    defaultDuration: 42.15,
    shots: VOICE_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Kendi Ses Kaydını Dinleyince Neden "Bu Ben Değilim!" Diyorsun?! 😳 (Kemik İletimi) #shorts

Video Açıklaması:
Attığın bir sesli mesajı yanlışlıkla açıp kendi sesini duyduğunda yüzünü buruşturduğun oldu mu? Merak etme, sesin kötü değil — sadece kafatasın sana küçük bir oyun oynuyor!

Konuşurken sesin kulaklarına hem havadan hem de kafatası kemiklerinin titreşimiyle (kemik iletimi) gider. Kemikler sesi çok daha tok ve baslı ilettiği için kendini hep radyo spikeri gibi dolgun duyarsın; telefon mikrofonu ise o bedava bası kaydedemediği için sadece havadaki sesi alır!

Peki sen kendi attığın ses kaydını utanmadan baştan sona dinleyebiliyor musun? Yorumlara yaz! 👇

#oriwoodkid #bilim #ses #kemikiletimi #psikoloji #ilginçbilgiler #shorts #animasyon`,
  },
  sinan: {
    id: 'sinan',
    shortLabel: 'Bölüm 10 · Süleymaniye',
    title: "Süleymaniye'ye Neden Devekuşu Yumurtası Astılar?",
    slug: 'suleymaniye-devekusu-yumurtasi-sirri-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: SINAN_AUDIO_URL,
    audioLabel: 'Orhan — Süleymaniye Anlatımı (MP3 · 42 sn)',
    defaultDuration: 42.17,
    shots: SINAN_SHOTS,
    shortsMetadata: `Başlık Önerisi (6 Kelime · Merak Kancalı):
Süleymaniye'ye Neden Devekuşu Yumurtası Astılar? 🥚🕌

Video Açıklaması (Shorts · Reels · TikTok):
1557 yılında Süleymaniye Camii'nin dev avizelerine yüzlerce gerçek devekuşu yumurtası asıldı! İlk bakışta süs ya da akustik için sanabilirsin ama Mimar Sinan'ın aklındaki plan bambaşkaydı.

53 metrelik dev kubbeyi her hafta temizlemek imkânsızdı. Devekuşu yumurtası ise kurudukça, insan burnunun hiç alamadığı ama örümcek ve akreplerin nefret ettiği doğal bir koku yayar! Böylece dev kubbe tek bir kimyasal kullanmadan yüzyıllarca örümcek ağından korundu.

Peki sence Mimar Sinan'ın başka hangi gizli sırrı var? Yorumlara yaz! 👇

#oriwoodkid #mimarsinan #süleymaniye #tarih #bilim #ilginçbilgiler #animasyon #shorts`,
  },
  tea: {
    id: 'tea',
    shortLabel: 'Bölüm 11 · İnce Belli',
    title: 'Çay Bardağı Neden İnce Bellidir?',
    slug: 'cay-bardagi-neden-ince-bellidir-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: TEA_AUDIO_URL,
    audioLabel: 'Orhan — İnce Belli Anlatımı (MP3 · 40 sn)',
    defaultDuration: 39.9,
    shots: TEA_SHOTS,
    shortsMetadata: `Başlık Önerisi (5 Kelime · Merak Kancalı):
Çay Bardağı Neden İnce Bellidir? ☕🔥

Video Açıklaması (Shorts · Reels · TikTok):
Her gün elimize aldığımız ince belli çay bardağının şekli sence sadece güzel dursun diye mi böyle? Meğer arkasında zekice bir ısı mühendisliği varmış!

1) Geniş üst ağız: Üstteki yudumları hızla ılıtıp dilinin yanmasını önler.
2) Dar bel: Isı dolaşımını (konveksiyonu) yavaşlatarak alt kısmı son yuduma kadar sımsıcak tutar!
3) Şeffaf cam ve tutuş: Çayın "tavşan kanı" rengini görmeni sağlar, parmakların tam bele oturur ve elin yanmaz.

Peki sen çayını ince bellide mi seversin, büyük kupada mı? Yorumlara yaz! 👇

#oriwoodkid #çay #incebelli #bilim #fizik #ilginçbilgiler #animasyon #shorts`,
  },
  earworm: {
    id: 'earworm',
    shortLabel: 'Bölüm 12 · Kulak Kurdu',
    title: 'Aynı Şarkı Kafanda Neden Takılı Kalır? (5 Saniyelik Çözüm!)',
    slug: 'ayni-sarki-kafanda-neden-takili-kalir-kulak-kurdu-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: EARWORM_AUDIO_URL,
    audioLabel: 'Orhan + Taha Mert — Kulak Kurdu Düet (MP3 · 33.7 sn)',
    defaultDuration: 33.69,
    closingHoldSec: 2.35,
    shots: EARWORM_SHOTS,
    shortsMetadata: `Başlık Önerisi (Merak + Çözüm Kancalı):
Aynı Şarkı Kafanda Neden Takılı Kalır? 🎵 (2 Kolay Çözüm!) #shorts

Video Açıklaması (Shorts · Reels · TikTok):
Sabahtan beri aynı şarkının tek bir nakaratı kafanda dönüp duruyor mu? Buna psikolojide "Kulak Kurdu" (Earworm) deniyor!

Bir şarkının sadece küçük bir kısmını duyduğunda beynin onu yarım kalmış bir görev sayar ve tamamlamak için bozuk plak gibi sürekli başa sarar.

Susturmanın 2 bilimsel yolu var:
1) Şarkıyı baştan sona dinleyip döngüyü kapatmak.
2) Birkaç dakika sakız çiğnemek (çene hareketi beynin şarkıyı içten tekrar etmesini keser!).

Şu an senin aklında hangi şarkı dönüyor? Yorumlara yaz! 👇

#oriwoodkid #psikoloji #bilim #kulakkurdu #şarkı #ilginçbilgiler #animasyon #shorts`,
  },
  lightning: {
    id: 'lightning',
    shortLabel: 'Bölüm 13 · Yıldırım',
    title: "Yıldırım Çarparsa Vücuduna Ne Olur? (%90'ı Neden Hayatta Kalıyor!)",
    slug: 'yildirim-carparsa-vucuduna-ne-olur-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: LIGHTNING_AUDIO_URL,
    audioLabel: 'Orhan + Taha Mert — Yıldırım Fiziği (MP3 · 36 sn)',
    defaultDuration: 37.3,
    closingHoldSec: 1.08,
    shots: LIGHTNING_SHOTS,
    shortsMetadata: `Başlık Önerisi (Merak + Bilim Kancalı):
Yıldırım Çarparsa Vücuduna Ne Olur? ⚡ (%90'ı Neden Hayatta Kalıyor!) #shorts

Video Açıklaması (Shorts · Reels · TikTok):
Yıldırım havayı yaklaşık 30.000°C'ye kadar ısıtabiliyor — yani güneşin yüzeyinden bile ~5 kat sıcak! Peki buna rağmen yıldırım çarpan insanların yaklaşık %90'ı nasıl hayatta kalıyor?

Sırrı iki fizik olayında:
1) Temas saniyenin binde biri (~0.001 sn) kadar kısa sürer.
2) "Flashover" etkisiyle akımın büyük kısmı iç organlara girmeden nemli derinin dış yüzeyinden toprağa akar!

Geriye bazen kılcal damarların çatlamasıyla oluşan, ağaç dalına benzeyen geçici "Lichtenberg izleri" kalır. Yine de fırtınada tek ağacın altına asla sığınma! ⚡

Sen fırtınada ilk nereye saklanırdın? Yorumlara yaz! 👇

#oriwoodkid #bilim #fizik #yıldırım #ilginçbilgiler #animasyon #shorts`,
  },
  soz: {
    id: 'soz',
    shortLabel: 'Bölüm 14 · Tutamadığı Söz',
    title: 'Zenginin Tutamadığı Söz... (Sessiz + Metinli)',
    slug: 'zenginin-tutamadigi-soz-oriwoodkid',
    aspect: '9:16',
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    audioUrl: '',
    audioLabel: 'Sessiz Sürüm (Seslendirme Bekliyor)',
    defaultDuration: 61.0,
    shots: SOZ_SHOTS,
    shortsMetadata: `Başlık Önerisi:
Zenginin Tutamadığı Söz... (İzledikten Sonra Hayata Farklı Bakacaksın) #shorts

Video Açıklaması:
Soğuk bir kış gecesinde verilen ama unutulan tek bir söz, bir insanın tüm direncini nasıl kırabilir?

#oriwoodkid #hikaye #animasyon #shorts`,
  },
};

export interface HeadCropSettings {
  cx: number;
  cy: number;
  zoom: number;
}

export const DEFAULT_HEAD_CROP: HeadCropSettings = {
  cx: 0.812,
  cy: 0.481,
  zoom: 1.9,
};

export interface SpeechInterval {
  start: number;
  end: number;
}

export interface AudioAnalysisResult {
  duration: number;
  rmsDb: number;
  peakDb: number;
  speechIntervals: SpeechInterval[];
}

export function analyzeAudioBuffer(buffer: AudioBuffer): AudioAnalysisResult {
  const sr = buffer.sampleRate;
  const ch0 = buffer.getChannelData(0);
  const winSamples = Math.max(1, Math.floor(sr * 0.01));
  const numWins = Math.floor(ch0.length / winSamples);
  const rmsDbArr = new Float32Array(numWins);
  let sumSq = 0;
  let peak = 0;

  for (let w = 0; w < numWins; w++) {
    let acc = 0;
    const base = w * winSamples;
    for (let i = 0; i < winSamples; i++) {
      const s = ch0[base + i];
      const a = Math.abs(s);
      if (a > peak) peak = a;
      acc += s * s;
    }
    sumSq += acc;
    const rms = Math.sqrt(acc / winSamples);
    rmsDbArr[w] = rms > 1e-6 ? 20 * Math.log10(rms) : -120;
  }

  const sorted = Float32Array.from(rmsDbArr).sort();
  const p10 = sorted[Math.floor(numWins * 0.1)] ?? -60;
  const p95 = sorted[Math.floor(numWins * 0.95)] ?? -16;
  const thresh = Math.max(p95 - 32, p10 + 6);

  const active = new Uint8Array(numWins);
  for (let w = 0; w < numWins; w++) {
    active[w] = rmsDbArr[w] >= thresh ? 1 : 0;
  }

  let gapStart = -1;
  for (let w = 0; w < numWins; w++) {
    if (active[w] === 0 && gapStart === -1) {
      gapStart = w;
    } else if (active[w] === 1 && gapStart !== -1) {
      if (w - gapStart < 12 && gapStart > 0) {
        for (let k = gapStart; k < w; k++) active[k] = 1;
      }
      gapStart = -1;
    }
  }

  const intervals: SpeechInterval[] = [];
  let segStart = -1;
  for (let w = 0; w < numWins; w++) {
    if (active[w] === 1 && segStart === -1) {
      segStart = w;
    } else if (active[w] === 0 && segStart !== -1) {
      if (w - segStart >= 6) {
        intervals.push({ start: segStart * 0.01, end: w * 0.01 });
      }
      segStart = -1;
    }
  }
  if (segStart !== -1 && numWins - segStart >= 6) {
    intervals.push({ start: segStart * 0.01, end: numWins * 0.01 });
  }

  const globalRms = Math.sqrt(sumSq / Math.max(1, ch0.length));
  return {
    duration: buffer.duration,
    rmsDb: globalRms > 1e-6 ? 20 * Math.log10(globalRms) : -60,
    peakDb: peak > 1e-6 ? 20 * Math.log10(peak) : -60,
    speechIntervals: intervals,
  };
}

export function rescaleShotsToDuration(
  baseShots: ShotSpec[],
  newDuration: number
): ShotSpec[] {
  const oldDur = baseShots[baseShots.length - 1]?.end || DEFAULT_DURATION;
  if (Math.abs(oldDur - newDuration) < 0.6) {
    return baseShots.map((s, idx) =>
      idx === baseShots.length - 1 ? { ...s, end: Number(newDuration.toFixed(2)) } : { ...s }
    );
  }
  const scale = newDuration / oldDur;
  return baseShots.map((s, idx) => ({
    ...s,
    start: idx === 0 ? 0 : Number((s.start * scale).toFixed(2)),
    end:
      idx === baseShots.length - 1
        ? Number(newDuration.toFixed(2))
        : Number((s.end * scale).toFixed(2)),
  }));
}
