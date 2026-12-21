import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import logoNew from '../assets/brand/vithacons-logo-hd.png';
import './ProjectNha5x23.css';

const BASE = '/du-an/nha-o-kinh-doanh-5x23m';

const PHOTOREAL_RENDERS = [
  {
    code: 'Siêu thực 01 · Mặt tiền 5×23m',
    title: 'Ngoại thất 3/4 nắng chiều — 13 m kinh doanh & Nhà gác lửng 7,05 m',
    desc: 'Khớp 100% logic BV-03: 2 trụ đá Granite đen, bảng hiệu Alu VITHA CONS, cửa cuốn mở lộ mặt bằng trống, mái tôn 13 m dốc trước, khối nhà sau 1 trệt + 1 gác mái tôn dốc sau 8,5% & cục nóng máy lạnh đặt đúng vị trí đồng trục.',
    img: `${BASE}/sieu-thuc/mat-tien-5x23m.jpg`,
    filename: 'VITHACONS_Nha5x23m_SieuThuc_MatTien5x23m.jpg',
  },
  {
    code: 'Siêu thực 02 · Khu 13 m',
    title: 'Mặt bằng kinh doanh để trống 5 × 13 m nhìn xuyên vào văn phòng',
    desc: 'Khớp 100% logic mặt bằng: không cột giữa, toàn bộ cột thép biên đã bọc âm tường sơn trắng phẳng mịn, trần thạch cao +3,40 m lắp 2 hàng đèn LED panel + khe hắt sáng, ổ cắm 2 bên, nhìn xuyên vách kính thấy đúng cầu thang bên trái & bàn làm việc bên phải.',
    img: `${BASE}/sieu-thuc/khu-kinh-doanh-13m.jpg`,
    filename: 'VITHACONS_Nha5x23m_SieuThuc_KhuKinhDoanh13m.jpg',
  },
  {
    code: 'Siêu thực 03 · Tầng trệt',
    title: 'Văn phòng làm việc (cao 3,50 m), giếng trời xanh & cửa WC / sân phơi',
    desc: 'Đúng từng vị trí BV-01: vách lam gỗ sồi, 2 máy tính thiết kế, tủ hồ sơ, bàn họp giữa phòng, cửa WC ốp gạch bên phải giếng trời, tiểu cảnh sỏi trắng cây xanh lấy sáng tự nhiên & cửa hậu ra sân phơi 2 m.',
    img: `${BASE}/sieu-thuc/van-phong-tret.jpg`,
    filename: 'VITHACONS_Nha5x23m_SieuThuc_VanPhongTret.jpg',
  },
  {
    code: 'Siêu thực 04 · Gác lửng PA1',
    title: 'Phòng ngủ Master khép kín — Trần nghiêng 8,5% & cửa sổ nhìn qua mái tôn 13 m',
    desc: 'Khớp 100% logic PA1 (BV-02 & BV-03): phòng kín máy lạnh có tường ngăn riêng với cầu thang (treo TV 55" & cục lạnh đồng trục với cục nóng mặt tiền), trần nghiêng theo mái dốc sau 8,5% và cửa sổ cao độ +4,65 m nhìn đúng ra mái tôn khu 13 m & bầu trời.',
    img: `${BASE}/sieu-thuc/phong-ngu-gac-lung.jpg`,
    filename: 'VITHACONS_Nha5x23m_SieuThuc_PhongNguGacLung.jpg',
  },
];

