import PDFDocument from 'pdfkit';
import {
  fetchComplaintStatistics,
  fetchActionQueue,
  fetchExportableComplaints,
  sanitizeCsvCell,
} from '../services/statsService.js';

export async function getAdminDashboard(req, res, next) {
  try {
    const [stats, actionQueue] = await Promise.all([
      fetchComplaintStatistics(req.user, req.query),
      fetchActionQueue(req.user, 10),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...stats,
        actionQueue,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminStatistics(req, res, next) {
  try {
    const stats = await fetchComplaintStatistics(req.user, req.query);
    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    return next(err);
  }
}

export async function exportComplaintsCsv(req, res, next) {
  try {
    const { rows } = await fetchExportableComplaints(req.user, req.query);

    const headers = [
      'No Tiket',
      'Judul',
      'Kategori',
      'Kecamatan',
      'Kelurahan',
      'Lokasi Detail',
      'Pelapor',
      'Petugas',
      'Status',
      'Tanggal Masuk',
      'Terakhir Diperbarui',
    ];

    const lines = [
      headers.map(sanitizeCsvCell).join(','),
      ...rows.map((r) =>
        [
          r.ticket_number,
          r.judul,
          r.category_name,
          r.district_name,
          r.village_name,
          r.lokasi || '-',
          r.reporter_name,
          r.assigned_officer_name || '-',
          r.status,
          new Date(r.created_at).toISOString(),
          new Date(r.updated_at).toISOString(),
        ]
          .map(sanitizeCsvCell)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="suarakita-laporan-pengaduan.csv"'
    );
    return res.status(200).send(`\uFEFF${lines.join('\n')}`);
  } catch (err) {
    return next(err);
  }
}

export async function exportStatisticsPdf(req, res, next) {
  try {
    const { summary, categoryBreakdown, appliedFilters } =
      await fetchComplaintStatistics(req.user, req.query);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="suarakita-laporan-statistik.pdf"'
    );

    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    doc.pipe(res);

    doc
      .fontSize(18)
      .fillColor('#0f2942')
      .text('SuaraKita! — Laporan Statistik Pengaduan Kota Depok');
    doc.moveDown(0.3);
    doc
      .fontSize(10)
      .fillColor('#475569')
      .text(`Dicetak oleh: ${req.user.nama} (${req.user.role.toUpperCase()})`)
      .text(`Tanggal cetak: ${new Date().toLocaleString('id-ID')}`)
      .text(
        `Filter: Status=${appliedFilters.status}, Periode=${appliedFilters.startDate || 'Awal'} s/d ${appliedFilters.endDate || 'Sekarang'}`
      );

    doc.moveDown(1);
    doc.fontSize(13).fillColor('#0f2942').text('Ringkasan Pengaduan');
    doc.moveDown(0.4);

    const summaryLines = [
      `Total Laporan: ${summary.total}`,
      `Menunggu Verifikasi (Diajukan): ${summary.pending_verification}`,
      `Diverifikasi: ${summary.verified}`,
      `Dalam Proses (Diproses): ${summary.in_progress}`,
      `Membutuhkan Informasi: ${summary.needs_info}`,
      `Selesai: ${summary.completed}`,
      `Ditolak: ${summary.rejected}`,
      `Tingkat Penyelesaian: ${summary.completion_rate}%`,
      `Rata-Rata Waktu Penyelesaian: ${summary.avg_resolution_hours} jam`,
    ];

    doc.fontSize(11).fillColor('#1e293b');
    for (const line of summaryLines) {
      doc.text(`• ${line}`);
    }

    doc.moveDown(1);
    doc.fontSize(13).fillColor('#0f2942').text('Distribusi per Kategori');
    doc.moveDown(0.4);

    doc.fontSize(11).fillColor('#1e293b');
    if (categoryBreakdown.length === 0) {
      doc.text('Belum ada data pengaduan pada filter yang dipilih.');
    } else {
      for (const cat of categoryBreakdown) {
        const pct =
          summary.total > 0 ? Math.round((cat.total / summary.total) * 100) : 0;
        doc.text(`• ${cat.category_name}: ${cat.total} laporan (${pct}%)`);
      }
    }

    doc.end();
  } catch (err) {
    return next(err);
  }
}
