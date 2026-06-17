import { useState, useRef, useEffect } from "react";
import { Bell, Check, Trash2, CheckCircle2 } from "lucide-react";
import { useNotifications } from "@/contexts/NotificationContext";
import { cn } from "@/lib/utils";

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/80 opacity-75" />
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 origin-top-right rounded-xl border border-border/60 bg-background shadow-lg outline-none animate-in fade-in zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:zoom-out-95">
          <div className="flex items-center justify-between border-b border-border/40 px-4 py-3">
            <h3 className="text-[13px] font-semibold">Notifications</h3>
            <div className="flex gap-2">
              <button
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
                className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-secondary disabled:opacity-50"
              >
                <Check className="h-3 w-3" /> Mark all read
              </button>
            </div>
          </div>
          <div className="max-h-[300px] overflow-y-auto p-1">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-[12px] text-muted-foreground">
                No notifications
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={cn(
                    "relative flex gap-3 rounded-lg p-3 transition-colors hover:bg-secondary/50",
                    !notif.read && "bg-secondary/30"
                  )}
                  onClick={() => !notif.read && markAsRead(notif.id)}
                >
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-foreground">{notif.title}</p>
                    {notif.message && (
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{notif.message}</p>
                    )}
                    <p className="mt-1.5 text-[9px] text-muted-foreground">
                      {new Date(notif.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  {!notif.read && (
                    <span className="absolute right-3 top-4 h-2 w-2 rounded-full bg-primary" />
                  )}
                </div>
              ))
            )}
          </div>
          {notifications.length > 0 && (
            <div className="border-t border-border/40 p-1">
              <button
                onClick={clearAll}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg p-2 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Trash2 className="h-3 w-3" /> Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
