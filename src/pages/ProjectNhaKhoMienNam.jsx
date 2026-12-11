import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import logoNew from '../assets/brand/logo-new.png';
import NhaKho3DViewer from '../components/NhaKho3DViewer';
import './ProjectPickleballKm110.css';

const PHONE_DISPLAY = '0972 524 799';
const PHONE_RAW = '0972524799';

const CAM_OPTIONS = [
  { id: 'hero', label: 'Tổng thể 4,4×40m' },
  { id: 'kho', label: 'Cận cảnh Kho 12×4,4m' },
  { id: 'gate', label: 'Cổng & Sân ô tô' },
  { id: 'side', label: 'Mặt đứng dọc 40m' },
];

const TIMELINE_STEPS = [
  {
    step: 1,
    title: 'Khảo sát hiện trạng & chốt bản vẽ chế tạo',
    days: 'Ngày 1 – 3',
    status: 'current',
    statusLabel: 'Đang chuẩn bị',
    desc: 'Khảo sát cao độ đường/tường rào 2 bên hiện hữu, kiểm tra địa chất nền đất (xác nhận có cần cừ tràm hay không) và duyệt bộ bản vẽ BV-01 ÷ BV-04 (độ dốc mái 12%).',
  },
  {
    step: 2,
    title: 'Thi công 08 móng đơn BTCT, đà kiềng & nền kho M200',
    days: 'Ngày 4 – 11',
    status: 'pending',
    statusLabel: 'Mốc Đợt 1–2',
    desc: 'Đào hố móng, đổ BT lót M100, gia công lắp dựng cốt thép 08 móng đơn 1,0×1,0×0,9m + đà kiềng 200×300 chu vi 12×4,4m, định vị 32 BL neo M16-8.8 và đổ nền kho BT M200 dày 10cm.',
  },
  {
    step: 3,
    title: 'Gia công & lắp dựng khung thép kho 12×4,4m + mái tôn xốp 12%',
    days: 'Ngày 12 – 19',
    status: 'pending',
    statusLabel: 'Song song xưởng',
    desc: 'Dựng 08 cột □100×100×3,0mm (sơn 2K Jotun), 04 kèo ngang & 02 dầm dọc 60×120×2,5mm đua công-xôn hiên 1,2m, 14 xà gồ 50×100×1,8mm, giằng X Ø12, lợp tôn lạnh 0,45mm cán xốp chống nóng dốc 12% & máng xối Inox 304 U300.',
  },
  {
    step: 4,
    title: 'Tường sau 4,58m, gờ chân 35cm, vách Panel EPS & cửa lùa',
    days: 'Ngày 20 – 25',
    status: 'pending',
    statusLabel: 'Bao che kho',
    desc: 'Xây tường gạch đỏ sau cao 4,58m (tường 100 + trụ giữa 200×200 + đà giằng +2,30m), xây gờ chân gạch 35cm tô Sika chống thấm, lắp vách Panel EPS 75mm (98,2 m²) và cửa lùa 2 cánh 1,6×2,2m.',
  },
  {
    step: 5,
    title: 'Xây WC 1×2m mái BTCT, hầm tự hoại, lối đi, bó vỉa & sân ô tô',
    days: 'Ngày 26 – 31',
    status: 'pending',
    statusLabel: 'Mốc Đợt 3',
    desc: 'Hoàn thiện WC 1,0×2,0m (mái BTCT +2,50m chống thấm, hầm tự hoại 1,5m³, không bồn nước), đổ lối đi BT 1,2×18m, bó vỉa vườn 37,4md, đổ sân ô tô BTXM M150 4,4×10m và dựng 02 trụ + cổng sắt 2 cánh 3,6×2,2m.',
  },
  {
    step: 6,
    title: 'Hoàn thiện M&E, thoát mưa 40m, thử nước & bàn giao',
    days: 'Ngày 32 – 35',
    status: 'pending',
    statusLabel: 'Nghiệm thu',
    desc: 'Lắp tủ điện IP54 (MCB 40A + RCBO 30mA + SPD + tiếp địa R≤4Ω), 04 đèn kho 50W + đèn hiên/lối đi/sân, cấp nước PPR trực tiếp, tuyến thoát mưa ngầm Ø114 + 03 hố ga, thử nước chống dột và bàn giao.',
  },
];

