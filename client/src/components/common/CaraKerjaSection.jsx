import { SquarePen, ShieldCheck, Users } from 'lucide-react';
import './CaraKerjaSection.css';

const STEPS = [
  {
    id: 1,
    title: 'Membuat Laporan',
    description:
      'Sampaikan permasalahan, lengkapi data, foto, dan lokasi kejadian.',
    Icon: SquarePen,
    variant: 'blue',
  },
  {
    id: 2,
    title: 'Verifikasi Laporan',
    description:
      'Petugas akan memeriksa kelengkapan dan memvalidasi laporan.',
    Icon: ShieldCheck,
    variant: 'blue-solid',
  },
  {
    id: 3,
    title: 'Penanganan',
    description: 'Laporan diteruskan kepada Petugas untuk ditindaklanjuti.',
    Icon: Users,
    variant: 'blue',
  },
  {
    id: 4,
    title: 'Selesai',
    description: 'Dapatkan informasi penanganan dan status akhir laporan',
    Icon: ShieldCheck,
    variant: 'green',
  },
];

export default function CaraKerjaSection({ showHeader = true, id }) {
  return (
    <section id={id} className="sk-workflow-section">
      <div className="container">
        {showHeader && (
          <div className="sk-workflow-header">
            <span className="sk-pill-navy">CARA KERJA SUARAKITA</span>
            <h2 className="sk-workflow-title">Mudah Melapor, Cepat Direspon.</h2>
            <p className="sk-workflow-subtitle">
              Ikuti empat langkah sederhana untuk menyampaikan laporan dan
              memantau proses penanganannya bersama SuaraKita.
            </p>
          </div>
        )}

        <div className="sk-workflow-grid">
          {STEPS.map((step, index) => {
            const IconComponent = step.Icon;
            const isLast = index === STEPS.length - 1;
            const connectorClass =
              index === 2 ? 'sk-step-connector green' : 'sk-step-connector blue';

            return (
              <div key={step.id} className="sk-step-wrapper">
                <article
                  className={`sk-step-card ${
                    step.variant === 'green' ? 'is-final' : ''
                  }`}
                >
                  <div className={`sk-step-icon ${step.variant}`}>
                    <IconComponent size={22} />
                  </div>
                  <h3 className="sk-step-title">{step.title}</h3>
                  <p className="sk-step-desc">{step.description}</p>
                </article>
                {!isLast && <div className={connectorClass} aria-hidden="true" />}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
