import { useState, useEffect } from 'react';
import {
  Send,
  Save,
  Upload,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2,
} from 'lucide-react';
import CitizenLayout from '../../components/layout/CitizenLayout';
import { apiRequest } from '../../api/client';
import './BuatLaporan.css';

const DRAFT_STORAGE_KEY = 'suarakita_complaint_draft_v1';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const INITIAL_FORM = {
  title: '',
  category: '',
  districtId: '',
  village: '',
  addressDetail: '',
  description: '',
};

export default function BuatLaporan() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [draftStatus, setDraftStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Load categories & Depok districts from API
  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/categories'),
      apiRequest('/regions/districts'),
    ])
      .then(([catRes, distRes]) => {
        if (!active) return;
        setCategories(catRes.data || []);
        setDistricts(distRes.data || []);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message:
              err.message ||
              'Gagal memuat daftar kategori dan wilayah dari server.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Load dependent villages from API when district changes
  useEffect(() => {
    if (!form.districtId) {
      setVillages([]);
      return;
    }
    let active = true;
    apiRequest(
      `/regions/villages?district_id=${encodeURIComponent(form.districtId)}`
    )
      .then((res) => {
        if (active) setVillages(res.data || []);
      })
      .catch(() => {
        if (active) setVillages([]);
      });
    return () => {
      active = false;
    };
  }, [form.districtId]);

  // Restore local draft buffer on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setForm((prev) => ({ ...prev, ...parsed.form }));
          setDraftStatus('Draft lokal dipulihkan');
        }
      }
    } catch {
      // Ignore malformed localStorage draft
    }
  }, []);

  // Auto-save local draft buffer (debounced)
  useEffect(() => {
    const hasContent = Object.values(form).some((v) => String(v).trim() !== '');
    if (!hasContent) return;

    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({ form, savedAt: new Date().toISOString() })
        );
        setDraftStatus('Draft tersimpan otomatis');
      } catch {
        // Ignore storage quota errors
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [form]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => {
      if (field === 'districtId') {
        return { ...prev, districtId: value, village: '' };
      }
      return { ...prev, [field]: value };
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const nextFiles = [];
    let fileError = '';

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        fileError = 'Format berkas harus JPG, PNG, WEBP, atau PDF.';
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        fileError = 'Ukuran setiap berkas maksimal 5 MB.';
        continue;
      }
      nextFiles.push({
        id: `${file.name}-${file.size}-${Date.now()}`,
        name: file.name,
        size: file.size,
        fileObj: file,
      });
    }

    setErrors((prev) => ({ ...prev, attachments: fileError || undefined }));
    if (nextFiles.length > 0) {
      setAttachments((prev) => [...prev, ...nextFiles].slice(0, 3));
    }
    e.target.value = '';
  };

  const removeAttachment = (id) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const validate = () => {
    const next = {};
    if (!form.title.trim() || form.title.trim().length < 5) {
      next.title = 'Judul laporan minimal 5 karakter.';
    }
    if (!form.category) {
      next.category = 'Pilih kategori pengaduan.';
    }
    if (!form.districtId) {
      next.districtId = 'Pilih kecamatan lokasi kejadian.';
    }
    if (!form.village) {
      next.village = 'Pilih kelurahan lokasi kejadian.';
    }
    if (!form.description.trim() || form.description.trim().length < 15) {
      next.description = 'Uraian masalah minimal 15 karakter.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitToApi = async (targetStatus) => {
    setFeedback(null);
    if (!validate()) {
      setFeedback({
        type: 'error',
        message: 'Mohon lengkapi seluruh kolom wajib sebelum melanjutkan.',
      });
      return;
    }

    const body = new FormData();
    body.append('judul', form.title.trim());
    body.append('kategori_id', form.category);
    body.append('village_id', form.village);
    if (form.addressDetail.trim()) {
      body.append('lokasi', form.addressDetail.trim());
    }
    body.append('deskripsi', form.description.trim());
    body.append('status', targetStatus);

    for (const att of attachments) {
      if (att.fileObj) {
        body.append('attachments', att.fileObj);
      }
    }

    setIsSubmitting(true);
    try {
      const res = await apiRequest('/complaints', {
        method: 'POST',
        body,
      });
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setDraftStatus('');
      setForm(INITIAL_FORM);
      setAttachments([]);
      setFeedback({
        type: targetStatus === 'Draft' ? 'info' : 'success',
        message: `${res.message} Nomor Tiket: ${res.data?.ticketNumber}`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Gagal menyimpan laporan ke server.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearDraft = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setForm(INITIAL_FORM);
    setAttachments([]);
    setErrors({});
    setDraftStatus('');
    setFeedback(null);
  };

  const formatSize = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

  return (
    <CitizenLayout>
      <section className="sk-bl-header">
        <div>
          <span className="sk-bl-eyebrow">PENGADUAN BARU</span>
          <h1 className="sk-bl-title">Buat Laporan</h1>
          <p className="sk-bl-sub">
            Ceritakan masalah dengan jelas agar petugas dapat menindaklanjuti
            lebih cepat.
          </p>
        </div>

        <div className="sk-bl-draft-bar">
          {draftStatus && (
            <span className="sk-bl-draft-pill">
              <CheckCircle2 size={14} />
              <span>{draftStatus}</span>
            </span>
          )}
          {draftStatus && (
            <button
              type="button"
              className="sk-bl-clear-btn"
              onClick={handleClearDraft}
              title="Hapus draft lokal"
            >
              <Trash2 size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </section>

      <section className="sk-bl-card">
        {feedback && (
          <div className={`sk-bl-alert ${feedback.type}`} role="alert">
            <AlertCircle size={18} />
            <span>{feedback.message}</span>
          </div>
        )}

        <form
          className="sk-bl-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitToApi('Diajukan');
          }}
          noValidate
        >
          <div className="sk-bl-grid-2">
            <div className="sk-bl-field">
              <label htmlFor="bl-title" className="sk-bl-label">
                Judul Laporan <span className="sk-required">*</span>
              </label>
              <input
                id="bl-title"
                type="text"
                className={`sk-bl-input ${errors.title ? 'is-error' : ''}`}
                placeholder="Contoh: Jalan berlubang di Jl. Margonda"
                value={form.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
              />
              {errors.title && (
                <span className="sk-bl-error">{errors.title}</span>
              )}
            </div>

            <div className="sk-bl-field">
              <label htmlFor="bl-category" className="sk-bl-label">
                Kategori Pengaduan <span className="sk-required">*</span>
              </label>
              <select
                id="bl-category"
                className={`sk-bl-select ${errors.category ? 'is-error' : ''}`}
                value={form.category}
                onChange={(e) => handleFieldChange('category', e.target.value)}
              >
                <option value="">Pilih kategori</option>
                {categories.map((cat) => (
                  <option key={cat.kategori_id} value={cat.kategori_id}>
                    {cat.nama}
                  </option>
                ))}
              </select>
              {errors.category && (
                <span className="sk-bl-error">{errors.category}</span>
              )}
            </div>
          </div>

          <div className="sk-bl-grid-2">
            <div className="sk-bl-field">
              <label htmlFor="bl-district" className="sk-bl-label">
                Kecamatan Kejadian (Depok) <span className="sk-required">*</span>
              </label>
              <select
                id="bl-district"
                className={`sk-bl-select ${
                  errors.districtId ? 'is-error' : ''
                }`}
                value={form.districtId}
                onChange={(e) =>
                  handleFieldChange('districtId', e.target.value)
                }
              >
                <option value="">Pilih Kecamatan</option>
                {districts.map((d) => (
                  <option key={d.district_id} value={d.district_id}>
                    {d.nama}
                  </option>
                ))}
              </select>
              {errors.districtId && (
                <span className="sk-bl-error">{errors.districtId}</span>
              )}
            </div>

            <div className="sk-bl-field">
              <label htmlFor="bl-village" className="sk-bl-label">
                Kelurahan Kejadian <span className="sk-required">*</span>
              </label>
              <select
                id="bl-village"
                className={`sk-bl-select ${errors.village ? 'is-error' : ''}`}
                value={form.village}
                disabled={!form.districtId}
                onChange={(e) => handleFieldChange('village', e.target.value)}
              >
                <option value="">
                  {form.districtId
                    ? 'Pilih Kelurahan'
                    : 'Pilih Kecamatan dahulu'}
                </option>
                {villages.map((v) => (
                  <option key={v.village_id} value={v.village_id}>
                    {v.nama}
                  </option>
                ))}
              </select>
              {errors.village && (
                <span className="sk-bl-error">{errors.village}</span>
              )}
            </div>
          </div>

          <div className="sk-bl-field">
            <label htmlFor="bl-address" className="sk-bl-label">
              Detail Lokasi / Patokan (Opsional)
            </label>
            <input
              id="bl-address"
              type="text"
              className="sk-bl-input"
              placeholder="Contoh: Dekat Halte Stasiun Depok Baru, RT 02/RW 05"
              value={form.addressDetail}
              onChange={(e) =>
                handleFieldChange('addressDetail', e.target.value)
              }
            />
          </div>

          <div className="sk-bl-field">
            <label htmlFor="bl-description" className="sk-bl-label">
              Uraian Masalah <span className="sk-required">*</span>
            </label>
            <textarea
              id="bl-description"
              rows={5}
              className={`sk-bl-textarea ${
                errors.description ? 'is-error' : ''
              }`}
              placeholder="Jelaskan kondisi permasalahan, waktu kejadian, dan dampaknya..."
              value={form.description}
              onChange={(e) => handleFieldChange('description', e.target.value)}
            />
            {errors.description && (
              <span className="sk-bl-error">{errors.description}</span>
            )}
          </div>

          <div className="sk-bl-field">
            <span className="sk-bl-label">
              Lampiran Foto / Dokumen (Opsional)
            </span>
            <label htmlFor="bl-files" className="sk-bl-upload-box">
              <Upload size={20} />
              <div>
                <strong>Pilih berkas lampiran</strong>
                <span>JPG, PNG, WEBP, atau PDF (Maks. 5 MB, hingga 3 berkas)</span>
              </div>
              <input
                id="bl-files"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                multiple
                onChange={handleFileChange}
                hidden
              />
            </label>
            {errors.attachments && (
              <span className="sk-bl-error">{errors.attachments}</span>
            )}

            {attachments.length > 0 && (
              <ul className="sk-bl-file-list">
                {attachments.map((file) => (
                  <li key={file.id} className="sk-bl-file-item">
                    <div className="sk-bl-file-meta">
                      <FileText size={16} />
                      <span>{file.name}</span>
                      <small>({formatSize(file.size)})</small>
                    </div>
                    <button
                      type="button"
                      className="sk-bl-file-remove"
                      aria-label={`Hapus ${file.name}`}
                      onClick={() => removeAttachment(file.id)}
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="sk-bl-actions">
            <button
              type="button"
              className="sk-bl-btn-draft"
              onClick={() => submitToApi('Draft')}
              disabled={isSubmitting}
            >
              <Save size={16} />
              <span>Simpan Draft</span>
            </button>

            <button
              type="submit"
              className="sk-bl-btn-submit"
              disabled={isSubmitting}
            >
              <Send size={16} />
              <span>{isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}</span>
            </button>
          </div>
        </form>
      </section>
    </CitizenLayout>
  );
}
