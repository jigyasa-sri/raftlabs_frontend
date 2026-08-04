import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LogOut,
  Moon,
  Receipt,
  ShoppingCart,
  Soup,
  Sun,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CartSheet } from "@/components/CartSheet";
import { useLogout } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { selectIsAuthenticated, useAuthStore } from "@/stores/authStore";
import { selectItemCount, useCartStore } from "@/stores/cartStore";
import type { StreamStatus } from "@/hooks/useOrderStream";

interface NavbarProps {
  streamStatus: StreamStatus;
}

export function Navbar({ streamStatus }: NavbarProps) {
  const [cartOpen, setCartOpen] = useState(false);
  const navigate = useNavigate();
  const logout = useLogout();
  const { theme, toggleTheme } = useTheme();

  const itemCount = useCartStore(selectItemCount);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore(selectIsAuthenticated);

  async function handleLogout() {
    await logout();
    void navigate("/menu");
  }

  return (
    <header className="bg-background/85 sticky top-0 z-40 border-b backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Link
          to="/menu"
          className="flex items-center gap-2 font-semibold tracking-tight"
        >
          <span className="bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg">
            <Soup className="size-4.5" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline">RaftFood</span>
        </Link>

        <nav className="ml-2 flex items-center gap-1" aria-label="Main">
          <NavItem to="/menu">Menu</NavItem>
          {isAuthenticated && <NavItem to="/orders">Orders</NavItem>}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          {/* Only meaningful once signed in — realtime requires auth. */}
          {isAuthenticated && <StreamIndicator status={streamStatus} />}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="relative"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
          >
            <ShoppingCart className="size-4" />
            {itemCount > 0 && (
              <Badge className="absolute -right-1 -top-1 size-5 justify-center rounded-full p-0 text-[10px] tabular-nums">
                {itemCount > 99 ? "99+" : itemCount}
              </Badge>
            )}
          </Button>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-1.5">
              <span
                className="bg-secondary text-secondary-foreground hidden size-8 place-items-center rounded-full text-xs font-semibold sm:grid"
                title={`${user.fullName} · ${user.email}`}
              >
                {initials(user.fullName)}
              </span>
              {user.role === "ADMIN" && (
                <Badge variant="outline" className="hidden md:inline-flex">
                  Admin
                </Badge>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => void handleLogout()}
                aria-label="Sign out"
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Button asChild variant="ghost" size="sm">
                <Link to="/login">
                  <User className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign in</span>
                </Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/register">Create account</Link>
              </Button>
            </div>
          )}
        </div>
      </div>

      <CartSheet open={cartOpen} onOpenChange={setCartOpen} />
    </header>
  );
}

function NavItem({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
          isActive
            ? "bg-secondary text-secondary-foreground"
            : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
        )
      }
    >
      {children}
    </NavLink>
  );
}

/**
 * Connection indicator. Worth showing because the whole tracking experience
 * depends on the socket: if it drops, the user should know their status may be
 * stale rather than assuming the kitchen has stalled.
 */
function StreamIndicator({ status }: { status: StreamStatus }) {
  if (status === "unauthenticated") return null;

  const config = {
    live: { dot: "bg-success", label: "Live updates on", pulse: true },
    connecting: {
      dot: "bg-status-received",
      label: "Connecting…",
      pulse: true,
    },
    offline: {
      dot: "bg-destructive",
      label: "Reconnecting — updates paused",
      pulse: false,
    },
  }[status];

  return (
    <span
      className="text-muted-foreground mr-1 hidden items-center gap-1.5 text-xs md:inline-flex"
      title={config.label}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          config.dot,
          config.pulse && "animate-pulse-soft",
        )}
      />
      <span className="sr-only">{config.label}</span>
      <Receipt className="size-3.5" aria-hidden="true" />
      <span aria-hidden="true">
        {status === "live" ? "Live" : status === "connecting" ? "…" : "Offline"}
      </span>
    </span>
  );
}
