import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import logoNew from '../assets/brand/logo-new.png';
import Pickleball3DViewer from '../components/Pickleball3DViewer';
import './ProjectPickleballKm110.css';

const PHONE_DISPLAY = '0972 524 799';
const PHONE_RAW = '0972524799';

const CAM_OPTIONS = [
  { id: 'hero', label: 'Phối cảnh 3/4' },
  { id: 'front', label: 'Mặt đứng trước' },
  { id: 'side', label: 'Mặt đứng dọc' },
  { id: 'detail', label: 'Soi cột 100×200' },
];

const TIMELINE_STEPS = [
  {
    step: 1,
    title: 'Khảo sát Km110 & chốt bản vẽ chế tạo',
    days: 'Ngày 1 – 2',
    status: 'current',
    statusLabel: 'Đang chuẩn bị',
    desc: 'Khảo sát hiện trạng mặt sân, đo cao độ tường hiện hữu, định vị 14 tim móng và duyệt hồ sơ bản vẽ Shop BV-01 ÷ BV-04.',
  },
  {
    step: 2,
    title: 'CĐT tự thi công phần móng BTCT & đặt bu-lông neo 8.8',
    days: 'Ngày 3 – 6',
    status: 'pending',
    statusLabel: 'CĐT thực hiện',
    desc: 'Gói thầu KHÔNG gồm thi công móng BTCT. Nhà thầu cấp đủ 56 bu-lông neo 8.8 kèm bản dưỡng định vị & bản vẽ tham khảo BV-03 để CĐT hoàn thiện móng.',
  },
  {
    step: 3,
    title: 'Gia công khung vòm & sơn 2 lớp 2K tại xưởng',
    days: 'Ngày 3 – 12',
    status: 'pending',
    statusLabel: 'Song song xưởng',
    desc: 'Cắt CNC bản mã PL320×220×10, uốn cong 3 trục 6 vì kèo 50×100×1.8 + bụng 40×80×1.4, gia công 12 cột 100×200×2.0 & 2 đầu hồi 75×75×1.8, phủ kẽm lạnh và sơn 2 lớp 2K (DFT ≥ 90µm).',
  },
  {
    step: 4,
    title: 'Tập kết toàn bộ vật tư & cẩu dựng khung thép',
    days: 'Ngày 13 – 15',
    status: 'pending',
    statusLabel: 'Mốc Đợt 2',
    desc: 'Tập kết toàn bộ vật tư tại công trình Km110, nghiệm thu vật tư đầu vào; dùng xe cẩu tự hành dựng 12 cột, 6 vì kèo, 11 xà gồ, giằng X và chèn SikaGrout chân cột.',
  },
  {
    step: 5,
    title: 'Lợp tôn xốp uốn vòm, máng Inox & lưới P40',
    days: 'Ngày 16 – 18',
    status: 'pending',
    statusLabel: 'Chờ triển khai',
    desc: 'Lợp tôn lạnh trắng sữa 0.45mm cán xốp PE-OPP 10mm uốn vòm, bơm keo Silicone Apollo A500, lắp máng Inox 304 U400 + 6 ống Ø90, thử nước chống dột và căng lưới P40/B40 4 mặt.',
  },
  {
    step: 6,
    title: 'Lắp 06 đèn LED, tủ điện an toàn & bàn giao',
    days: 'Ngày 18 – 20',
    status: 'pending',
    statusLabel: 'Nghiệm thu',
    desc: 'Lắp 02 đèn 300W giữa đỉnh + 04 đèn 150W bốn góc, tủ IP54 có RCBO 30mA & chống sét SPD 40kA, đóng 2 cọc tiếp địa (R ≤ 4Ω), đo độ rọi ban đêm và bàn giao.',
  },
];

const PAYMENT_MILESTONES = [
  {
    pct: '40%',
    title: 'Đợt 1 · Tạm ứng triển khai',
    desc: 'Ngay sau khi ký hợp đồng kinh tế để Nhà thầu nhập thép Hòa Phát, cấp bu-lông neo 8.8 và gia công khung vòm tại xưởng.',
  },
  {
    pct: '40%',
    title: 'Đợt 2 · Tập kết vật tư công trình',
    desc: 'Sau khi tập kết toàn bộ vật tư tại công trình (Km110, Đắk Lắk) và được Chủ đầu tư xác nhận nghiệm thu vật tư đầu vào để tiến hành lắp dựng.',
  },
  {
    pct: '20%',
    title: 'Đợt 3 · Nghiệm thu hoàn thiện',
    desc: 'Trong vòng 05 ngày sau khi lắp đặt hoàn thiện, thử nước chống dột, đo kiểm độ rọi ban đêm và nghiệm thu bàn giao.',
  },
];

