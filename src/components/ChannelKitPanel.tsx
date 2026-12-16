import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, Copy, Download, Eye, RotateCcw } from 'lucide-react';
import {
  AVATAR_SIZE,
  BANNER_HEIGHT,
  BANNER_WIDTH,
  BrandTheme,
  downloadCanvasPng,
  renderChannelAvatar,
  renderChannelBanner,
  renderVideoThumbnail,
  THUMB_HEIGHT,
  THUMB_WIDTH,
  ThumbnailStyle,
} from '../engine/brandingEngine';

interface ChannelKitPanelProps {
  headCanvas: HTMLCanvasElement | null;
  episodeTitle: string;
  episodeMetadata: string;
  isWideEpisode?: boolean;
}

const CHANNEL_DESCRIPTIONS = [
  {
    id: 'student',
    label: 'Geniş Konsept (Önerilen)',
    text: `Selam, ben oriwoodkid!

Bilimden psikolojiye, insan vücudunun şaşırtıcı tepkilerinden doğanın sırlarına kadar günlük hayatta merak ettiğimiz ilginç bilgileri kendi çizimlerim ve sade anlatımımla paylaşıyorum.

Fotoğraflarda neden hep farklı çıkarız? Aynı odada biri terlerken diğeri neden üşür? Doğadaki en tuhaf savunma mekanizmaları nasıl çalışır? Her bölümde aklımızı kurcalayan yeni bir gerçeği birlikte keşfediyoruz.

Sen de kısa, keyifli ve akılda kalıcı bilim videolarını seviyorsan abone ol, yorumlarda buluşalım!`,
  },
  {
    id: 'short',
    label: 'Kısa ve Vurucu (IG / YT)',
    text: `Bilim, psikoloji, insan vücudu ve şaşırtıcı gerçekler ⚡
Hepsi sade anlatım ve 2D animasyonla ✏️

Yeni bölümler için abone ol — sıradaki merak konumuz ne olsun?`,
  },
  {
    id: 'seo',
    label: 'Keşfet ve Arama Odaklı',
    text: `oriwoodkid kanalına hoş geldin!

Bu kanalda bilim, psikoloji, insan beyni, hormonlar, genel kültür, ilginç bilgiler ve doğa bilimi; özgün 2D el çizimi animasyonlarla anlaşılır ve akıcı şekilde anlatılır.

Hem kısa Shorts videoları hem de detaylı bölümlerle her hafta aklını kurcalayan yeni bir bilimsel gerçeği inceliyoruz. Bilim, bilgi ve animasyon seviyorsan aramıza katıl!`,
  },
];

const CHANNEL_KEYWORDS =
  'oriwoodkid, bilim, ilginç bilgiler, psikoloji, genel kültür, insan beyni, hormonlar, biyoloji, doğa bilimi, 2d animasyon, el çizimi animasyon, bilim shorts, eğitici videolar, merak edilenler';

const CHECKLIST_STORAGE_KEY = 'oriwoodkid_publish_checklist_v1';

const PUBLISH_REMINDERS = [
  {
    id: 'related-video',
    title: 'Shorts → "İlgili Video" Bağlantısını Ekle',
    detail:
      'YouTube Studio’da 3 Short’un her birinin içine girip "İlgili Video" alanından 16:9 uzun videonu bağla.',
  },
  {
    id: 'thumb-tags',
    title: '1280×720 Kapak ve Etiketleri Yükle',
    detail:
      'Uzun videoya yukarıdaki kapağı ekle, "Daha Fazla Göster → Etiketler" kısmına konu etiketlerini yapıştır.',
  },
  {
    id: 'pin-comment',
    title: 'İlk Yorumu Yaz ve Başa Sabitle',
    detail:
      'Yayınlar yayınlamaz videodaki soruyu kendin yorum olarak atıp sabitle; sohbeti ve izlenme süresini hızlandırır.',
  },
  {
    id: 'rhythm-next',
    title: '3 Shorts + 1 Uzun Ritimini Koru',
    detail:
      'Bu 2 dakikalık ilk uzun videodan sonra, sonraki uzun bölümleri yavaş yavaş 4–6 dakika bandına taşı.',
  },
] as const;