const RENDERS_3D = [
  {
    code: '01 · Flycam tổng thể',
    title: 'Toàn khu đất 5 × 23 m kèm kích thước 3D',
    desc: '13 m kinh doanh phía trước + 8 m nhà cấp 4 gác lửng cao 7,05 m mái dốc sau 8,5% + 2 m sân phơi sau trong bối cảnh cây xanh thực tế.',
    img: `${BASE}/album/01.jpg`,
  },
  {
    code: '02 · Mặt tiền ban ngày',
    title: 'Mặt đứng phố cửa cuốn 4,2 × 3,1 m',
    desc: 'Trụ đá Granite đen, bảng hiệu Alu VITHA CONS, cửa cuốn khe thoáng, vỉa hè lát gạch, bồn hoa và đường nhựa mặt tiền.',
    img: `${BASE}/album/02.jpg`,
  },
  {
    code: '03 · Hoàng hôn 3/4',
    title: 'Góc nghiêng mặt tiền nắng chiều 17h',
    desc: 'Nhìn rõ khối kinh doanh 13 m phía trước nối tiếp khối nhà gác lửng phía sau, cửa sổ lấy sáng tầng lửng và cục nóng máy lạnh.',
    img: `${BASE}/album/03.jpg`,
  },
  {
    code: '04 · Buổi tối bật đèn LED',
    title: 'Phối cảnh đêm bật bảng hiệu & đèn nội thất',
    desc: 'Bảng hiệu phát sáng, 12 đèn LED panel chiếu rọi không gian buôn bán 13 m nhìn thẳng xuyên vách kính vào văn phòng trệt.',
    img: `${BASE}/album/04.jpg`,
  },
  {
    code: '05 · Cận cảnh khu 13 m',
    title: 'Bên trong mặt bằng kinh doanh để trống 65 m²',
    desc: 'Không cột giữa, gạch bóng 600×600, trần thạch cao phẳng +3,40 m viền đèn hắt ấm & 12 đèn LED panel nhìn thẳng vào văn phòng.',
    img: `${BASE}/album/05.jpg`,
  },
  {
    code: '06 · Cận cảnh văn phòng',
    title: 'Nội thất văn phòng tầng trệt (cao 3,50 m)',
    desc: 'Vách lam gỗ trang trí, bàn làm việc đôi, tủ hồ sơ, bàn họp tiếp khách, máy lạnh và hướng nhìn ra giếng trời xanh mát.',
    img: `${BASE}/album/06.jpg`,
  },
  {
    code: '07 · Cận cảnh cầu thang',
    title: 'Cầu thang gỗ – thép 1 vế & tủ gầm thang',
    desc: '18 bậc gỗ sồi có đèn LED hắt từng bậc, lan can kính tay vịn gỗ, tận dụng gầm thang làm tủ hồ sơ 3 cánh gọn đẹp.',
    img: `${BASE}/album/07.jpg`,
  },
  {
    code: '08 · Cận cảnh giếng trời',
    title: 'Giếng trời thông tầng & WC tầng trệt',
    desc: 'Tiểu cảnh sỏi trắng + cây xanh nhiệt đới, tường lam gỗ thông 2 tầng, cửa hậu ra sân phơi và tường gạch marble WC trệt.',
    img: `${BASE}/album/08.jpg`,
  },
  {
    code: '09 · Cận cảnh phòng ngủ',
    title: 'Phòng ngủ Master gác lửng PA1 (nắng chiều)',
    desc: 'Vách đầu giường lam gỗ, giường King 1,8×2,0 m, tủ áo kịch trần 2,2 m, TV treo tường, cửa sổ lớn đón ánh sáng tự nhiên.',
    img: `${BASE}/album/09.jpg`,
  },
  {
    code: '10 · Cận cảnh WC gác',
    title: 'Phòng WC gác lửng đồng trục (đèn gương LED)',
    desc: 'Gương tròn hắt đèn LED ấm, lavabo đặt bàn tủ gỗ, bồn cầu nguyên khối, vách tắm kính sen cây và cửa sổ thông thoáng.',
    img: `${BASE}/album/10.jpg`,
  },
  {
    code: '11 · Mặt hậu sân phơi',
    title: 'Sân phơi 2 m phía sau & mái tôn dốc 8,5%',
    desc: 'Mái tôn nhà chính dốc dứt khoát về sau, máng xối & ống thoát nước kẹp tường, mái Polycarbonate giếng trời và khung sắt bảo vệ.',
    img: `${BASE}/album/11.jpg`,
  },
  {
    code: '12 · Mặt cắt dọc 3D',
    title: 'Cắt dọc toàn công trình 23 m (Cao 3,5 / 3 / 7,05 m)',
    desc: 'Trực quan 100% chiều dài 13 m + 8 m + 2 m = 23 m, chiều cao từng tầng, cầu thang, 2 WC đồng trục, giếng trời xuyên mái & mái dốc.',
    img: `${BASE}/album/12.jpg`,
  },
];

