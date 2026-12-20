import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import logoNew from '../assets/brand/vithacons-logo-hd.png';
import './ProjectNha5x23.css';

const BASE = '/du-an/nha-o-kinh-doanh-5x23m';

const RENDERS_3D = [
  {
    code: '01 · Tổng thể',
    title: 'Phối cảnh toàn khu đất 5 × 23 m',
    desc: 'Phía trước 13 m kinh doanh biển hiệu & cửa cuốn, phía sau nhà gác lửng 5 × 8 m cao 7,05 m mái dốc về sau & 2 m sân phơi.',
    img: `${BASE}/album/01.jpg`,
  },
  {
    code: '02 · Mặt tiền',
    title: 'Mặt đứng chính cửa cuốn 4,2 × 3,1 m',
    desc: 'Bảng hiệu Alu 5 × 1,2 m, cửa cuốn công nghệ Đức kèm UPS, phía sau lộ cửa sổ tầng lửng lấy sáng tự nhiên.',
    img: `${BASE}/album/02.jpg`,
  },
  {
    code: '03 · Khu buôn bán 13 m',
    title: 'Không gian kinh doanh để trống 65 m²',
    desc: 'Khung thép áp 2 tường biên không cột giữa, trần thạch cao phẳng +3,40 m lắp 12 đèn LED panel & vách kính nhìn vào văn phòng.',
    img: `${BASE}/album/03.jpg`,
  },
  {
    code: '04 · Bóc tầng trệt',
    title: 'Mặt bằng 3D Tầng trệt (VP + WC + Giếng trời)',
    desc: 'Văn phòng làm việc ~25,7 m², cầu thang 1 vế 18 bậc, WC trệt 4,1 m², giếng trời tiểu cảnh và lối cửa hậu ra sân phơi 2 m.',
    img: `${BASE}/album/04.jpg`,
  },
  {
    code: '05 · Bóc mái gác lửng',
    title: 'Mặt bằng 3D Gác lửng PA1 (Phòng ngủ + WC)',
    desc: 'Phòng ngủ Master 18,4 m², WC gác đồng trục 100% trên WC trệt, ô giếng trời lan can kính và góc đọc sách phía sau.',
    img: `${BASE}/album/05.jpg`,
  },
  {
    code: '06 · Mặt cắt dọc 3D',
    title: 'Cắt dọc toàn công trình 23 m (Cao 3,5 / 3 / 7 m)',
    desc: 'Thể hiện rõ thông thủy trệt 3,50 m, gác lửng ~3,0 m, tổng cao 7,05 m, mái tôn nghiêng 8,5% về sau và giếng trời xuyên mái.',
    img: `${BASE}/album/06.jpg`,
  },
];

const CAD_SHEETS = [
  {
    code: 'BV-01',
    title: 'Tổng mặt bằng Tầng trệt 5 × 23 m (115 m²)',
    desc: 'Kích thước 3 tầng (13.000 + 8.000 + 2.000 = 23.000 mm), bảng thống kê diện tích và bố trí nội thất.',
    img: `${BASE}/bv01.jpg`,
    pdfPage: 1,
  },
  {
    code: 'BV-02',
    title: 'Mặt bằng Gác lửng (PA1 & PA2) và Mặt bằng Mái',
    desc: 'So sánh PA1 sàn trọn (18,4 m²) vs PA2 lùi thông tầng 1,5 m và hướng dốc mái tôn 8,5% về phía sau.',
    img: `${BASE}/bv02.jpg`,
    pdfPage: 2,
  },
  {
    code: 'BV-03',
    title: 'Mặt cắt dọc A–A (23 m) & Mặt đứng Chính / Hậu',
    desc: 'Cốt cao độ ±0,00 / +0,10 / +3,40 / +3,75 / +6,37 / +7,05 m và chi tiết đỉnh giếng trời chống mưa tạt.',
    img: `${BASE}/bv03.jpg`,
    pdfPage: 3,
  },
  {
    code: 'BV-04',
    title: 'Sơ đồ Điện khu 13 m & Cấp thoát nước đồng trục',
    desc: 'Tách 2 tủ điện, 12 đèn LED panel, 6 cụm ổ cắm, UPS cửa cuốn và 1 hộp gen đứng chung cho 2 phòng WC.',
    img: `${BASE}/bv04.jpg`,
    pdfPage: 4,
  },
];

