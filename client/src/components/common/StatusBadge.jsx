import './StatusBadge.css';

const STATUS_META = {
  Draft: { label: 'Draft', tone: 'neutral' },
  Diajukan: { label: 'Menunggu Verifikasi', tone: 'amber' },
  Diverifikasi: { label: 'Diverifikasi', tone: 'indigo' },
  Diproses: { label: 'Dalam Proses', tone: 'blue' },
  Selesai: { label: 'Selesai', tone: 'green' },
  Ditolak: { label: 'Ditolak', tone: 'red' },
  'Membutuhkan Informasi': {
    label: 'Membutuhkan Informasi',
    tone: 'orange',
  },
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, tone: 'neutral' };
  return <span className={`sk-status-badge ${meta.tone}`}>{meta.label}</span>;
}
