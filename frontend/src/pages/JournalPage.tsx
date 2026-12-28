import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { buildNoteDatePath, buildSearchPath, ROUTES } from '@/config/routes';
import { getTodayDateString, isValidDateString, shiftDateKey } from '@/utils/date';
import { useProfile } from '@/features/hooks/useAuth';
import { AppShell } from '@/components/layout/AppShell';
import { NoteEditor } from '@/features/components/NoteEditor';

export function JournalPage() {
  const { date: paramDate } = useParams<{ date: string }>();
  const navigate = useNavigate();

  const today = getTodayDateString();
  const activeDate = isValidDateString(paramDate) ? paramDate : today;

  useProfile();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        navigate(ROUTES.SEARCH);
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        navigate(buildNoteDatePath(shiftDateKey(activeDate, -1)));
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        navigate(buildNoteDatePath(shiftDateKey(activeDate, 1)));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDate, navigate]);

  const goToDate = (dateKey: string) => {
    if (dateKey === today) {
      navigate(ROUTES.HOME);
    } else {
      navigate(buildNoteDatePath(dateKey));
    }
  };

  return (
    <AppShell>
      <NoteEditor
        dateKey={activeDate}
        onChangeDate={goToDate}
        onSelectTag={(tag) => navigate(buildSearchPath({ tag }))}
      />
    </AppShell>
  );
}