const CLIENT_PDFS = [
  {
    tag: 'PDF A4 · 3 trang',
    title: 'Báo cáo Phương án Thiết kế 2D & 3D',
    desc: 'Phân khu 13m + 8m + 2m, so sánh PA1/PA2, quy cách M&E và phối cảnh 3D chuẩn nhận diện VITHA CONS (Mẫu D).',
    url: `${BASE}/Bao_Cao_Phuong_An_Thiet_Ke_Nha_5x23m_VITHACONS.pdf`,
    filename: 'Bao_Cao_Phuong_An_Thiet_Ke_Nha_5x23m_VITHACONS.pdf',
  },
  {
    tag: 'PDF A3 · 13 trang',
    title: 'Album 12 Góc Phối Cảnh 3D HD',
    desc: 'Trang mục lục 4×3 + 12 trang phối cảnh ngoại thất ngày/hoàng hôn/tối, nội thất từng phòng & mặt cắt dọc 23m.',
    url: `${BASE}/Album_Anh_Phoi_Canh_3D_Nha_5x23m_VITHACONS.pdf`,
    filename: 'Album_Anh_Phoi_Canh_3D_Nha_5x23m_VITHACONS.pdf',
  },
  {
    tag: 'PDF A3 · 4 tờ CAD',
    title: 'Hồ sơ Bản vẽ Kỹ thuật 2D (BV-01 → BV-04)',
    desc: 'Đủ 4 tờ A3 Vector đóng khung tên Logo HD VITHA CONS: mặt bằng trệt, gác PA1/PA2, mặt cắt A-A & điện nước.',
    url: `${BASE}/Ho_So_Ban_Ve_2D_Nha_5x23m_VITHACONS.pdf`,
    filename: 'Ho_So_Ban_Ve_2D_Nha_5x23m_VITHACONS.pdf',
  },
];

const CAD_SHEETS = [
  {
    code: 'BV-01',
    title: 'Tổng mặt bằng Tầng trệt 5 × 23 m (115 m²)',
    desc: 'Kích thước 3 tầng (13.000 + 8.000 + 2.000 = 23.000 mm), bảng thống kê diện tích và bố trí nội thất.',
    img: `${BASE}/bv01.jpg`,
  },
  {
    code: 'BV-02',
    title: 'Mặt bằng Gác lửng (PA1 & PA2) và Mặt bằng Mái',
    desc: 'So sánh PA1 sàn trọn (18,4 m²) vs PA2 lùi thông tầng 1,5 m và hướng dốc mái tôn 8,5% về phía sau.',
    img: `${BASE}/bv02.jpg`,
  },
  {
    code: 'BV-03',
    title: 'Mặt cắt dọc A–A (23 m) & Mặt đứng Chính / Hậu',
    desc: 'Cốt cao độ ±0,00 / +0,10 / +3,40 / +3,75 / +6,37 / +7,05 m và chi tiết đỉnh giếng trời chống mưa tạt.',
    img: `${BASE}/bv03.jpg`,
  },
  {
    code: 'BV-04',
    title: 'Sơ đồ Điện khu 13 m & Cấp thoát nước đồng trục',
    desc: 'Tách 2 tủ điện, 12 đèn LED panel, 6 cụm ổ cắm, UPS cửa cuốn và 1 hộp gen đứng chung cho 2 phòng WC.',
    img: `${BASE}/bv04.jpg`,
  },
];