const PAYMENT_MILESTONES = [
  {
    pct: '30%',
    title: 'Đợt 1 · Ký hợp đồng & triển khai móng',
    desc: 'Ngay sau khi ký hợp đồng kinh tế để Nhà thầu đào móng, đổ BTCT móng đơn/đà kiềng và đặt vật tư thép Hòa Phát, Panel EPS 75mm.',
  },
  {
    pct: '30%',
    title: 'Đợt 2 · Hoàn thành móng nền & tập kết khung thép',
    desc: 'Sau khi nghiệm thu phần móng, đà kiềng, nền kho M200 và tập kết toàn bộ khung thép, tôn mái xốp, vách Panel tại công trường.',
  },
  {
    pct: '30%',
    title: 'Đợt 3 · Hoàn thành khung mái, Panel, WC & sân cổng',
    desc: 'Sau khi lắp dựng xong khung thép, lợp mái tôn 12%, dựng vách Panel, hoàn thiện WC, lối đi, sân đậu ô tô M150 và cổng sắt 2 cánh.',
  },
  {
    pct: '10%',
    title: 'Đợt 4 · Nghiệm thu M&E & bàn giao sử dụng',
    desc: 'Trong vòng 05 ngày sau khi hoàn thiện điện nước, thử nước chống dột mái/máng xối, vệ sinh công nghiệp và bàn giao đưa vào sử dụng.',
  },
];

const CAD_DRAWINGS = [
  {
    code: 'BV-01',
    name: 'Tổng mặt bằng khu đất 4,4×40m (Kho 12×4,4m) & Mặt cắt dọc (Dốc 12%)',
    desc: 'Phân khu chi tiết từ sau ra trước: Kho 12×4,4m (+hiên 1,2m), Vườn trái 2,2m + Lối đi 1,2m + WC 1×2m + Vườn phải 1m (18m) và Sân ô tô 10m.',
    img: '/du-an/nha-kho-4x40-mien-nam/bv01.jpg',
    pdf: '/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf#page=1',
  },
  {
    code: 'BV-02',
    name: 'Kiến trúc mặt tiền, Chế tạo khung thép nhà kho 12×4,4m & BOM thép',
    desc: 'Mặt tiền khớp 1.800 + 1.600 (cửa lùa) + 1.000 (WC) = 4.400mm, chế tạo 4 trục □100×100×3.0, công-xôn hiên 1,2m, gờ gạch 350mm & BOM 1.094,2 kg.',
    img: '/du-an/nha-kho-4x40-mien-nam/bv02.jpg',
    pdf: '/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf#page=2',
  },
  {
    code: 'BV-03',
    name: 'Chi tiết móng đơn BTCT, tường sau 4,58m, WC mái BTCT & cổng 2 cánh',
    desc: 'Móng 1,0×1,0×0,9m + đà kiềng 200×300, tường gạch sau 4,58m có trụ & đà giằng +2,30m, WC 1×2m mái BTCT +2,50m và cổng hộp 3,6×2,2m.',
    img: '/du-an/nha-kho-4x40-mien-nam/bv03.jpg',
    pdf: '/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf#page=3',
  },
  {
    code: 'BV-04',
    name: 'Hệ thống Điện chiếu sáng, Cấp nước trực tiếp & Thoát mưa ngầm 40m',
    desc: '04 đèn kho 50W, tủ IP54 có RCBO 30mA + SPD + tiếp địa, cấp PPR trực tiếp (không bồn nước), máng Inox U300 & tuyến ngầm Ø114 + 3 hố ga.',
    img: '/du-an/nha-kho-4x40-mien-nam/bv04.jpg',
    pdf: '/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf#page=4',
  },
];

