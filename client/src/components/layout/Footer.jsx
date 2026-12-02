import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="sk-footer">
      <div className="container sk-footer-grid">
        <div className="sk-footer-brand">
          <Link to="/" className="sk-footer-logo">
            SuaraKita
          </Link>
        </div>

        <div className="sk-footer-col">
          <h4>Navigasi</h4>
          <ul>
            <li>
              <Link to="/">Beranda</Link>
            </li>
            <li>
              <Link to="/lacak-laporan">Lacak Laporan</Link>
            </li>
            <li>
              <Link to="/berita">Informasi &amp; Berita</Link>
            </li>
            <li>
              <Link to="/cara-kerja">Cara Kerja</Link>
            </li>
            <li>
              <Link to="/masuk">Login</Link>
            </li>
          </ul>
        </div>

        <div className="sk-footer-col">
          <h4>Kontak Darurat</h4>
          <ul>
            <li>
              <Link to="/kontak-darurat">Polisi</Link>
            </li>
            <li>
              <Link to="/kontak-darurat">Ambulans</Link>
            </li>
            <li>
              <Link to="/kontak-darurat">Pemadam Kebakaran</Link>
            </li>
          </ul>
        </div>

        <div className="sk-footer-col">
          <h4>Kontak SuaraKita</h4>
          <ul>
            <li>
              <span>suarakita@kontak.com (Placeholder)</span>
            </li>
            <li>
              <span>suarakita.com (Placeholder)</span>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
