import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Mail, Lock, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabase } from "@/lib/supabase";

type AuthMode = "signin" | "signup" | "forgot";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Iniciar sessão — Poupa+" },
      { name: "description", content: "Inicia sessão ou cria conta gratuita no Poupa+ para gerires as tuas poupanças." },
      { property: "og:title", content: "Iniciar sessão — Poupa+" },
      { property: "og:description", content: "Inicia sessão ou cria conta gratuita no Poupa+." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      void navigate({ to: "/", replace: true });
    }
  }, [user, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const supabase = getSupabase();
    if (!supabase) {
      setErrorMessage("Liga primeiro o teu projeto Supabase em Project Settings → General → External Supabase.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage("Indica o teu endereço de email.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        if (!password) {
          setErrorMessage("Indica a tua palavra-passe.");
          return;
        }
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        toast.success("Sessão iniciada com sucesso.");
        void navigate({ to: "/", replace: true });
      } else if (mode === "signup") {
        if (password.length < 6) {
          setErrorMessage("A palavra-passe deve ter pelo menos 6 caracteres.");
          return;
        }
        if (password !== confirmPassword) {
          setErrorMessage("As palavras-passe não coincidem.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Conta criada com sucesso.");
          void navigate({ to: "/", replace: true });
        } else {
          setInfoMessage(
            "Conta criada! Verifica o teu email para confirmar o registo antes de iniciar sessão.",
          );
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setInfoMessage("Enviámos um link de recuperação para o teu email. Verifica também a pasta de spam.");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Não foi possível concluir o pedido.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md py-4 sm:py-10">
        <Card className="shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl">
              {mode === "signin"
                ? "Iniciar sessão"
                : mode === "signup"
                  ? "Criar conta Poupa+"
                  : "Recuperar palavra-passe"}
            </CardTitle>
            <CardDescription>
              {mode === "signin"
                ? "Entra na tua conta para acederes aos teus objetivos privados."
                : mode === "signup"
                  ? "Registo gratuito. Os teus objetivos ficam privados na tua conta."
                  : "Indica o teu email para receberes o link de redefinição."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@exemplo.pt"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              {mode !== "forgot" && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-password">Palavra-passe</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                    <Input
                      id="auth-password"
                      type="password"
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              )}

              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-confirm">Confirmar palavra-passe</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                    <Input
                      id="auth-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repete a palavra-passe"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              )}

              {errorMessage && (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {errorMessage}
                </p>
              )}

              {infoMessage && (
                <p role="status" className="rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">
                  {infoMessage}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={submitting || !isConfigured}>
                {submitting
                  ? "A processar..."
                  : mode === "signin"
                    ? "Entrar"
                    : mode === "signup"
                      ? "Criar conta"
                      : "Enviar link de recuperação"}
              </Button>
            </form>

            <div className="flex flex-col gap-2 border-t pt-4 text-center text-sm">
              {mode === "signin" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}
                    className="text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    Esqueci-me da palavra-passe
                  </button>
                  <p className="text-muted-foreground">
                    Ainda não tens conta?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signup");
                        setErrorMessage(null);
                        setInfoMessage(null);
                      }}
                      className="font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Criar conta
                    </button>
                  </p>
                </>
              )}

              {mode === "signup" && (
                <p className="text-muted-foreground">
                  Já tens conta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setErrorMessage(null);
                      setInfoMessage(null);
                    }}
                    className="font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    Iniciar sessão
                  </button>
                </p>
              )}

              {mode === "forgot" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 font-medium text-primary hover:underline"
                >
                  <ArrowLeft className="size-4" />
                  Voltar a iniciar sessão
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}