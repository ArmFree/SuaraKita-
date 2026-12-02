import { Link } from 'react-router-dom';
import { MousePointerClick, ShieldCheck, Eye, MapPin } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import CaraKerjaSection from '../../components/common/CaraKerjaSection';
import './CaraKerjaPublic.css';

const PRINCIPLES = [
  {
    id: 'transparent',
    title: 'Alur Terstruktur & Transparan',
    description:
      'Setiap pengaduan memiliki nomor tiket unik dan riwayat perubahan status dari Diajukan hingga Selesai.',
    Icon: Eye,
  },
  {
    id: 'regional',
    title: 'Berbasis Wilayah Kota Depok',
    description:
      'Laporan diarahkan sesuai Kecamatan dan Kelurahan lokasi kejadian agar ditangani oleh petugas wilayah yang tepat.',
    Icon: MapPin,
  },
  {
    id: 'privacy',
    title: 'Privasi Pelapor Terjaga',
    description:
      'Detail pribadi pelapor dilindungi dan tidak ditampilkan pada halaman pelacakan publik.',
    Icon: ShieldCheck,
  },
];

export default function CaraKerjaPublic() {
  return (
    <PublicLayout>
      {/* 4-Step Workflow */}
      <CaraKerjaSection showHeader />

      {/* CTA Banner */}
      <section className="sk-ck-cta-section">
        <div className="container">
          <div className="sk-ck-cta-bar">
            <span>Ingin membuat Laporan?</span>
            <Link to="/masuk" className="sk-ck-cta-btn">
              <MousePointerClick size={16} />
              <span>Klik disini untuk membuat Laporan</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Prinsip Kerja SuaraKita */}
      <section className="sk-ck-principles">
        <div className="container">
          <span className="sk-pill-navy">PRINSIP KERJA SUARAKITA</span>
          <p className="sk-ck-principles-desc">
            SuaraKita bekerja sebagai platform web layanan publik tingkat kota
            yang menghubungkan aspirasi/laporan warga secara langsung dengan
            perangkat masyarakat melalui alur terstruktur dan transparan.
          </p>

          <div className="sk-ck-principles-grid">
            {PRINCIPLES.map((item) => {
              const IconComponent = item.Icon;
              return (
                <article key={item.id} className="sk-ck-principle-card">
                  <div className="sk-ck-principle-icon">
                    <IconComponent size={20} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
