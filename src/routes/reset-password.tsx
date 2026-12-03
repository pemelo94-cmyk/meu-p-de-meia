import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Lock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir palavra-passe — Poupa+" },
      { name: "description", content: "Define uma nova palavra-passe para a tua conta Poupa+." },
      { property: "og:title", content: "Redefinir palavra-passe — Poupa+" },
      { property: "og:description", content: "Define uma nova palavra-passe para a tua conta Poupa+." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [isRecovery, setIsRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;
    if (hash.includes("type=recovery") || search.includes("type=recovery")) {
      setIsRecovery(true);
    }
    const supabase = getSupabase();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const supabase = getSupabase();
    if (!supabase) {
      setErrorMessage("A ligação ao Supabase ainda não está configurada.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("A nova palavra-passe deve ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setErrorMessage("As palavras-passe não coincidem.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Palavra-passe atualizada com sucesso.");
      void navigate({ to: "/", replace: true });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Não foi possível atualizar a palavra-passe.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md py-4 sm:py-10">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">Nova palavra-passe</CardTitle>
            <CardDescription>
              {isRecovery
                ? "Escolhe uma nova palavra-passe para a tua conta."
                : "Abre esta página a partir do link de recuperação enviado para o teu email."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-password">Nova palavra-passe</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-confirm">Confirmar nova palavra-passe</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                  <Input
                    id="reset-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repete a palavra-passe"
                    className="pl-9"
                    required
                  />
                </div>
              </div>

              {errorMessage && (
                <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {errorMessage}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "A atualizar..." : "Guardar nova palavra-passe"}
              </Button>
            </form>

            <div className="border-t pt-4 text-center text-sm">
              <Link to="/auth" className="font-medium text-primary hover:underline">
                Voltar a iniciar sessão
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}