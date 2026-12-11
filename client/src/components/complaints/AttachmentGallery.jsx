import { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  ImageOff,
  ZoomIn,
  X,
} from 'lucide-react';
import {
  downloadProtectedFile,
  fetchProtectedBlobUrl,
} from '../../api/client';
import './AttachmentGallery.css';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif)$/i;

function isImageAttachment(att) {
  const mime = (att?.mime_type || '').toLowerCase();
  if (IMAGE_MIME_TYPES.has(mime)) return true;
  return IMAGE_EXT_RE.test(att?.file_name || '');
}

function AuthenticatedImageCard({ attachment, onOpenLightbox }) {
  const [blobUrl, setBlobUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let createdUrl = '';

    setLoading(true);
    setErrorMsg('');
    setBlobUrl('');

    fetchProtectedBlobUrl(
      `/attachments/${attachment.lampiran_id}`,
      controller.signal
    )
      .then((url) => {
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.status === 401 || err.status === 403) {
          setErrorMsg('Akses gambar ditolak.');
        } else if (err.status === 404) {
          setErrorMsg('Berkas gambar tidak ditemukan di server.');
        } else {
          setErrorMsg(err.message || 'Gagal memuat pratinjau gambar.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [attachment.lampiran_id]);

  return (
    <div className="sk-att-card">
      {loading ? (
        <div className="sk-att-placeholder">Memuat gambar...</div>
      ) : errorMsg || !blobUrl ? (
        <div className="sk-att-fallback" role="status">
          <ImageOff size={22} />
          <span>{errorMsg || 'Gambar tidak dapat ditampilkan.'}</span>
        </div>
      ) : (
        <button
          type="button"
          className="sk-att-img-btn"
          onClick={() => onOpenLightbox({ attachment, blobUrl })}
          title={`Perbesar ${attachment.file_name}`}
        >
          <img
            src={blobUrl}
            alt={attachment.file_name}
            className="sk-att-img"
          />
          <span className="sk-att-zoom-hint" aria-hidden="true">
            <ZoomIn size={14} />
          </span>
        </button>
      )}

      <div className="sk-att-footer">
        <span className="sk-att-filename" title={attachment.file_name}>
          {attachment.file_name}
        </span>
      </div>
    </div>
  );
}

export default function AttachmentGallery({ attachments = [] }) {
  const [lightbox, setLightbox] = useState(null);
  const [downloadError, setDownloadError] = useState('');

  if (!attachments || attachments.length === 0) {
    return null;
  }

  const handleDownload = async (att) => {
    setDownloadError('');
    try {
      await downloadProtectedFile(`/attachments/${att.lampiran_id}`, att.file_name);
    } catch (err) {
      setDownloadError(err.message || 'Gagal mengunduh berkas.');
    }
  };

  return (
    <div className="sk-att-section">
      <div className="sk-att-grid">
        {attachments.map((att) =>
          isImageAttachment(att) ? (
            <AuthenticatedImageCard
              key={att.lampiran_id}
              attachment={att}
              onOpenLightbox={setLightbox}
            />
          ) : (
            <div key={att.lampiran_id} className="sk-att-doc-card">
              <button
                type="button"
                className="sk-att-doc-btn"
                onClick={() => handleDownload(att)}
              >
                <FileText size={20} />
                <span className="sk-att-filename" title={att.file_name}>
                  {att.file_name}
                </span>
                <Download size={15} />
              </button>
            </div>
          )
        )}
      </div>

      {downloadError && (
        <p className="sk-att-error-msg" role="alert">
          {downloadError}
        </p>
      )}

      {lightbox && (
        <div
          className="sk-att-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${lightbox.attachment.file_name}`}
          onClick={() => setLightbox(null)}
        >
          <div
            className="sk-att-lightbox"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sk-att-lightbox-head">
              <span title={lightbox.attachment.file_name}>
                {lightbox.attachment.file_name}
              </span>
              <div className="sk-att-lightbox-actions">
                <button
                  type="button"
                  className="sk-att-lightbox-dl"
                  onClick={() => handleDownload(lightbox.attachment)}
                >
                  <Download size={14} />
                  <span>Unduh</span>
                </button>
                <button
                  type="button"
                  className="sk-att-lightbox-close"
                  aria-label="Tutup pratinjau"
                  onClick={() => setLightbox(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="sk-att-lightbox-body">
              <img
                src={lightbox.blobUrl}
                alt={lightbox.attachment.file_name}
                className="sk-att-lightbox-img"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
