import { useState, useEffect } from 'react';
import { Phone, Copy, Check, AlertTriangle, ShieldAlert } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import { apiRequest } from '../../api/client';
import './KontakDaruratPublic.css';

export default function KontakDaruratPublic() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/emergency-contacts')
      .then((res) => {
        if (active) setContacts(res.data || []);
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Gagal memuat daftar kontak darurat.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = (id, phone) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(phone).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <PublicLayout>
      <section className="sk-emg-hero">
        <div className="container sk-emg-hero-inner">
          <span className="sk-emg-eyebrow">LAYANAN DARURAT KOTA DEPOK</span>
          <h1 className="sk-emg-title">Direktori Kontak Darurat</h1>
          <p className="sk-emg-sub">
            Daftar nomor layanan darurat dan instansi terkait yang telah
            diverifikasi untuk warga Kota Depok.
          </p>
        </div>
      </section>

      <div className="container sk-emg-main">
        {/* Official Emergency Disclaimer (SRS EMG-05 & Safety 6.4) */}
        <div className="sk-emg-disclaimer" role="note">
          <AlertTriangle size={20} />
          <div>
            <strong>Pemberitahuan Penting:</strong> SuaraKita! bukan pengganti
            layanan darurat resmi. Untuk kejadian yang mengancam keselamatan
            jiwa secara langsung, segera hubungi layanan darurat resmi setempat
            dan verifikasi informasi sesuai kondisi lokasi Anda.
          </div>
        </div>

        {error && (
          <div className="sk-emg-empty" role="alert" style={{ color: '#b91c1c' }}>
            {error}
          </div>
        )}

        {!error && loading ? (
          <div className="sk-emg-empty">Memuat kontak darurat terverifikasi...</div>
        ) : !error && contacts.length === 0 ? (
          <div className="sk-emg-empty">
            <ShieldAlert size={28} />
            <p>
              Belum ada kontak darurat terverifikasi yang dipublikasikan oleh
              Admin wilayah.
            </p>
          </div>
        ) : !error ? (
          <section className="sk-emg-grid">
            {contacts.map((item) => (
              <article key={item.kontak_id} className="sk-emg-card">
                <div className="sk-emg-card-top">
                  <span className="sk-emg-badge">{item.kategori}</span>
                  <span className="sk-emg-region">
                    {item.village_name
                      ? `${item.village_name}, Kec. ${item.district_name}`
                      : 'Kota Depok'}
                  </span>
                </div>

                <h2>{item.nama}</h2>
                {item.deskripsi && (
                  <p className="sk-emg-desc">{item.deskripsi}</p>
                )}

                <div className="sk-emg-phone">{item.nomor_telepon}</div>

                <div className="sk-emg-actions">
                  <button
                    type="button"
                    className="sk-emg-btn-outline"
                    onClick={() => handleCopy(item.kontak_id, item.nomor_telepon)}
                  >
                    {copiedId === item.kontak_id ? (
                      <Check size={15} />
                    ) : (
                      <Copy size={15} />
                    )}
                    <span>
                      {copiedId === item.kontak_id ? 'Disalin' : 'Salin Nomor'}
                    </span>
                  </button>

                  <a
                    href={`tel:${item.nomor_telepon.replace(/[^0-9+]/g, '')}`}
                    className="sk-emg-btn-call"
                  >
                    <Phone size={15} />
                    <span>Panggil</span>
                  </a>
                </div>
              </article>
            ))}
          </section>
        ) : null}
      </div>
    </PublicLayout>
  );
}
