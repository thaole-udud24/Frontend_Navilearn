import { useNavigate } from 'react-router-dom';
import { PATHS } from '@/routes/paths';

// Routes "login" / "register" straight to the real auth page instead of a page-local fake modal.
export function useAuthNavigate() {
  const navigate = useNavigate();
  return (mode: 'login' | 'register') => navigate(`${PATHS.login}?mode=${mode}`);
}
