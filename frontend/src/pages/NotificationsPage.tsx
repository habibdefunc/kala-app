import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Flame, ShieldCheck, Trash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/utils/date';
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/features/hooks/useNotifications';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { StateView } from '@/components/common/StateView';
import type { NotificationItem, NotificationType } from '@/features/types/notification.types';

function NotificationIcon({ type }: { type: NotificationType }) {
  if (type === 'streak_milestone') {
    return <Flame className="h-4 w-4 shrink-0 text-[var(--kala-accent)]" aria-hidden="true" />;
  }
  if (type === 'system') {
    return (
      <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--kala-text-muted)]" aria-hidden="true" />
    );
  }
  return <Bell className="h-4 w-4 shrink-0 text-[var(--kala-accent)]" aria-hidden="true" />;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const listQuery = useNotifications({ unread_only: unreadOnly || undefined, page: 1, size: 30 });
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  const items = listQuery.data?.data ?? [];
  const hasUnread = items.some((n) => !n.is_read);

  const handleOpenItem = (item: NotificationItem) => {
    if (!item.is_read) {
      markReadMutation.mutate(item.id);
    }
    if (item.action_url) {
      navigate(item.action_url);
    }
  };

  return (
    <AppShell title="Notifikasi">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--kala-text)] sm:text-2xl">
              Notifikasi
            </h1>
            <p className="mt-0.5 text-sm text-[var(--kala-text-muted)]">
              Pencapaian streak, pengingat lembut, dan info keamanan akun.
            </p>
          </div>
          {hasUnread ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              loading={markAllMutation.isPending}
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Tandai semua dibaca</span>
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-2" role="tablist" aria-label="Filter notifikasi">
          <button
            type="button"
            role="tab"
            aria-selected={!unreadOnly}
            onClick={() => setUnreadOnly(false)}
            className={cn(
              'min-h-[44px] rounded-lg border px-3.5 text-xs font-medium transition-colors',
              !unreadOnly
                ? 'border-[var(--kala-accent)] bg-[var(--kala-accent-soft)] text-[var(--kala-text)]'
                : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text-muted)] hover:text-[var(--kala-text)]',
            )}
          >
            Semua
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={unreadOnly}
            onClick={() => setUnreadOnly(true)}
            className={cn(
              'min-h-[44px] rounded-lg border px-3.5 text-xs font-medium transition-colors',
              unreadOnly
                ? 'border-[var(--kala-accent)] bg-[var(--kala-accent-soft)] text-[var(--kala-text)]'
                : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text-muted)] hover:text-[var(--kala-text)]',
            )}
          >
            Belum dibaca
          </button>
        </div>

        {listQuery.isLoading ? (
          <StateView kind="loading" title="Memuat notifikasi..." />
        ) : listQuery.isError ? (
          <StateView
            kind="error"
            title="Gagal memuat notifikasi"
            description={listQuery.error?.message}
            actionLabel="Coba lagi"
            onAction={() => listQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <StateView
            kind="empty"
            title={unreadOnly ? 'Tidak ada notifikasi belum dibaca' : 'Belum ada notifikasi'}
            description={
              unreadOnly
                ? 'Semua pemberitahuan sudah kamu baca.'
                : 'Pencapaian streak, pengingat harian, dan info keamanan akun akan muncul di sini.'
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li
                key={item.id}
                className={cn(
                  'flex items-start gap-2 rounded-xl border p-3.5 transition-colors',
                  item.is_read
                    ? 'border-[var(--kala-border)] bg-[var(--kala-elevated)]'
                    : 'border-[var(--kala-accent)] bg-[var(--kala-accent-soft)]/50',
                )}
              >
                <button
                  type="button"
                  onClick={() => handleOpenItem(item)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <span className="mt-0.5 flex items-center gap-1.5">
                    {!item.is_read ? (
                      <span
                        className="h-2 w-2 rounded-full bg-[var(--kala-accent)]"
                        aria-label="Belum dibaca"
                      />
                    ) : null}
                    <NotificationIcon type={item.type} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-[var(--kala-text)]">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-[var(--kala-text-muted)]">
                      {item.message}
                    </span>
                    <span className="mt-1.5 block text-[11px] text-[var(--kala-text-muted)]">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(item.id)}
                  aria-label={`Hapus notifikasi ${item.title}`}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--kala-text-muted)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