const SPEC_ROWS = [
  {
    k: 'Quy mô nhà kho & tổng khu đất',
    v: 'Nhà kho 12,0 × 4,4 m (52,8 m²) + Mái hiên đua 1,2 m · Khu đất 4,4 × 40,0 m (176 m²)',
    sub: 'Tận dụng tường rào 2 bên đã có sẵn; chia 3 khu: Nhà kho 12m + Vườn/Lối đi/WC 18m + Sân đậu ô tô 10m.',
  },
  {
    k: 'Móng đơn BTCT, đà kiềng & nền kho',
    v: '08 móng đơn BTCT M250 (1,0×1,0×0,9m) + Đà kiềng 200×300 + Nền kho BT M200 dày 10cm',
    sub: 'Áp lực đáy móng p_max = 42,5 ≤ 110 kPa (ĐẠT TCVN); 32 bu-lông neo M16-8.8 và bản mã PL220×220×10.',
  },
  {
    k: 'Khung thép kho & mái tôn 1 chiều (Dốc 12%)',
    v: '08 cột □100×100×3,0 · Kèo/Dầm 60×120×2,5 · 14 xà gồ 50×100×1,8 (Cao +3,00 / +3,14 / +4,58m)',
    sub: 'Tổng thép 1.094,2 kg (+5% HH), sơn 2K Jotun (58,5 m²); sóng tôn chạy dọc 13,2m, xà gồ ngang 4,4m; tôn lạnh 0,45mm cán xốp chống nóng (59,2 m²).',
  },
  {
    k: 'Bao che Panel EPS 75mm & tường gạch sau',
    v: 'Panel EPS 75mm đặt 98,2 m² (trên gờ gạch 35cm chống thấm) + Tường sau 20,15 m² (tường 100 + 1 đà +2,3m)',
    sub: 'Cửa lùa 2 cánh khung sắt/Panel 1.600 × 2.200 mm mở thẳng trục lối đi 1,2m (khớp 1,80 + 1,60 + 1,00 = 4,40m); tường sau tô 1 mặt trong.',
  },
  {
    k: 'WC 1,0×2,0m, lối đi & bó vỉa vườn hoa',
    v: 'WC xây gạch đỏ 1×2m (mái BTCT +2,50m chống thấm, hầm tự hoại 1,5m³ — không bồn nước)',
    sub: 'Lối đi bê tông giữa 1,2×18m (21,6 m², dày 10cm) + 37,4 md bó vỉa gạch 100mm giữ đất vườn trái 2,2m & phải 1,0m.',
  },
  {
    k: 'Sân đậu ô tô M150 & cổng mở 2 cánh',
    v: 'Sân 4,4 × 10,0 m (44,0 m²) đổ BTXM Mác 150 dày 10cm + Cổng sắt hộp 2 cánh 3,6 × 2,2 m',
    sub: 'Cổng khung 40×80×1,8 + nan 25×50×1,4 sơn 2K ngoài trời, 02 trụ cổng gạch 400×400×2400mm lõi BTCT 200×200.',
  },
  {
    k: 'Hệ thống Điện – Nước & Thoát mưa 40m',
    v: 'Tủ IP54 (MCB 40A + RCBO 30mA + SPD + tiếp địa), 04 đèn kho 50W, cấp nước PPR trực tiếp',
    sub: 'Máng xối Inox 304 U300 tại mép hiên +3,00m → ống đứng Ø90 → tuyến ngầm Bình Minh Ø114 (26,8m) + 03 hố ga ra mặt tiền (Q = 2,99 ≤ 6,5 L/s).',
  },
];

const OPTION_DELTAS = [
  { k: '1. Nâng cấp Panel EPS 75mm → Panel PU 75–80mm', v: '+27.739.477 VNĐ (98,2 m²) → Tổng 423,31 tr', sub: 'Chỉ cần chọn nếu lưu kho hàng nhạy nhiệt hoặc lắp máy lạnh thường xuyên.' },
  { k: '2. Hạ Tôn xốp chống nóng → Tôn lạnh thường 0,45mm', v: '-4.269.646 VNĐ (59,2 m²) → Tổng 391,30 tr', sub: 'Không khuyến nghị vì khí hậu Miền Nam nắng nóng (nóng hơn 4–6°C) và ồn khi mưa rào.' },
  { k: '3. Thêm 02 cột chống biên mái hiên 1,2m (75×75)', v: '+4.567.752 VNĐ → Tổng 400,14 tr', sub: 'Không bắt buộc vì dầm công-xôn 60×120×2,5mm võng chỉ 1,04mm ≤ 8mm.' },
  { k: '4. Dự phòng đóng 288 cừ tràm nền đất yếu Miền Nam', v: '+15.578.438 VNĐ → Tổng 411,15 tr', sub: 'Chỉ áp dụng nếu khảo sát thực tế gặp đất bùn/ruộng yếu (R_tc < 60 kPa).' },
];

