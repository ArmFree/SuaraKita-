import { useState } from 'react';
import { Search, AlertCircle, Lock } from 'lucide-react';
import PublicLayout from '../../components/layout/PublicLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressStepper from '../../components/common/ProgressStepper';
import CaraKerjaSection from '../../components/common/CaraKerjaSection';
import { apiRequest } from '../../api/client';
import './LacakLaporanPublic.css';

function formatDateTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LacakLaporanPublic() {
  const [ticketInput, setTicketInput] = useState('');
  const [searchedTicket, setSearchedTicket] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = ticketInput.trim().toUpperCase();
    if (!clean) return;
    setSearchedTicket(clean);
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(
        `/complaints/track/${encodeURIComponent(clean)}`
      );
      setResult(res.data || null);
    } catch (err) {
      setResult(null);
      setError(
        err.message ||
          `ID laporan ${clean} tidak ditemukan. Pastikan nomor tiket Anda benar.`
      );
    } finally {
      setLoading(false);
    }
  };

  const stepDates = {};
  if (result?.timeline) {
    for (const item of result.timeline) {
      if (!stepDates[item.status]) {
        stepDates[item.status] = formatDateTime(item.createdAt);
      }
    }
  }

  return (
    <PublicLayout>
      <section className="sk-pub-track-hero">
        <div className="container sk-pub-track-inner">
          <span className="sk-pub-eyebrow">PELACAKAN LAPORAN</span>
          <h1 className="sk-pub-track-title">
            Pantau perkembangan laporan Anda
          </h1>
          <p className="sk-pub-track-sub">
            Masukkan ID laporan untuk melihat status dan progres terbaru tanpa
            membuka dashboard
          </p>

          <form className="sk-pub-search-bar" onSubmit={handleSubmit}>
            <input
              type="text"
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value)}
              placeholder="Contoh: SK-9F4K2M8X"
              aria-label="Masukkan nomor tiket laporan"
            />
            <button
              type="submit"
              className="sk-pub-search-btn"
              disabled={loading}
            >
              <Search size={16} />
              <span>{loading ? 'Mencari...' : 'Lacak'}</span>
            </button>
          </form>
        </div>
      </section>

      {!searchedTicket ? (
        <CaraKerjaSection showHeader={false} />
      ) : loading ? (
        <section className="container sk-pub-result-wrap">
          <div className="sk-pub-result-card">
            <p style={{ color: '#64748b' }}>Mencari data laporan...</p>
          </div>
        </section>
      ) : !result ? (
        <section className="container sk-pub-result-wrap">
          <div className="sk-pub-notfound" role="alert">
            <AlertCircle size={22} />
            <div>
              <h2>Nomor tiket tidak ditemukan</h2>
              <p>
                {error || (
                  <>
                    ID laporan <strong>{searchedTicket}</strong> tidak
                    ditemukan. Pastikan nomor tiket Anda benar.
                  </>
                )}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="container sk-pub-result-wrap">
          <div className="sk-pub-result-card">
            <div className="sk-pub-result-top">
              <div>
                <h2 className="sk-pub-ticket-id">
                  ID Laporan : {result.ticketNumber}
                </h2>
                <p className="sk-pub-ticket-date">
                  Dibuat pada: {formatDateTime(result.createdAt)}
                </p>
              </div>
              <StatusBadge status={result.status} />
            </div>

            <div className="sk-pub-privacy-note">
              <Lock size={14} />
              <span>
                Untuk menjaga privasi pelapor, halaman publik hanya menampilkan
                status umum dan lini masa yang dianonimkan.
              </span>
            </div>

            <ProgressStepper
              currentStatus={result.status}
              stepDates={stepDates}
            />

            <div className="sk-pub-timeline-wrap">
              <h3>Riwayat Aktivitas</h3>
              <ul className="sk-pub-timeline">
                {(result.timeline || []).map((item, idx) => (
                  <li key={item.id || idx} className="sk-pub-timeline-item">
                    <span className="sk-pub-dot" aria-hidden="true" />
                    <p>
                      <strong>{formatDateTime(item.createdAt)}</strong> -{' '}
                      {item.note || `Status: ${item.status}`}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </PublicLayout>
  );
}