export default function ProjectNha5x23() {
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    document.title = 'Phối Cảnh 3D Thực Tế & Mặt Bằng 2D — Nhà 5×23m · VITHA CONS';
    const onKey = (e) => { if (e.key === 'Escape') setLightbox(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="p523-page">
      <header className="p523-topbar">
        <Link to="/" className="p523-brand">
          <img src={logoNew} alt="VITHA CONS" />
          <span className="p523-brand-title">Nhà 5×23m · 3D Thực tế &amp; 2D</span>
        </Link>
        <div className="p523-actions">
          <a href={`${BASE}/Bao_Cao_Phuong_An_Thiet_Ke_Nha_5x23m_VITHACONS.pdf`} target="_blank" rel="noopener noreferrer" className="p523-btn-outline p523-hide-xs">
            Tải PDF gửi khách
          </a>
          <a href={`${BASE}/viewer.html`} target="_blank" rel="noopener noreferrer" className="p523-btn-primary">
            Mở 3D Toàn màn hình
          </a>
        </div>
      </header>

      <main className="p523-main">
        <section>
          <div className="p523-hero-head">
            <div>
              <div className="p523-eyebrow">VITHA CONS · Studio 3D Chuyên Nghiệp &amp; Hồ Sơ 2D</div>
              <h1 className="p523-h1">Khu Đất 5 × 23 m — 13 m Buôn Bán + Nhà Gác Lửng 5 × 8 m + 2 m Sân Phơi</h1>
              <p className="p523-lead">
                Bấm nút "Tiếp ›" ở góc trên để chuyển lần lượt qua 12 góc phối cảnh ngoại thất &amp; nội thất cận cảnh, đổi ánh sáng Sáng / Hoàng hôn / Tối bật đèn LED, chụp ảnh góc đang xem gửi khách hoặc bật Tự quay ngay trên điện thoại.
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Trình xem tương tác 2D và 3D">
          <div className="p523-viewer-frame">
            <iframe
              src={`${BASE}/viewer.html`}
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

        <section aria-label="Tải bộ hồ sơ PDF gửi khách hàng">
          <div className="p523-sec-head">
            <div>
              <h2 className="p523-h2">Bộ 3 Hồ Sơ PDF Gửi Khách Hàng (Chuẩn VITHA CONS · Mẫu D)</h2>
              <p className="p523-sub">Đã đóng đầy đủ Logo HD, thông tin pháp nhân VITHA CONS và tối ưu gửi trực tiếp qua Zalo / in A4 – A3.</p>
            </div>
          </div>
          <div className="p523-pdf-grid">
            {CLIENT_PDFS.map((doc) => (
              <div key={doc.filename} className="p523-pdf-card">
                <span className="p523-media-code">{doc.tag}</span>
                <h3 className="p523-pdf-title">{doc.title}</h3>
                <p className="p523-media-desc">{doc.desc}</p>
                <div className="p523-pdf-actions">
                  <a href={doc.url} target="_blank" rel="noopener noreferrer" className="p523-btn-primary">
                    Xem PDF
                  </a>
                  <a href={doc.url} download={doc.filename} className="p523-btn-outline">
                    Tải về máy
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Phối cảnh siêu thực chuẩn ảnh chụp">
          <div className="p523-sec-head">
            <div>
              <h2 className="p523-h2">Phối cảnh Siêu Thực chuẩn ảnh chụp (Khớp 100% logic mặt bằng 5 × 23 m)</h2>
              <p className="p523-sub">Render ánh sáng &amp; vật liệu thực tế bám chặt khung hình học 1:1 từ bản vẽ kỹ thuật — chạm để xem lớn &amp; tải gửi khách.</p>
            </div>
          </div>
          <div className="p523-photoreal-grid">
            {PHOTOREAL_RENDERS.map((item) => (
              <button
                type="button"
                key={item.code}
                className="p523-media-card"
                onClick={() => setLightbox({ src: item.img, title: `${item.code} — ${item.title}`, filename: item.filename })}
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
              <h2 className="p523-h2">Album 12 ảnh phối cảnh 3D HD gửi khách hàng</h2>
              <p className="p523-sub">Gồm ngoại thất sáng/hoàng hôn/tối, 6 góc cận cảnh nội thất chi tiết, sân phơi và mặt cắt dọc 23 m. Chạm để xem lớn &amp; tải về máy.</p>
            </div>
          </div>
          <div className="p523-gallery">
            {RENDERS_3D.map((item) => (
              <button
                type="button"
                key={item.code}
                className="p523-media-card"
                onClick={() => setLightbox({ src: item.img, title: `${item.code} — ${item.title}`, filename: `VITHACONS_Nha5x23m_${item.code.slice(0, 2)}.jpg` })}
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
              <a href={`${BASE}/Ho_So_Ban_Ve_2D_Nha_5x23m_VITHACONS.pdf`} target="_blank" rel="noopener noreferrer" className="p523-btn-primary">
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
                onClick={() => setLightbox({ src: sheet.img, title: `${sheet.code} — ${sheet.title}`, filename: `VITHACONS_Nha5x23m_${sheet.code}.jpg` })}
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
            <div className="p523-actions">
              <a href={lightbox.src} download={lightbox.filename} className="p523-btn-primary">
                Tải ảnh gửi khách
              </a>
              <button type="button" className="p523-lightbox-close" onClick={() => setLightbox(null)}>
                Đóng
              </button>
            </div>
          </div>
          <img src={lightbox.src} alt={lightbox.title} onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
