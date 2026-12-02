import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Plus, AlertCircle } from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ProgressStepper from '../../components/common/ProgressStepper';
import { apiRequest } from '../../api/client';
import './LacakLaporanUser.css';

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

export default function LacakLaporanUser() {
  const [searchParams] = useSearchParams();
  const initialTicket = searchParams.get('ticket') || '';

  const [ticketInput, setTicketInput] = useState(initialTicket);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const performTrack = async (ticket) => {
    const clean = ticket.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const res = await apiRequest(
        `/complaints/track/${encodeURIComponent(clean)}`
      );
      setResult(res.data);
    } catch (err) {
      setResult(null);
      setError(err.message || 'Nomor tiket tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialTicket) {
      performTrack(initialTicket);
    }
  }, [initialTicket]);

  const handleTrack = (e) => {
    e.preventDefault();
    performTrack(ticketInput);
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
    <CitizenLayout>
      <section className="sk-ll-header">
        <div>
          <span className="sk-ll-eyebrow">PELACAKAN LAPORAN</span>
          <h1 className="sk-ll-title">Pantau perkembangan Laporan</h1>
          <p className="sk-ll-sub">
            Masukkan ID laporan untuk melihat status dan progres terbaru
            disini!
          </p>
        </div>

        <Link to="/warga/buat-laporan" className="sk-ll-cta">
          <Plus size={18} />
          <span>Buat laporan</span>
        </Link>
      </section>

      <section className="sk-ll-search-section">
        <form className="sk-ll-search-bar" onSubmit={handleTrack}>
          <input
            type="text"
            value={ticketInput}
            onChange={(e) => setTicketInput(e.target.value)}
            placeholder="Masukkan ID laporan (contoh: SK-9F4K2M8X)"
            aria-label="Nomor tiket laporan"
          />
          <button
            type="submit"
            className="sk-ll-search-btn"
            disabled={loading}
          >
            <Search size={16} />
            <span>{loading ? 'Mencari...' : 'Lacak'}</span>
          </button>
        </form>
      </section>

      {!searched ? (
        <section className="sk-ll-empty">
          <p>Masukkan nomor tiket laporan Anda di atas untuk melacak status.</p>
        </section>
      ) : loading ? (
        <section className="sk-ll-empty">
          <p>Memuat status laporan...</p>
        </section>
      ) : error || !result ? (
        <section className="sk-ll-notfound" role="alert">
          <AlertCircle size={22} />
          <div>
            <h2>Nomor tiket tidak ditemukan</h2>
            <p>{error || 'Pastikan nomor tiket Anda benar.'}</p>
          </div>
        </section>
      ) : (
        <section className="sk-ll-result-card">
          <div className="sk-ll-result-top">
            <div>
              <h2 className="sk-ll-ticket-heading">
                ID Laporan : {result.ticketNumber}
              </h2>
              <p className="sk-ll-ticket-date">
                Dibuat pada: {formatDateTime(result.createdAt)}
              </p>
            </div>
            <StatusBadge status={result.status} />
          </div>

          <ProgressStepper
            currentStatus={result.status}
            stepDates={stepDates}
          />

          <div className="sk-ll-timeline-wrap">
            <h3>Riwayat Aktivitas</h3>
            <ul className="sk-ll-timeline">
              {result.timeline.map((item) => (
                <li key={item.id} className="sk-ll-timeline-item">
                  <span className="sk-ll-dot" aria-hidden="true" />
                  <p>
                    <strong>{formatDateTime(item.createdAt)}</strong> -{' '}
                    {item.note}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </CitizenLayout>
  );
}
