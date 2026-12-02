import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: '#64748b',
          fontSize: '0.95rem',
        }}
      >
        Memverifikasi sesi...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/masuk" replace state={{ from: location }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback = user.role === 'warga' ? '/warga/dashboard' : '/admin/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