const CAD_DRAWINGS = [
  {
    code: 'BV-01',
    name: 'Tổng thể kiến trúc & kết cấu mái vòm',
    desc: 'Mặt đứng chính khẩu độ 10m (cột 6m, đỉnh 8m, R=7.25m), mặt đứng dọc 5 bước × 4m và mặt bằng mái.',
    img: '/du-an/pickleball-km110/bv01.jpg',
    pdf: '/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf#page=1',
  },
  {
    code: 'BV-02',
    name: 'Chế tạo khung vì kèo vòm, nối đỉnh & bảng BOM thép',
    desc: 'Giàn Warren 2 cánh 50×100×1.8 + bụng 40×80×1.4 (h=550mm), bản bích nối đỉnh 6×M16-8.8, mặt cắt cột 100×200×2.0 và BOM 3,853.7 kg.',
    img: '/du-an/pickleball-km110/bv02.jpg',
    pdf: '/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf#page=2',
  },
  {
    code: 'BV-03',
    name: 'Bản mã chân cột PL320×220×10, móng tham khảo & lưới P40',
    desc: 'Bản mã PL320×220×10 (tâm 250×150, 4×M20-8.8 + 4 gân 8mm), móng BTCT tham khảo (CĐT tự làm), máng Inox 304 và khung lưới P40/B40.',
    img: '/du-an/pickleball-km110/bv03.jpg',
    pdf: '/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf#page=3',
  },
  {
    code: 'BV-04',
    name: 'Bố trí 06 đèn LED, mô phỏng độ rọi & tủ điện',
    desc: 'Mặt bằng 02 đèn 300W giữa + 04 đèn 150W góc (536 Lux, U0=0.85), sơ đồ tủ IP54 RCBO/SPD và tiếp địa.',
    img: '/du-an/pickleball-km110/bv04.jpg',
    pdf: '/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf#page=4',
  },
];

const COMPARE_ROWS = [
  { label: '12 cột chính + 2 cột đầu hồi', pa1: '100×200×2.0 · 75×75×1.8', pa2: 'Ø168.3×4.5 · Ø76.1×2.9' },
  { label: '06 vì kèo vòm (h = 550mm)', pa1: '50×100×1.8 / 40×80×1.4', pa2: 'Ø76.1×2.9 / Ø42.2×2.0' },
  { label: 'Bản mã chân cột (12 bộ)', pa1: 'PL320×220×10 + 4 gân 8mm', pa2: 'PL320×320×14 + 4 gân' },
  { label: 'Tổng khối lượng thép (+5%)', pa1: '3,853.7 kg (260.4 m²)', pa2: '4,772.2 kg (230.5 m²)' },
  { label: 'Kiểm toán gió Vùng I', pa1: 'Kèo U=0.531 · Δ=20.2mm*', pa2: 'U=0.866 · Δ=17.3mm' },
  { label: 'Phần móng BTCT', pa1: 'KHÔNG gồm (CĐT tự làm)', pa2: 'KHÔNG gồm (CĐT tự làm)' },
];

