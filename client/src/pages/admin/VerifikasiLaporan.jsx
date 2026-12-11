import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  MapPin,
  User,
  Phone,
  ShieldAlert,
  Paperclip,
} from 'lucide-react';
import AdminLayout from '../../components/layout/AdminLayout';
import StatusBadge from '../../components/common/StatusBadge';
import ComplaintChatPanel from '../../components/complaints/ComplaintChatPanel';
import { useAdminRole } from '../../context/AdminRoleContext';
import { apiRequest, downloadProtectedFile } from '../../api/client';
import './AdminShared.css';
import './VerifikasiLaporan.css';

const OFFICIAL_STATUSES = [
  'Diajukan',
  'Diverifikasi',
  'Diproses',
  'Membutuhkan Informasi',
  'Selesai',
  'Ditolak',
];

function formatDateTime(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function VerifikasiLaporan() {
  const { id } = useParams();
  const { role, activeUser } = useAdminRole();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [assignedTo, setAssignedTo] = useState('');
  const [note, setNote] = useState('');
  const [checklist, setChecklist] = useState({
    lokasiJelas: true,
    deskripsiRelevan: true,
    buktiSesuai: true,
    bukanDuplikat: true,
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setAccessDenied(false);
    try {
      const res = await apiRequest(`/complaints/${id}`);
      const c = res.data;
      setComplaint(c || null);
      setHistory(c?.history || []);
      setAttachments(c?.attachments || []);
      setAssignedTo(c?.assigned_to || '');

      if (role === 'admin' && c?.district_id) {
        try {
          const offRes = await apiRequest(
            `/admin/officers?district_id=${encodeURIComponent(c.district_id)}&active_only=true`
          );
          setOfficers(offRes.data?.items || []);
        } catch {
          setOfficers([]);
        }
      }
    } catch (err) {
      if (err.status === 403) {
        setAccessDenied(true);
      } else {
        setLoadError(err.message || 'Gagal memuat detail laporan.');
      }
    } finally {
      setLoading(false);
    }
  }, [id, role]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleStatusUpdate = async (nextStatus) => {
    setFeedback(null);
    if (
      (nextStatus === 'Ditolak' || nextStatus === 'Membutuhkan Informasi') &&
      !note.trim()
    ) {
      setFeedback({
        type: 'error',
        message: `Catatan / alasan wajib diisi untuk status "${nextStatus}".`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest(`/complaints/${id}/status`, {
        method: 'PATCH',
        body: {
          status: nextStatus,
          note: note.trim() || undefined,
        },
      });
      setNote('');
      setFeedback({
        type: 'success',
        message:
          res.message ||
          `Status laporan berhasil diperbarui menjadi "${nextStatus}".`,
      });
      await loadDetail();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal memperbarui status laporan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignOfficer = async () => {
    setFeedback(null);
    if (!assignedTo) {
      setFeedback({
        type: 'error',
        message: 'Pilih petugas yang akan ditugaskan.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest(`/complaints/${id}/assign`, {
        method: 'PATCH',
        body: { officer_id: assignedTo },
      });
      setFeedback({
        type: 'success',
        message: res.message || 'Petugas berhasil ditugaskan.',
      });
      await loadDetail();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal menugaskan petugas.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="sk-vl-topbar">
        <Link to="/admin/kelola-laporan" className="sk-adm-btn-outline">
          <ArrowLeft size={15} />
          <span>Kembali ke Kelola Laporan</span>
        </Link>
      </div>

      {loading ? (
        <div className="sk-adm-card">
          <div className="sk-adm-empty">Memuat detail laporan...</div>
        </div>
      ) : accessDenied ? (
        <div className="sk-adm-restricted" role="alert">
          <ShieldAlert size={28} />
          <h2>Akses Ditolak</h2>
          <p>
            Laporan ini tidak ditugaskan kepada Anda atau berada di luar
            wilayah kewenangan Anda.
          </p>
          <Link to="/admin/kelola-laporan" className="sk-admin-restricted-btn">
            Lihat Laporan Tugas Saya
          </Link>
        </div>
      ) : loadError || !complaint ? (
        <div className="sk-adm-alert error" role="alert">
          <AlertCircle size={16} />
          <span>{loadError || 'Laporan tidak ditemukan.'}</span>
        </div>
      ) : (
        <>
          <section className="sk-adm-header">
            <div>
              <span className="sk-adm-eyebrow">
                VERIFIKASI LAPORAN - #{complaint.ticket_number}
              </span>
              <h1 className="sk-adm-title">{complaint.judul}</h1>
              <p className="sk-adm-sub">
                Dilaporkan {formatDateTime(complaint.created_at)} oleh{' '}
                {complaint.reporter_name}
              </p>
            </div>
            <StatusBadge status={complaint.status} />
          </section>

          {feedback && (
            <div className={`sk-adm-alert ${feedback.type}`} role="alert">
              {feedback.type === 'error' ? (
                <AlertCircle size={16} />
              ) : (
                <CheckCircle2 size={16} />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="sk-vl-grid">
            {/* Left Column: Detail + Decision + History */}
            <div className="sk-vl-col">
              <section className="sk-adm-card">
                <h2 className="sk-vl-card-title">Detail Pengaduan</h2>
                <div className="sk-vl-meta-list">
                  <span>
                    <MapPin size={14} /> {complaint.lokasi} ({complaint.village_name}, Kec.{' '}
                    {complaint.district_name})
                  </span>
                  <span>
                    <User size={14} /> {complaint.reporter_name}
                  </span>
                  <span>
                    <Phone size={14} /> {complaint.reporter_phone || '-'}
                  </span>
                </div>
                <p className="sk-vl-desc">{complaint.deskripsi}</p>

                {attachments.length > 0 && (
                  <div style={{ marginTop: '14px' }}>
                    <strong style={{ fontSize: '0.8125rem', display: 'block', marginBottom: '6px' }}>
                      Lampiran Bukti ({attachments.length})
                    </strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {attachments.map((att) => (
                        <button
                          key={att.lampiran_id}
                          type="button"
                          onClick={() =>
                            downloadProtectedFile(
                              `/attachments/${att.lampiran_id}`,
                              att.file_name
                            )
                          }
                          className="sk-adm-btn-outline"
                          style={{ fontSize: '0.8125rem' }}
                        >
                          <Paperclip size={13} />
                          <span>{att.file_name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section className="sk-adm-card">
                <h2 className="sk-vl-card-title">
                  {role === 'admin'
                    ? 'Verifikasi & Penugasan'
                    : 'Pembaruan Penanganan Petugas'}
                </h2>

                {role === 'admin' && (
                  <div className="sk-vl-assign-box">
                    <label htmlFor="vl-assign">
                      Tugaskan Petugas (Wilayah Kec. {complaint.district_name})
                    </label>
                    <div className="sk-vl-assign-row">
                      <select
                        id="vl-assign"
                        className="sk-adm-select"
                        value={assignedTo}
                        onChange={(e) => setAssignedTo(e.target.value)}
                      >
                        <option value="">Pilih Petugas</option>
                        {officers.map((o) => (
                          <option key={o.user_id} value={o.user_id}>
                            {o.nama} — {o.jabatan || 'Petugas Lapangan'}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="sk-adm-btn-outline"
                        disabled={submitting}
                        onClick={handleAssignOfficer}
                      >
                        Tugaskan
                      </button>
                    </div>
                  </div>
                )}

                <div className="sk-adm-field" style={{ marginBottom: '14px' }}>
                  <label htmlFor="vl-note">
                    Catatan Penanganan / Alasan (Wajib jika Minta Informasi atau
                    Tolak)
                  </label>
                  <textarea
                    id="vl-note"
                    rows={3}
                    className="sk-adm-textarea"
                    placeholder="Tulis catatan verifikasi, progres lapangan, atau alasan..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <div className="sk-vl-decision-btns">
                  <button
                    type="button"
                    className="sk-adm-btn-success"
                    disabled={submitting}
                    onClick={() => handleStatusUpdate('Diverifikasi')}
                  >
                    Terima / Verifikasi
                  </button>
                  <button
                    type="button"
                    className="sk-adm-btn-primary"
                    disabled={submitting}
                    onClick={() => handleStatusUpdate('Diproses')}
                  >
                    Proses Laporan
                  </button>
                  <button
                    type="button"
                    className="sk-adm-btn-outline"
                    disabled={submitting}
                    onClick={() => handleStatusUpdate('Membutuhkan Informasi')}
                  >
                    Minta Perbaikan
                  </button>
                  <button
                    type="button"
                    className="sk-adm-btn-primary"
                    style={{ backgroundColor: 'var(--color-navy-900)' }}
                    disabled={submitting}
                    onClick={() => handleStatusUpdate('Selesai')}
                  >
                    Tandai Selesai
                  </button>
                  <button
                    type="button"
                    className="sk-adm-btn-danger"
                    disabled={submitting}
                    onClick={() => handleStatusUpdate('Ditolak')}
                  >
                    Tolak Laporan
                  </button>
                </div>

                <div className="sk-vl-status-ref">
                  Status resmi didukung: {OFFICIAL_STATUSES.join(' · ')}
                </div>
              </section>

              <section className="sk-adm-card">
                <h2 className="sk-vl-card-title">Riwayat Perubahan Status</h2>
                <ul className="sk-vl-history">
                  {history.map((h) => (
                    <li key={h.progress_id}>
                      <div className="sk-vl-history-top">
                        <StatusBadge status={h.new_status} />
                        <span>{formatDateTime(h.created_at)}</span>
                      </div>
                      <p>{h.note || `Status diubah menjadi ${h.new_status}.`}</p>
                      <small>
                        Oleh: {h.actor_name} ({h.actor_role})
                      </small>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Right Column: Quick Checklist + Live Chat Panel */}
            <div className="sk-vl-col">
              <section className="sk-adm-card">
                <h2 className="sk-vl-card-title">Pemeriksaan Cepat</h2>
                <div className="sk-vl-checklist">
                  {[
                    { key: 'lokasiJelas', label: 'Lokasi jelas' },
                    { key: 'deskripsiRelevan', label: 'Deskripsi relevan' },
                    { key: 'buktiSesuai', label: 'Bukti foto sesuai' },
                    { key: 'bukanDuplikat', label: 'Bukan duplikasi laporan' },
                  ].map((item) => (
                    <label key={item.key} className="sk-vl-check-item">
                      <input
                        type="checkbox"
                        checked={checklist[item.key]}
                        onChange={(e) =>
                          setChecklist((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </section>

              <section className="sk-adm-card">
                <ComplaintChatPanel
                  laporanId={complaint.laporan_id}
                  currentUserId={activeUser.userId}
                  currentUserRole={role}
                />
              </section>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