export const ChannelKitPanel: React.FC<ChannelKitPanelProps> = ({
  headCanvas,
  episodeTitle,
  episodeMetadata,
  isWideEpisode = false,
}) => {
  const avatarCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bannerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const thumbCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [theme, setTheme] = useState<BrandTheme>('akdeniz');
  const [tagline, setTagline] = useState<string>('Bilim, Psikoloji ve İlginç Gerçekler');
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [selectedBioId, setSelectedBioId] = useState<string>('student');
  const [copiedKey, setCopiedKey] = useState<string>('');

  // 1280x720 YouTube Video Thumbnail state
  const [thumbStyle, setThumbStyle] = useState<ThumbnailStyle>('gorunmez_yuk');
  const [thumbHeadline, setThumbHeadline] = useState<string>('GÖRÜNMEZ YÜK');
  const [thumbBadge, setThumbBadge] = useState<string>('KISA FİLM · PSİKOLOJİ');

  // Persistent publishing reminder checklist
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleReminder = (id: string) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const resetReminders = () => {
    setCheckedItems({});
    try {
      localStorage.removeItem(CHECKLIST_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const activeBio =
    CHANNEL_DESCRIPTIONS.find((b) => b.id === selectedBioId) ?? CHANNEL_DESCRIPTIONS[0];

  useEffect(() => {
    const av = avatarCanvasRef.current;
    if (av) {
      const ctx = av.getContext('2d');
      if (ctx) renderChannelAvatar(ctx, headCanvas, theme, showGuides);
    }
    const bn = bannerCanvasRef.current;
    if (bn) {
      const ctx = bn.getContext('2d');
      if (ctx) renderChannelBanner(ctx, headCanvas, theme, tagline, showGuides);
    }
  }, [headCanvas, theme, tagline, showGuides]);

  useEffect(() => {
    const th = thumbCanvasRef.current;
    if (!th) return;
    const ctx = th.getContext('2d');
    if (ctx) renderVideoThumbnail(ctx, headCanvas, thumbHeadline, thumbBadge, thumbStyle);
  }, [headCanvas, thumbHeadline, thumbBadge, thumbStyle]);

  const handleDownloadThumbnail = () => {
    const off = document.createElement('canvas');
    off.width = THUMB_WIDTH;
    off.height = THUMB_HEIGHT;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    renderVideoThumbnail(ctx, headCanvas, thumbHeadline, thumbBadge, thumbStyle);
    downloadCanvasPng(off, `oriwoodkid-kapak-${thumbStyle}-1280x720.png`);
  };

  const handleDownloadAvatar = () => {
    const off = document.createElement('canvas');
    off.width = AVATAR_SIZE;
    off.height = AVATAR_SIZE;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    // Always export clean PNG WITHOUT circle guide overlay!
    renderChannelAvatar(ctx, headCanvas, theme, false);
    downloadCanvasPng(off, `oriwoodkid-profil-${theme}-800x800.png`);
  };

  const handleDownloadBanner = () => {
    const off = document.createElement('canvas');
    off.width = BANNER_WIDTH;
    off.height = BANNER_HEIGHT;
    const ctx = off.getContext('2d');
    if (!ctx) return;
    // Always export clean PNG WITHOUT safe-area guide overlay!
    renderChannelBanner(ctx, headCanvas, theme, tagline, false);
    downloadCanvasPng(off, `oriwoodkid-banner-${theme}-2560x1440.png`);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Theme Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[#14191F]">
            YouTube Kanal Kiti · @oriwoodkid
          </h2>
          <p className="mt-0.5 text-xs text-[#566270]">
            Logosu temizlenmiş karakterinle birebir uyumlu profil fotoğrafı (800×800), banner (2560×1440) ve hazır açıklama metinleri.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3F5F8] rounded-lg">
            {(
              [
                { id: 'akdeniz', label: 'Akdeniz' },
                { id: 'defter', label: 'Saha Defteri' },
                { id: 'tahta', label: 'Kara Tahta' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  theme === opt.id
                    ? 'bg-white text-[#14191F] shadow-xs'
                    : 'text-[#566270] hover:text-[#14191F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              showGuides
                ? 'bg-[#E6F8F9] border-[#B2E8EC] text-[#0E7E87]'
                : 'border-[#DFE4EC] text-[#566270] hover:bg-[#F3F5F8]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Kırpma Rehberi</span>
          </button>
        </div>
      </div>

      {/* 1280×720 YouTube Video Thumbnail Studio */}
      <div className="p-4 rounded-xl bg-[#F7F9FC] border border-[#DFE4EC] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-[#14191F]">
              YouTube Video Kapağı (Thumbnail)
            </span>
            <span className="ml-2 text-[11px] text-[#566270] tabular-nums">1280×720</span>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#DFE4EC] rounded-lg flex-wrap">
            {(
              [
                {
                  id: 'gorunmez_yuk',
                  label: 'Görünmez Yük (S&B)',
                  headline: 'GÖRÜNMEZ YÜK',
                  badge: 'KISA FİLM · PSİKOLOJİ',
                },
                {
                  id: 'sicak_soguk',
                  label: '22°C Sıcak / Soğuk',
                  headline: 'NEDEN FARKLI?',
                  badge: '22°C · 5 FARK',
                },
                {
                  id: 'hormon_bilim',
                  label: 'Hormon ve Bilim',
                  headline: 'NEDEN FARKLI?',
                  badge: '5 BİLİMSEL GERÇEK',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setThumbStyle(opt.id);
                  setThumbHeadline(opt.headline);
                  setThumbBadge(opt.badge);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  thumbStyle === opt.id
                    ? 'bg-[#14191F] text-white'
                    : 'text-[#566270] hover:text-[#14191F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full aspect-video rounded-lg overflow-hidden border border-[#DFE4EC] bg-[#14191F]">
          <canvas
            ref={thumbCanvasRef}
            width={THUMB_WIDTH}
            height={THUMB_HEIGHT}
            className="w-full h-full block"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={thumbHeadline}
            onChange={(e) => setThumbHeadline(e.target.value)}
            maxLength={28}
            placeholder="Ana kapak yazısı..."
            aria-label="Ana kapak yazısı"
            className="flex-1 min-w-[150px] px-3 py-2 text-xs rounded-lg bg-white border border-[#DFE4EC] focus:outline-none focus:border-[#14B8C4]"
          />
          <input
            type="text"
            value={thumbBadge}
            onChange={(e) => setThumbBadge(e.target.value)}
            maxLength={22}
            placeholder="Üst etiket (ör. 22°C · 5 FARK)"
            aria-label="Üst kapak etiketi"
            className="w-40 px-3 py-2 text-xs rounded-lg bg-white border border-[#DFE4EC] focus:outline-none focus:border-[#14B8C4]"
          />
          <button
            type="button"
            onClick={handleDownloadThumbnail}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#14191F] text-white hover:bg-[#27303B] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Kapak İndir (PNG)</span>
          </button>
        </div>
      </div>

      {/* Publishing Strategy Reminder Checklist */}
      <div className="p-4 rounded-xl bg-[#F0F9FA] border border-[#C8EAEF] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 text-[#0E7E87]" />
            <span className="text-xs font-bold text-[#14191F]">
              Yayın Hatırlatıcısı · 3 Shorts + 1 Uzun Video
            </span>
          </div>
          {Object.values(checkedItems).some(Boolean) && (
            <button
              type="button"
              onClick={resetReminders}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#566270] hover:text-[#14191F] transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sıfırla</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PUBLISH_REMINDERS.map((item) => {
            const done = Boolean(checkedItems[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleReminder(item.id)}
                className={`text-left p-2.5 rounded-lg border transition-colors flex items-start gap-2.5 ${
                  done
                    ? 'bg-white/70 border-[#D5E6E9] opacity-75'
                    : 'bg-white border-[#D6E8EC] hover:border-[#14B8C4]'
                }`}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border transition-colors ${
                    done
                      ? 'bg-[#14B8C4] border-[#14B8C4] text-white'
                      : 'border-[#B8C6D4] bg-white'
                  }`}
                >
                  {done && <Check className="w-3 h-3" />}
                </span>
                <span className="min-w-0">
                  <span
                    className={`block text-xs font-semibold ${
                      done ? 'line-through text-[#566270]' : 'text-[#14191F]'
                    }`}
                  >
                    {item.title}
                  </span>
                  <span className="block mt-0.5 text-[11px] text-[#566270] leading-snug">
                    {item.detail}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visual Assets Grid: Profile Picture + YouTube Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
        {/* Profile Picture Card */}
        <div className="sm:col-span-4 p-3.5 rounded-xl bg-[#F7F9FC] border border-[#DFE4EC] flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#14191F]">Profil Fotoğrafı</span>
            <span className="text-[11px] text-[#566270] tabular-nums">800×800</span>
          </div>
          <div className="w-40 h-40 rounded-xl overflow-hidden border border-[#DFE4EC] bg-white">
            <canvas
              ref={avatarCanvasRef}
              width={AVATAR_SIZE}
              height={AVATAR_SIZE}
              className="w-full h-full block"
            />
          </div>
          <button
            type="button"
            onClick={handleDownloadAvatar}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#14191F] text-white hover:bg-[#27303B] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Profil Resmi İndir</span>
          </button>
        </div>

        {/* Banner Card */}
        <div className="sm:col-span-8 p-3.5 rounded-xl bg-[#F7F9FC] border border-[#DFE4EC]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#14191F]">YouTube Kanal Bannerı</span>
            <span className="text-[11px] text-[#566270] tabular-nums">2560×1440</span>
          </div>
          <div className="w-full aspect-[16/9] rounded-lg overflow-hidden border border-[#DFE4EC] bg-[#14191F]">
            <canvas
              ref={bannerCanvasRef}
              width={BANNER_WIDTH}
              height={BANNER_HEIGHT}
              className="w-full h-full block"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              maxLength={44}
              placeholder="Banner alt sloganı..."
              aria-label="Banner alt sloganı"
              className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg bg-white border border-[#DFE4EC] focus:outline-none focus:border-[#14B8C4]"
            />
            <button
              type="button"
              onClick={handleDownloadBanner}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#14B8C4] text-white hover:bg-[#0F9AA5] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Banner İndir (PNG)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Channel Description Templates */}
      <div className="pt-5 border-t border-[#EDF0F4]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-[#14191F]">
            YouTube Kanal Açıklaması (Hakkında Kısmı)
          </h3>
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3F5F8] rounded-lg">
            {CHANNEL_DESCRIPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedBioId(item.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  selectedBioId === item.id
                    ? 'bg-white text-[#14191F] shadow-xs'
                    : 'text-[#566270] hover:text-[#14191F]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative p-4 rounded-xl bg-[#F7F9FC] border border-[#DFE4EC]">
          <p className="text-xs text-[#14191F] leading-relaxed whitespace-pre-line pr-2">
            {activeBio.text}
          </p>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => copyText('bio', activeBio.text)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#DFE4EC] text-[#14191F] hover:bg-[#EEF9FA] hover:border-[#14B8C4] transition-colors"
            >
              {copiedKey === 'bio' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1E7A45]" />
                  <span className="text-[#1E7A45]">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Açıklamayı Kopyala</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Keywords + Current Shorts Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#DFE4EC] flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-[#14191F]">
              Kanal Anahtar Kelimeleri (YouTube Studio)
            </div>
            <p className="mt-1.5 text-[11px] text-[#566270] leading-relaxed">
              {CHANNEL_KEYWORDS}
            </p>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => copyText('keywords', CHANNEL_KEYWORDS)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white border border-[#DFE4EC] text-[#14191F] hover:bg-[#EEF9FA] transition-colors"
            >
              {copiedKey === 'keywords' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1E7A45]" />
                  <span className="text-[#1E7A45]">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Kelimeleri Kopyala</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#DFE4EC] flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-[#14191F]">
              {isWideEpisode ? 'Video Metni (16:9)' : 'Shorts Metni'} · {episodeTitle}
            </div>
            <p className="mt-1.5 text-[11px] text-[#566270] leading-relaxed whitespace-pre-line">
              {episodeMetadata}
            </p>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => copyText('episode', episodeMetadata)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white border border-[#DFE4EC] text-[#14191F] hover:bg-[#EEF9FA] transition-colors"
            >
              {copiedKey === 'episode' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#1E7A45]" />
                  <span className="text-[#1E7A45]">Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isWideEpisode ? 'Video Metnini Kopyala' : 'Shorts Metnini Kopyala'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