export default function ProjectNha5x23() {
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    document.title = 'Phương Án 2D & 3D — Nhà Ở Kết Hợp Kinh Doanh 5×23m · VITHA CONS';
    const onKey = (e) => { if (e.key === 'Escape') setLightbox(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="p523-page">
      <header className="p523-topbar">
        <Link to="/" className="p523-brand">
          <img src={logoNew} alt="VITHA CONS" />
          <span className="p523-brand-title">Nhà 5×23m · Kinh doanh &amp; Gác lửng</span>
        </Link>
        <div className="p523-actions">
          <a href={`${BASE}/Ho_So_Ban_Ve_2D_Nha_5x23m.pdf`} target="_blank" rel="noopener noreferrer" className="p523-btn-outline p523-hide-xs">
            Tải PDF 2D
          </a>
          <a href={`${BASE}/index.html`} target="_blank" rel="noopener noreferrer" className="p523-btn-primary">
            Toàn màn hình 3D
          </a>
        </div>
      </header>

      <main className="p523-main">
        <section>
          <div className="p523-hero-head">
            <div>
              <div className="p523-eyebrow">VITHA CONS · Hồ sơ phương án 2D &amp; 3D tương tác</div>
              <h1 className="p523-h1">Khu Đất 5 × 23 m — 13 m Buôn Bán + Nhà Gác Lửng 5 × 8 m + 2 m Sân Phơi</h1>
              <p className="p523-lead">
                Vuốt trực tiếp trên khung dưới để xoay 3D, đổi phương án PA1 / PA2, bóc lớp mái tôn &amp; tầng gác hoặc chuyển tab 2D kiểm tra từng phòng ngay trên điện thoại.
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Trình xem tương tác 2D và 3D">
          <div className="p523-viewer-frame">
            <iframe
              src={`${BASE}/index.html`}
              title="Trình xem tương tác 2D và 3D Nhà 5x23m"
              allowFullScreen
            />
          </div>
        </section>

        <section className="p523-kpi-grid" aria-label="Thông số tóm tắt">
          <div className="p523-card">
            <div className="p523-kpi-label">Tổng diện tích đất</div>
            <div className="p523-kpi-val">115,0 m²</div>
            <div className="p523-kpi-sub">5,0 × 23,0 m (13 + 8 + 2 m)</div>
          </div>
          <div className="p523-card">
            <div className="p523-kpi-label">Khu kinh doanh để trống</div>
            <div className="p523-kpi-val">65,0 m²</div>
            <div className="p523-kpi-sub">Trần thạch cao +3,4 m · Cửa cuốn</div>
          </div>
          <div className="p523-card">
            <div className="p523-kpi-label">Nhà cấp 4 có gác lửng</div>
            <div className="p523-kpi-val">5,0 × 8,0 m</div>
            <div className="p523-kpi-sub">Trệt 3,5 m · Gác ~3 m · Cao 7,05 m</div>
          </div>
          <div className="p523-card">
            <div className="p523-kpi-label">WC đồng trục &amp; Giếng trời</div>
            <div className="p523-kpi-val">2 WC + 1 GT</div>
            <div className="p523-kpi-sub">Mái tôn dốc sau 8,5% · Sân phơi 2 m</div>
          </div>
        </section>

        <section>
          <div className="p523-sec-head">
            <div>
              <h2 className="p523-h2">Album 6 ảnh phối cảnh 3D (xem nhanh)</h2>
              <p className="p523-sub">Chạm vào từng ảnh để phóng to toàn màn hình.</p>
            </div>
          </div>
          <div className="p523-gallery">
            {RENDERS_3D.map((item) => (
              <button
                type="button"
                key={item.code}
                className="p523-media-card"
                onClick={() => setLightbox({ src: item.img, title: `${item.code} — ${item.title}` })}
              >
                <img src={item.img} alt={item.title} loading="lazy" />
                <div className="p523-media-body">
                  <span className="p523-media-code">{item.code}</span>
                  <span className="p523-media-title">{item.title}</span>
                  <span className="p523-media-desc">{item.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="p523-sec-head">
            <div>
              <h2 className="p523-h2">Bộ 4 bản vẽ kỹ thuật 2D chuẩn A3 (BV-01 → BV-04)</h2>
              <p className="p523-sub">Chạm vào từng tờ để soi chi tiết kích thước, hoặc tải bản PDF Vector &amp; AutoCAD DXF.</p>
            </div>
            <div className="p523-actions">
              <a href={`${BASE}/Ho_So_Ban_Ve_2D_Nha_5x23m.pdf`} target="_blank" rel="noopener noreferrer" className="p523-btn-primary">
                Mở PDF A3 (4 tờ)
              </a>
              <a href={`${BASE}/Ban_Ve_Nha_5x23m_AutoCAD.dxf`} download className="p523-btn-outline">
                Tải AutoCAD .DXF
              </a>
            </div>
          </div>
          <div className="p523-cad-grid">
            {CAD_SHEETS.map((sheet) => (
              <button
                type="button"
                key={sheet.code}
                className="p523-media-card cad"
                onClick={() => setLightbox({ src: sheet.img, title: `${sheet.code} — ${sheet.title}` })}
              >
                <img src={sheet.img} alt={sheet.title} loading="lazy" />
                <div className="p523-media-body">
                  <span className="p523-media-code">{sheet.code} · Khổ A3</span>
                  <span className="p523-media-title">{sheet.title}</span>
                  <span className="p523-media-desc">{sheet.desc}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="p523-footer">
        VITHA CONS · Công Ty TNHH Cơ Khí Xây Dựng Thương Mại Việt Thành · Hồ sơ phương án thiết kế 5 × 23 m
      </footer>

      {lightbox && (
        <div className="p523-lightbox" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}>
          <div className="p523-lightbox-bar" onClick={(e) => e.stopPropagation()}>
            <span className="p523-lightbox-title">{lightbox.title}</span>
            <button type="button" className="p523-lightbox-close" onClick={() => setLightbox(null)}>
              Đóng
            </button>
          </div>
          <img src={lightbox.src} alt={lightbox.title} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
