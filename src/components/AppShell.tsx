import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, LogIn, LogOut, PiggyBank, PlusCircle, Smartphone, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/AuthContext";
import { PwaInstallDialog } from "@/components/PwaInstallDialog";
import { EXPECTED_SUPABASE_REF } from "@/lib/supabase";

interface AppShellProps {
  children: ReactNode;
  onQuickDeposit?: () => void;
  onQuickGoal?: () => void;
}

export function AppShell({ children, onQuickDeposit, onQuickGoal }: AppShellProps) {
  const { user, isConfigured, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [installOpen, setInstallOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 sm:pb-8">
      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold text-primary">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <PiggyBank className="size-4" />
            </span>
            <span>Poupa+</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setInstallOpen(true)}
              className="gap-1.5 text-muted-foreground"
            >
              <Smartphone className="size-4" />
              <span className="hidden sm:inline">Instalar</span>
            </Button>

            {user ? (
              <Button type="button" variant="outline" size="sm" onClick={handleSignOut} className="gap-1.5">
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Terminar sessão</span>
              </Button>
            ) : (
              <Button asChild size="sm" className="gap-1.5">
                <Link to="/auth">
                  <LogIn className="size-4" />
                  <span>Entrar</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {!isConfigured && (
        <div className="border-b bg-suggested px-4 py-3 text-suggested-foreground">
          <div className="mx-auto flex max-w-4xl items-start gap-2.5 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              <strong>Ligação Supabase pendente:</strong> liga o teu projeto existente{" "}
              <code className="rounded bg-background/70 px-1 py-0.5 text-xs">{EXPECTED_SUPABASE_REF}</code> em{" "}
              <strong>Project Settings → General → External Supabase → Connect</strong> para ativar contas e guardar
              dados.
            </p>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-4xl px-4 py-5 sm:py-7">{children}</main>

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 backdrop-blur sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1 px-2 py-1.5">
          <Link
            to="/"
            className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-xs font-medium ${
              pathname === "/" ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <Home className="size-5" />
            <span>Início</span>
          </Link>

          {user && onQuickDeposit ? (
            <button
              type="button"
              onClick={onQuickDeposit}
              className="flex flex-col items-center justify-center rounded-lg py-1.5 text-xs font-medium text-primary"
            >
              <PlusCircle className="size-5" />
              <span>Depositar</span>
            </button>
          ) : user && onQuickGoal ? (
            <button
              type="button"
              onClick={onQuickGoal}
              className="flex flex-col items-center justify-center rounded-lg py-1.5 text-xs font-medium text-primary"
            >
              <PlusCircle className="size-5" />
              <span>Novo objetivo</span>
            </button>
          ) : (
            <Link
              to="/auth"
              className={`flex flex-col items-center justify-center rounded-lg py-1.5 text-xs font-medium ${
                pathname === "/auth" ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <LogIn className="size-5" />
              <span>Conta</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setInstallOpen(true)}
            className="flex flex-col items-center justify-center rounded-lg py-1.5 text-xs font-medium text-muted-foreground"
          >
            <Smartphone className="size-5" />
            <span>Instalar</span>
          </button>
        </div>
      </nav>

      <PwaInstallDialog open={installOpen} onOpenChange={setInstallOpen} />
    </div>
  );
}