export default function ProjectNhaKhoMienNam() {
  const [roofMode, setRoofMode] = useState('cut');
  const [wallMode, setWallMode] = useState('cut');
  const [camPreset, setCamPreset] = useState('hero');
  const [camTrigger, setCamTrigger] = useState(0);
  const [showDims, setShowDims] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState('specs');
  const [lightboxIdx, setLightboxIdx] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  const chipScrollerRef = useRef(null);
  const [chipScroll, setChipScroll] = useState({ left: false, right: false });

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Hồ sơ 3D Nhà kho 12 × 4,4 m (Đất 4,4 × 40 m · Dốc 12%) — VITHA CONS';
    return () => {
      document.title = prevTitle;
    };
  }, []);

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
              Dốc mái 12%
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
          <div className="pkb-eyebrow">BG 06/BGVT-2026 · Khu vực Miền Nam · Khu đất 4,4 × 40 m (176 m²)</div>
          <h1 className="pkb-title">Nhà kho 12 × 4,4 m &amp; Sân vườn, WC, Sân ô tô</h1>
          <p className="pkb-subtitle">
            Mô hình 3D BIM tỷ lệ thật 1:1 (cuộn chuột phóng to trực tiếp theo vị trí trỏ chuột), thiết kế độ dốc mái 12% (+4,58m), không bố trí bồn nước, kèm bản vẽ A3 &amp; báo giá trọn gói VITHA CONS.
          </p>
        </section>

        {/* 3. Main Workspace */}
        <div className="pkb-main-grid">
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Interactive 3D BIM Stage */}
            <section className="pkb-card" aria-label="Mô hình 3D tương tác">
              <NhaKho3DViewer
                pa="PA1"
                roofMode={roofMode}
                wallMode={wallMode}
                camPreset={camPreset}
                camTrigger={camTrigger}
                showDims={showDims}
                isFullscreen={isFullscreen}
                onToggleFullscreen={() => setIsFullscreen((v) => !v)}
                onResetCam={handleResetCam}
              />

              {isFullscreen && (
                <div className="pkb-fs-controls">
                  <div className="pkb-seg three" role="group" aria-label="Hiển thị mái và khung">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'cut' ? 'is-active' : ''}`}
                      onClick={() => setRoofMode('cut')}
                    >
                      Cắt mở mái
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'full' ? 'is-active' : ''}`}
                      onClick={() => setRoofMode('full')}
                    >
                      Mái kín
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'frame' ? 'is-active' : ''}`}
                      onClick={() => setRoofMode('frame')}
                    >
                      Chỉ khung
                    </button>
                  </div>
                  <div className="pkb-seg" role="group" aria-label="Hiển thị tường bao">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${wallMode === 'cut' ? 'is-active' : ''}`}
                      onClick={() => setWallMode('cut')}
                    >
                      Tường thoáng
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${wallMode === 'full' ? 'is-active' : ''}`}
                      onClick={() => setWallMode('full')}
                    >
                      Đủ tường bao
                    </button>
                  </div>
                </div>
              )}

              {/* Control Deck */}
              <div className="pkb-controls-deck">
                <div className="pkb-controls-row">
                  <div className="pkb-seg three" role="group" aria-label="Chế độ xem mái và khung">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'cut' ? 'is-active' : ''}`}
                      aria-pressed={roofMode === 'cut'}
                      onClick={() => setRoofMode('cut')}
                    >
                      Cắt mở mái
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'full' ? 'is-active' : ''}`}
                      aria-pressed={roofMode === 'full'}
                      onClick={() => setRoofMode('full')}
                    >
                      Mái kín
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${roofMode === 'frame' ? 'is-active' : ''}`}
                      aria-pressed={roofMode === 'frame'}
                      onClick={() => setRoofMode('frame')}
                    >
                      Chỉ khung
                    </button>
                  </div>

                  <div className="pkb-seg" role="group" aria-label="Chế độ xem tường bao">
                    <button
                      type="button"
                      className={`pkb-seg-btn ${wallMode === 'cut' ? 'is-active' : ''}`}
                      aria-pressed={wallMode === 'cut'}
                      onClick={() => setWallMode('cut')}
                    >
                      Mặt cắt thoáng
                    </button>
                    <button
                      type="button"
                      className={`pkb-seg-btn ${wallMode === 'full' ? 'is-active' : ''}`}
                      aria-pressed={wallMode === 'full'}
                      onClick={() => setWallMode('full')}
                    >
                      Đủ tường bao
                    </button>
                  </div>
                </div>

                {/* Camera preset & dimension chips */}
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

            {/* 4-KPI Summary Card */}
            <section className="pkb-kpi-grid" aria-label="Thông số chính của công trình">
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Nhà kho chính</div>
                <div className="pkb-kpi-value">12 × 4,4 m</div>
                <div className="pkb-kpi-sub">52,8 m² + Hiên đua 1,2 m</div>
              </div>
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Độ dốc &amp; Cao đỉnh</div>
                <div className="pkb-kpi-value">12% · +4,58m</div>
                <div className="pkb-kpi-sub">Mép hiên +3,00m · 8 cột □100</div>
              </div>
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Tổng dự toán VAT 8%</div>
                <div className="pkb-kpi-value">395,57 tr</div>
                <div className="pkb-kpi-sub">2,25 tr/m² đất (176 m²)</div>
              </div>
              <div className="pkb-kpi-cell">
                <div className="pkb-kpi-label">Tiến độ hoàn thiện</div>
                <div className="pkb-kpi-value">35 ngày</div>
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

            {/* Tab 1: Technical Specs & 4 Material Options */}
            {activeTab === 'specs' && (
              <div className="pkb-section-stack" role="tabpanel">
                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Quy cách kết cấu &amp; vật liệu (Độ dốc mái 12%)</h2>
                    <span className="pkb-card-note">ĐẠT TCVN</span>
                  </div>
                  <div className="pkb-dl">
                    {SPEC_ROWS.map((row) => (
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
                    <h2 className="pkb-card-title">04 Tùy chọn vật liệu &amp; dự phòng địa chất Miền Nam</h2>
                    <span className="pkb-card-note">Đã gồm VAT 8%</span>
                  </div>
                  <div className="pkb-dl">
                    {OPTION_DELTAS.map((o) => (
                      <div key={o.k} className="pkb-dl-row">
                        <div className="pkb-dl-k">{o.k}</div>
                        <div>
                          <div className="pkb-dl-v">{o.v}</div>
                          <div className="pkb-dl-sub">{o.sub}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* Tab 2: 35-Day Timeline, 4 Payment Milestones & Warranty */}
            {activeTab === 'progress' && (
              <div className="pkb-section-stack" role="tabpanel">
                <section className="pkb-card">
                  <div className="pkb-card-head">
                    <h2 className="pkb-card-title">Lộ trình thi công 35 ngày làm việc</h2>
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
                    <h2 className="pkb-card-title">Phương thức thanh toán linh hoạt (04 đợt)</h2>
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
                    <h2 className="pkb-card-title">Cam kết bảo hành chính hãng VITHA CONS</h2>
                  </div>
                  <div className="pkb-dl">
                    <div className="pkb-dl-row">
                      <div className="pkb-dl-k">Kết cấu móng, đà kiềng &amp; khung thép</div>
                      <div className="pkb-dl-v">60 tháng (05 năm) cho 08 móng đơn BTCT, khung thép □100×100, mái BTCT WC &amp; tường sau</div>
                    </div>
                    <div className="pkb-dl-row">
                      <div className="pkb-dl-k">Chống dột mái tôn, Panel &amp; M&amp;E</div>
                      <div className="pkb-dl-v">24 tháng (02 năm) chống dột mái tôn, chống thấm gờ 35cm/WC, máng xối Inox 304 &amp; hệ điện nước</div>
                    </div>
                    <div className="pkb-dl-row">
                      <div className="pkb-dl-k">Thiết bị vệ sinh, phụ kiện cửa &amp; đèn LED</div>
                      <div className="pkb-dl-v">12 tháng (01 năm) theo tiêu chuẩn hãng (Viglacera/Inax, Cadivi, Bình Minh)</div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* Tab 3: 4 Engineering CAD Sheets */}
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
                    <h2 className="pkb-card-title">Hồ sơ PDF đính kèm (Độ dốc mái 12%)</h2>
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
                        <div className="pkb-doc-title">Bảng Chào Giá Trọn Gói VITHA CONS (395,57 triệu VAT 8%)</div>
                        <div className="pkb-doc-meta">BG 06/BGVT-2026 · 7 trang (kèm Thông số 12%, 04 Tùy chọn, 3D 1:1 &amp; BV-01/BV-02 A3)</div>
                      </div>
                    </div>
                    <div className="pkb-doc-actions">
                      <a
                        href="/du-an/nha-kho-4x40-mien-nam/Bao_Gia_Nha_Kho_12x4.4m_Mien_Nam_VITHACONS.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pkb-btn pkb-btn-primary pkb-btn-sm"
                      >
                        Xem PDF
                      </a>
                      <a
                        href="/du-an/nha-kho-4x40-mien-nam/Bao_Gia_Nha_Kho_12x4.4m_Mien_Nam_VITHACONS.pdf"
                        download="Bao_Gia_Nha_Kho_12x4.4m_Mien_Nam_VITHACONS.pdf"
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
                        <div className="pkb-doc-meta">4 tờ khổ A3 100% Vector · Phóng to vô cực không vỡ nét · Kho 12×4,4m (Đất 4,4×40m)</div>
                      </div>
                    </div>
                    <div className="pkb-doc-actions">
                      <a
                        href="/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pkb-btn pkb-btn-outline pkb-btn-sm"
                      >
                        Xem PDF
                      </a>
                      <a
                        href="/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf"
                        download="Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf"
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
                      <div className="pkb-dl-k">Đại diện / Hotline &amp; Zalo</div>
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
                </section>
              </div>
            )}
          </div>

          {/* Desktop Right Sticky Summary Column */}
          <aside className="pkb-desktop-aside" aria-label="Tóm tắt dự án và tài liệu nhanh">
            <div className="pkb-card">
              <div className="pkb-card-head">
                <h2 className="pkb-card-title">Tóm tắt phương án</h2>
                <span className="pkb-card-note">1:1 mm</span>
              </div>
              <div className="pkb-dl">
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Quy mô xây dựng</div>
                  <div className="pkb-dl-v">Nhà kho 12 × 4,4 m (+ hiên 1,2 m) trên khu đất 4,4 × 40 m</div>
                </div>
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Phương án thi công (Dốc mái 12%)</div>
                  <div className="pkb-dl-v">Đỉnh +4,58m · Mặt tiền +3,14m · Hiên +3,00m · 395,57 triệu (VAT 8%)</div>
                </div>
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Kiểm toán gió Vùng II-A (Miền Nam)</div>
                  <div className="pkb-dl-v">Cột U = 0,551 (dư bền 45%) · Võng 13,9 ≤ 27,3mm · Móng 42,5 kPa</div>
                </div>
                <div className="pkb-dl-row" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div className="pkb-dl-k">Điều khiển chuẩn SketchUp 3D</div>
                  <div className="pkb-dl-v">Giữ chuột giữa (hoặc trái): Xoay quanh điểm chọn · Shift + chuột giữa (hoặc chuột phải): Pan · Cuộn chuột: Zoom theo trỏ · Shift+Z: Toàn cảnh</div>
                </div>
              </div>
            </div>

            <div className="pkb-card pkb-card-pad" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href="/du-an/nha-kho-4x40-mien-nam/Bao_Gia_Nha_Kho_12x4.4m_Mien_Nam_VITHACONS.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="pkb-btn pkb-btn-outline"
                style={{ width: '100%' }}
              >
                Mở Báo giá PDF (7 trang A3)
              </a>
              <a
                href="/du-an/nha-kho-4x40-mien-nam/Ban_Ve_Thiet_Ke_BV01_BV04_Nha_Kho_4.4x40m.pdf"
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

        {/* Footer */}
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