export default function ProjectPickleballKm110() {
  const [pa, setPa] = useState('PA1');
  const [roofMode, setRoofMode] = useState('cut');
  const [wallMode, setWallMode] = useState('cut');
  const [camPreset, setCamPreset] = useState('hero');
  const [camTrigger, setCamTrigger] = useState(0);
  const [showDims, setShowDims] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState('specs');
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Horizontal camera chips scroll mask & arrow state (R6/R10)
  const chipScrollerRef = useRef(null);
  const [chipScroll, setChipScroll] = useState({ left: false, right: false });

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Hồ sơ 3D Mái vòm Sân Pickleball 10×20m (Km110 Đắk Lắk) — VITHA CONS';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Lock page scroll during fullscreen 3D or drawing lightbox + Escape handler
  useEffect(() => {
    const isOverlayOpen = isFullscreen || lightboxIdx !== null;
    if (isOverlayOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const onKey = (e) => {
        if (e.key === 'Escape') {
          setIsFullscreen(false);
          setLightboxIdx(null);
        } else if (lightboxIdx !== null && e.key === 'ArrowRight') {
          setLightboxIdx((i) => (i !== null && i < CAD_DRAWINGS.length - 1 ? i + 1 : i));
        } else if (lightboxIdx !== null && e.key === 'ArrowLeft') {
          setLightboxIdx((i) => (i !== null && i > 0 ? i - 1 : i));
        }
      };
      window.addEventListener('keydown', onKey);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', onKey);
      };
    }
    return undefined;
  }, [isFullscreen, lightboxIdx]);

  // Measure horizontal overflow on camera chip strip
  useEffect(() => {
    const el = chipScrollerRef.current;
    if (!el) return undefined;
    const update = () => {
      setChipScroll({
        left: el.scrollLeft > 2,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
      });
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  const scrollChips = (dir) => {
    const el = chipScrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  const handleSelectCam = (id) => {
    setCamPreset(id);
    setCamTrigger((n) => n + 1);
  };

  const handleResetCam = () => {
    setCamPreset('hero');
    setCamTrigger((n) => n + 1);
  };

  const handleCopyPhone = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(PHONE_RAW).catch(() => {});
    }
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 1800);
  };

  const chipMaskClass =
    chipScroll.left && chipScroll.right
      ? 'mask-both'
      : chipScroll.right
      ? 'mask-right'
      : chipScroll.left
      ? 'mask-left'
      : '';

  const specRows = [
    {
      k: '12 cột chính & 02 cột đầu hồi',
      v: pa === 'PA1' ? '12 cột hộp 100×200×2.0mm + 02 cột đầu hồi 75×75×1.8mm' : '12 cột ống DN150 Ø168.3×4.5mm + 02 đầu hồi Ø76.1×2.9mm',
      sub: 'Thép mạ kẽm Hòa Phát, bước cột 5 × 4.0m (6 khung); cột 100×200×2.0 bắt neo tường hiện hữu (+3.5÷4m) & hàn 4 gân chân cột.',
    },
    {
      k: '06 vì kèo vòm giàn (h = 550mm)',
      v: pa === 'PA1' ? 'Cánh hộp 50×100×1.8mm + thanh bụng 40×80×1.4mm' : 'Cánh ống Ø76.1×2.9mm + thanh bụng Ø42.2×2.0mm',
      sub: 'Uốn cong CNC chuẩn bán kính R = 7.25m / 6.70m, thông thủy đỉnh 7.45m, không thanh căng ngang cản bóng.',
    },
    {
      k: 'Xà gồ mái & giằng chống gió',
      v: '11 cây xà gồ hộp 50×100×1.8mm + giằng chữ X Ø12',
      sub: 'Bước xà gồ ~1.10m (võng f = 9.0 ≤ 20mm), giằng biên đỉnh cột 50×100×2.0mm và 16 tăng đơ M14.',
    },
    {
      k: 'Bản mã chân cột & bu-lông neo 8.8',
      v: pa === 'PA1' ? 'Bản mã PL320×220×10mm (+ 4 gân 8mm) + 48×M20 & 08×M16 (8.8)' : 'Bản mã PL320×320×14mm + 48×M20 & 08×M16 cấp bền 8.8',
      sub: 'KHÔNG bao gồm thi công phần móng BTCT (CĐT tự thi công theo bản vẽ tham khảo BV-03; Nhà thầu cấp đủ 56 BL neo + bản dưỡng định vị).',
    },
    {
      k: 'Sơn chống ăn mòn 2 thành phần',
      v: '01 lớp lót Epoxy bám kẽm + 01 lớp phủ PU/Epoxy 2K ngoài trời',
      sub: 'Mài sạch và phủ kẽm lạnh 100% mối hàn, tổng chiều dày màng sơn khô DFT ≥ 90µm (Jotun / Cadin 2K).',
    },
    {
      k: 'Mái lợp cách nhiệt & thoát nước',
      v: 'Tôn lạnh trắng sữa 0.45mm cán xốp PE-OPP 10mm uốn vòm CNC',
      sub: 'Diện tích cung thực tế 227 m² (238.4 m² đặt hàng), máng xối Inox 304 U400 (40.8md) và 06 tuyến ống Bình Minh Ø90.',
    },
    {
      k: 'Tường bao lưới thép P40/B40',
      v: 'Lưới B40 sợi Ø3.0mm mắt 50×50mm cao 2.0m bao 4 mặt (120 m²)',
      sub: 'Khung hộp mạ kẽm 40×80×1.8mm & 40×40×1.4mm, nẹp la 25×3mm căng phẳng chắn 100% bóng Pickleball.',
    },
    {
      k: 'Chiếu sáng & tủ điện an toàn',
      v: '02 đèn LED đỉnh 300W + 04 đèn pha góc 150W chống chói (1.200W)',
      sub: 'Độ rọi trung bình 536.5 Lux (đồng đều U0 = 0.85), tủ IP54 có RCBO 30mA, chống sét SPD 40kA và tiếp địa R ≤ 4Ω.',
    },
  ];

  return (
    <div className="pkb-page">
      {/* 1. Sticky Top Bar */}
      <header className="pkb-topbar">
        <div className="pkb-topbar-inner">
          <Link to="/" className="pkb-brand-link" aria-label="Về trang chủ VITHA CONS">
            <img src={logoNew} alt="VITHA CONS" className="pkb-brand-logo" />
            <span className="pkb-brand-sep" aria-hidden="true" />
            <span className="pkb-brand-label">Hồ sơ dự án</span>
          </Link>

          <div className="pkb-topbar-right">
            <span className="pkb-status-badge">
              <span className="pkb-status-dot" aria-hidden="true" />
              Bước 1/6 · Chuẩn bị
            </span>
            <div className="pkb-topbar-cta-desktop">
              <a href={`tel:${PHONE_RAW}`} className="pkb-btn pkb-btn-outline pkb-btn-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                {PHONE_DISPLAY}
              </a>
              <a
                href={`https://zalo.me/${PHONE_RAW}`}
                target="_blank"
                rel="noopener noreferrer"
                className="pkb-btn pkb-btn-primary pkb-btn-sm"
              >
                Nhắn Zalo kỹ sư
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="pkb-container">
        {/* 2. Compact Project Identity Header */}
        <section className="pkb-hero-header">
          <div className="pkb-eyebrow">BG 05/BGVT-2026 · Km110, Đắk Lắk</div>
          <h1 className="pkb-title">Mái vòm sân Pickleball 10m × 20m</h1>
          <p className="pkb-subtitle">
            Mô hình 3D kết cấu tỷ lệ thực 1:1 kèm hồ sơ kỹ thuật, tiến độ thi công 20 ngày và bản vẽ chế tạo A3 của VITHA CONS.
          </p>
        </section>

        {/* 3. Main Workspace (Mobile 1-col, Desktop 2-col with right summary) */}
        <div className="pkb-main-grid">
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Interactive 3D BIM Stage + Controls */}
            <section className="pkb-card" aria-label="Mô hình 3D tương tác">
              <Pickleball3DViewer
                pa={pa}
                roofMode={roofMode}
                wallMode={wallMode}
                camPreset={camPreset}
                camTrigger={camTrigger}
                showDims={showDims}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => setIsFullscreen((v) => !v)}
                onResetCam={handleResetCam}
              />

              {/* Fullscreen floating controls when expanded on phone */}
              {isFullscreen && (
                <div className="pkb-fs-controls">
                  <div className="pkb-seg" role="group" aria-label="Chọn phương án kết cấu">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${pa === 'PA1' ? 'is-active' : ''}`}
                      onClick={() => setPa('PA1')}
                    >
                      PA1 · Sắt hộp
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${pa === 'PA2' ? 'is-active' : ''}`}
                      onClick={() => setPa('PA2')}
                    >
                      PA2 · Ống tròn
                    </button>
                  </div>
                  <div className="pkb-seg three" role="group" aria-label="Hiển thị mái">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'cut' ? 'is-active' : ''}`}
                      onClick={() => { setRoofMode('cut'); setWallMode('cut'); }}
                    >
                      Cắt mở mái
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'full' ? 'is-active' : ''}`}
                      onClick={() => { setRoofMode('full'); setWallMode('cut'); }}
                    >
                      Mái kín
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'off' ? 'is-active' : ''}`}
                      onClick={() => { setRoofMode('off'); setWallMode('frame'); }}
                    >
                      Chỉ khung
                    </button>
                  </div>
                </div>
              )}

              {/* Control Deck directly below 3D viewport */}
              <div className="pkb-controls-deck">
                <div className="pkb-controls-row">
                  <div className="pkb-seg" role="group" aria-label="Phương án kết cấu thép">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${pa === 'PA1' ? 'is-active' : ''}`}
                      aria-pressed={pa === 'PA1'}
                      onClick={() => setPa('PA1')}
                    >
                      PA1 · Sắt hộp
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${pa === 'PA2' ? 'is-active' : ''}`}
                      aria-pressed={pa === 'PA2'}
                      onClick={() => setPa('PA2')}
                    >
                      PA2 · Ống tròn
                    </button>
                  </div>

                  <div className="pkb-seg three" role="group" aria-label="Chế độ xem mái và khung">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'cut' ? 'is-active' : ''}`}
                      aria-pressed={roofMode === 'cut'}
                      onClick={() => { setRoofMode('cut'); setWallMode('cut'); }}
                    >
                      Cắt mở mái
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'full' ? 'is-active' : ''}`}
                      aria-pressed={roofMode === 'full'}
                      onClick={() => { setRoofMode('full'); setWallMode('cut'); }}
                    >
                      Mái kín
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'off' ? 'is-active' : ''}`}
                      aria-pressed={roofMode === 'off'}
                      onClick={() => { setRoofMode('off'); setWallMode('frame'); }}
                    >
                      Chỉ khung
                    </button>
                  </div>
                </div>

                {/* Camera preset & dimension chips (horizontal scroll safe on 375px) */}
                <div className="pkb-chip-wrap">
                  <div ref={chipScrollerRef} className={`pkb-chip-scroller ${chipMaskClass}`}>
                    {CAM_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`pkb-chip ${camPreset === c.id ? 'is-active' : ''}`}
                        onClick={() => handleSelectCam(c.id)}
                      >
                        {c.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`pkb-chip ${showDims ? 'is-active' : ''}`}
                      aria-pressed={showDims}
                      onClick={() => setShowDims((v) => !v)}
                    >
                      {showDims ? 'Ẩn kích thước' : 'Hiện kích thước'}
                    </button>
                  </div>

                  <div className={`pkb-scroll-arrow left ${chipScroll.left ? 'is-visible' : ''}`}>
                    <button type="button" aria-label="Cuộn góc nhìn sang trái" onClick={() => scrollChips(-1)}>
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m15 18-6-6 6-6" />
                      </svg>
                    </button>
                  </div>
                  <div className={`pkb-scroll-arrow right ${chipScroll.right ? 'is-visible' : ''}`}>
                    <button type="button" aria-label="Cuộn góc nhìn sang phải" onClick={() => scrollChips(1)}>
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 4-KPI Summary Card (2x2 on 375px, 4x1 on >=640px) */}
            <section className="pkb-kpi-grid" aria-label="Thông số chính của công trình">
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Quy mô phủ bì</div>
                <div className="pkb-kpi-value">10 × 20 m</div>
                <div className="pkb-kpi-sub">200 m² · Cao 6m / 8m</div>
              </div>
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">12 cột chính</div>
                <div className="pkb-kpi-value">{pa === 'PA1' ? 'Hộp 100×200' : 'Ống Ø168.3'}</div>
                <div className="pkb-kpi-sub">5 bước × 4.0m · Sơn 2K</div>
              </div>
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Chiếu sáng sân</div>
                <div className="pkb-kpi-value">06 đèn LED</div>
                <div className="pkb-kpi-sub">536 Lux · U0 = 0.85</div>
              </div>
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Tiến độ hoàn thiện</div>
                <div className="pkb-kpi-value">{pa === 'PA1' ? '20 ngày' : '23 ngày'}</div>
                <div className="pkb-kpi-sub">Bảo hành kết cấu 5 năm</div>
              </div>
            </section>

            {/* Sticky 4-Tab Bar */}
            <div className="pkb-tabs-bar">
              <div className="pkb-tabs-list" role="tablist" aria-label="Danh mục theo dõi dự án">
                {[
                  { id: 'specs', label: 'Thông số' },
                  { id: 'progress', label: 'Tiến độ' },
                  { id: 'drawings', label: 'Bản vẽ' },
                  { id: 'docs', label: 'Hồ sơ PDF' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === t.id}
                    className={`pkb-tab-btn ${activeTab === t.id ? 'is-active' : ''}`}
                    onClick={() => setActiveTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab 1: Technical Specifications & PA1 vs PA2 */}
            {activeTab === 'specs' && (
              <div className="pkb-section-stack" role="tabpanel">
                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">
                      Quy cách vật tư · {pa === 'PA1' ? 'PA1 Sắt hộp' : 'PA2 Ống tròn'}
                    </h2>
                    <span className="pkb-card-note">ĐẠT TCVN</span>
                  </div>
                  <div className="pkb-dl">
                    {specRows.map((row) => (
                      <div key={row.k} className="pkb-dl-row">
                        <div className="pkb-dl-k">{row.k}</div>
                        <div>
                          <div className="pkb-dl-v">{row.v}</div>
                          <div className="pkb-dl-sub">{row.sub}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">So sánh nhanh PA1 (Hộp) và PA2 (Ống)</h2>
                  </div>
                  <div className="pkb-compare-list">
                    {COMPARE_ROWS.map((r) => (
                      <div key={r.label} className="pkb-compare-item">
                        <div className="pkb-compare-label">{r.label}</div>
                        <div className="pkb-compare-cols">
                          <div className={`pkb-compare-box ${pa === 'PA1' ? 'is-selected' : ''}`}>
                            <div className="pkb-compare-tag">PA1 · Sắt hộp</div>
                            <div className="pkb-compare-val">{r.pa1}</div>
                          </div>
                          <div className={`pkb-compare-box ${pa === 'PA2' ? 'is-selected' : ''}`}>
                            <div className="pkb-compare-tag">PA2 · Ống tròn</div>
                            <div className="pkb-compare-val">{r.pa2}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* Tab 2: 20-Day Construction Timeline, Payment Milestones & Warranty */}
            {activeTab === 'progress' && (
              <div className="pkb-section-stack" role="tabpanel">
                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Lộ trình thi công 20 ngày làm việc</h2>
                    <span className="pkb-card-note">6 giai đoạn</span>
                  </div>
                  <div className="pkb-timeline">
                    {TIMELINE_STEPS.map((s) => (
                      <div key={s.step} className={`pkb-step ${s.status === 'current' ? 'is-current' : ''}`}>
                        <div className="pkb-step-rail">
                          <div className="pkb-step-circle">{s.step}</div>
                          <div className="pkb-step-line" aria-hidden="true" />
                        </div>
                        <div>
                          <div className="pkb-step-head">
                            <span className="pkb-step-title">{s.title}</span>
                            <span className="pkb-step-days">{s.days}</span>
                            <span className="pkb-step-pill">{s.statusLabel}</span>
                          </div>
                          <p className="pkb-step-desc">{s.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Phương thức thanh toán (03 đợt)</h2>
                  </div>
                  <div>
                    {PAYMENT_MILESTONES.map((p) => (
                      <div key={p.title} className="pkb-pay-row">
                        <div className="pkb-pay-pct">{p.pct}</div>
                        <div>
                          <div className="pkb-pay-title">{p.title}</div>
                          <p className="pkb-pay-desc">{p.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Cam kết bảo hành chính hãng</h2>
                  </div>
                  <div className="pkb-dl">
                    <div className="pkb-dl-row">
                      <div className="pkb-dl-k">Kết cấu thép & bu-lông chịu lực</div>
                      <div className="pkb-dl-v">60 tháng (05 năm) cho khung vòm, cột chính, bản mã và hệ bu-lông liên kết</div>
                    </div>
                    <div className="pkb-dl-row">
                      <div className="pkb-dl-k">Mái tôn, sơn 2K & hệ điện</div>
                      <div className="pkb-dl-v">24 tháng (02 năm) chống dột mái tôn, máng Inox 304, lưới P40 và 06 đèn LED</div>
                    </div>
                    <div className="pkb-dl-row">
                      <div className="pkb-dl-k">Hỗ trợ tại Km110 Đắk Lắk</div>
                      <div className="pkb-dl-v">Kỹ sư có mặt kiểm tra và xử lý trong vòng 24 – 48 giờ</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* Tab 3: 4 Engineering CAD Sheets with Tap-to-Zoom Lightbox */}
            {activeTab === 'drawings' && (
              <div className="pkb-section-stack" role="tabpanel">
                <div className="pkb-drawings-grid">
                  {CAD_DRAWINGS.map((d, idx) => (
                    <article key={d.code} className="pkb-drawing-card">
                      <button
                        type="button"
                        className="pkb-drawing-thumb-btn"
                        onClick={() => setLightboxIdx(idx)}
                        aria-label={`Phóng to bản vẽ ${d.code} ${d.name}`}
                      >
                        <img src={d.img} alt={`${d.code} - ${d.name}`} loading="lazy" />
                        <span className="pkb-drawing-zoom-tag">Chạm phóng to</span>
                      </button>
                      <div className="pkb-drawing-meta">
                        <div className="pkb-drawing-code">{d.code} · Khổ A3 Vector</div>
                        <h3 className="pkb-drawing-name">{d.name}</h3>
                        <p className="pkb-drawing-desc">{d.desc}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 4: Official PDF Documents & Direct Engineer Contact */}
            {activeTab === 'docs' && (
              <div className="pkb-section-stack" role="tabpanel">
                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Hồ sơ PDF đính kèm</h2>
                  </div>

                  <div className="pkb-doc-row">
                    <div className="pkb-doc-top">
                      <div className="pkb-doc-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                      </div>
                      <div>
                        <div className="pkb-doc-title">Bảng Chào Giá Trọn Gói VITHA CONS</div>
                        <div className="pkb-doc-meta">BG 05/BGVT-2026 · 6 trang (kèm 3D 1:1 & BV-01/BV-04 A3) · 2.2 MB</div>
                      </div>
                    </div>
                    <div className="pkb-doc-actions">
                      <a
                        href="/du-an/pickleball-km110/Bao_Gia_Mai_Vom_Pickleball_10x20m_Km110_VITHACONS.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pkb-btn pkb-btn-primary pkb-btn-sm"
                      >
                        Xem PDF
                      </a>
                      <a
                        href="/du-an/pickleball-km110/Bao_Gia_Mai_Vom_Pickleball_10x20m_Km110_VITHACONS.pdf"
                        download="Bao_Gia_Mai_Vom_Pickleball_10x20m_Km110_VITHACONS.pdf"
                        className="pkb-btn pkb-btn-outline pkb-btn-sm"
                      >
                        Tải về
                      </a>
                    </div>
                  </div>

                  <div className="pkb-doc-row">
                    <div className="pkb-doc-top">
                      <div className="pkb-doc-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18" />
                          <path d="M9 21V9" />
                        </svg>
                      </div>
                      <div>
                        <div className="pkb-doc-title">Bộ Bản Vẽ Thiết Kế Chế Tạo (BV-01 ÷ BV-04)</div>
                        <div className="pkb-doc-meta">4 tờ khổ A3 100% Vector · Phóng to vô cực không vỡ nét · 343 KB</div>
                      </div>
                    </div>
                    <div className="pkb-doc-actions">
                      <a
                        href="/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pkb-btn pkb-btn-outline pkb-btn-sm"
                      >
                        Xem PDF
                      </a>
                      <a
                        href="/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf"
                        download="Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf"
                        className="pkb-btn pkb-btn-outline pkb-btn-sm"
                      >
                        Tải về
                      </a>
                    </div>
                  </div>
                </section>

                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Đầu mối phụ trách kỹ thuật</h2>
                  </div>
                  <div className="pkb-contact-row">
                    <div>
                      <div className="pkb-dl-k">Đơn vị thi công</div>
                      <div className="pkb-dl-v">Công ty TNHH CKXD TM Việt Thành (VITHA CONS)</div>
                    </div>
                  </div>
                  <div className="pkb-contact-row">
                    <div>
                      <div className="pkb-dl-k">Đại diện / Hotline & Zalo</div>
                      <div className="pkb-dl-v">Lê Quang Khải · {PHONE_DISPLAY}</div>
                    </div>
                    <button
                      type="button"
                      className={`pkb-copy-btn ${copiedPhone ? 'is-copied' : ''}`}
                      onClick={handleCopyPhone}
                    >
                      {copiedPhone ? 'Đã sao chép' : 'Sao chép SĐT'}
                    </button>
                  </div>
                  <div className="pkb-contact-row">
                    <div>
                      <div className="pkb-dl-k">Văn phòng Đắk Lắk</div>
                      <div className="pkb-dl-v">Milano ML127 KĐT Ecocity Premia, P. Tân An, Đắk Lắk</div>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Desktop Right Sticky Summary Column */}
          <aside className="pkb-desktop-aside" aria-label="Tóm tắt dự án và tài liệu nhanh">
            <div className="pkb-card">
              <div className="pkb-card-head">
                <h2 className="pkb-card-title">Tóm tắt dự án</h2>
                <span className="pkb-card-note">1:1 mm</span>
              </div>
              <div className="pkb-dl">
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Địa điểm thi công</div>
                  <div className="pkb-dl-v">Km110, Tỉnh Đắk Lắk</div>
                </div>
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Phương án đang xem trên 3D</div>
                  <div className="pkb-dl-v">
                    {pa === 'PA1' ? 'PA1 · 100% Sắt hộp mạ kẽm Hòa Phát' : 'PA2 · Cột & Vòm Ống tròn mạ kẽm'}
                  </div>
                </div>
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Kiểm toán gió bão TCVN 2737:2023</div>
                  <div className="pkb-dl-v">
                    {pa === 'PA1' ? 'Kèo U = 0.531 · Võng 20.2mm ≤ 40mm (Neo tường + 4 gân)' : 'Cột U = 0.866 · Võng 17.3mm ≤ 40mm'}
                  </div>
                </div>
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Thanh toán & Bảo hành</div>
                  <div className="pkb-dl-v">03 đợt (40% / 40% / 20%) · BH 5 năm kết cấu</div>
                </div>
              </div>
            </div>

            <div className="pkb-card pkb-card-pad" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href="/du-an/pickleball-km110/Bao_Gia_Mai_Vom_Pickleball_10x20m_Km110_VITHACONS.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="pkb-btn pkb-btn-outline"
                style={{ width: '100%' }}
              >
                Mở Báo giá PDF (6 trang A3)
              </a>
              <a
                href="/du-an/pickleball-km110/Ban_Ve_Thiet_Ke_BV01_BV04_Pickleball_10x20m.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="pkb-btn pkb-btn-outline"
                style={{ width: '100%' }}
              >
                Mở Bộ bản vẽ BV-01 ÷ BV-04
              </a>
            </div>
          </aside>
        </div>

        {/* Compact Brand Footer */}
        <footer className="pkb-footer">
          <span>Công ty TNHH CKXD TM Việt Thành (VITHA CONS) · MST: 3702556996</span>
          <Link to="/" className="pkb-footer-link">
            Trang chủ vithacon.vn
          </Link>
        </footer>
      </main>

      {/* Mobile Sticky Bottom Contact Bar */}
      <div className="pkb-mobile-bottom" role="region" aria-label="Liên hệ nhanh VITHA CONS">
        <div className="pkb-mobile-bottom-inner">
          <a href={`tel:${PHONE_RAW}`} className="pkb-btn pkb-btn-outline">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Gọi kỹ sư
          </a>
          <a
            href={`https://zalo.me/${PHONE_RAW}`}
            target="_blank"
            rel="noopener noreferrer"
            className="pkb-btn pkb-btn-primary"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
            </svg>
            Nhắn Zalo
          </a>
        </div>
      </div>

      {/* CAD Drawing Lightbox Modal */}
      {lightboxIdx !== null && (
        <div className="pkb-lightbox" role="dialog" aria-modal="true" aria-label={CAD_DRAWINGS[lightboxIdx].name}>
          <div className="pkb-lightbox-top">
            <div className="pkb-lightbox-title">
              {CAD_DRAWINGS[lightboxIdx].code} · {CAD_DRAWINGS[lightboxIdx].name}
            </div>
            <button
              type="button"
              className="pkb-lightbox-close"
              onClick={() => setLightboxIdx(null)}
              aria-label="Đóng xem bản vẽ"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
          <div className="pkb-lightbox-body">
            <img
              src={CAD_DRAWINGS[lightboxIdx].img}
              alt={`${CAD_DRAWINGS[lightboxIdx].code} - ${CAD_DRAWINGS[lightboxIdx].name}`}
            />
          </div>
          <div className="pkb-lightbox-foot">
            <button
              type="button"
              className="pkb-lb-nav-btn"
              disabled={lightboxIdx === 0}
              onClick={() => setLightboxIdx((i) => Math.max(0, i - 1))}
            >
              Trước
            </button>
            <a
              href={CAD_DRAWINGS[lightboxIdx].pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="pkb-btn pkb-btn-primary pkb-btn-sm"
            >
              Mở PDF Vector A3
            </a>
            <button
              type="button"
              className="pkb-lb-nav-btn"
              disabled={lightboxIdx === CAD_DRAWINGS.length - 1}
              onClick={() => setLightboxIdx((i) => Math.min(CAD_DRAWINGS.length - 1, i + 1))}
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
