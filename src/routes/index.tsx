import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  Calendar,
  PiggyBank,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { GoalFormDialog } from "@/components/GoalFormDialog";
import { DepositFormDialog } from "@/components/DepositFormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  CHALLENGE_LABELS,
  FREQUENCY_LABELS,
  computeGoalProgress,
  formatDatePT,
  formatEUR,
  type PoupaDeposit,
} from "@/lib/poupa";
import {
  createDeposit,
  createGoal,
  fetchDeposits,
  fetchGoals,
  type DepositInput,
  type GoalInput,
} from "@/lib/poupa-queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Poupa+ — Os teus objetivos de poupança" },
      {
        name: "description",
        content: "Acompanha o total poupado, objetivos ativos, depósitos flexíveis e o desafio das 52 semanas.",
      },
      { property: "og:title", content: "Poupa+ — Os teus objetivos de poupança" },
      {
        property: "og:description",
        content: "Acompanha o total poupado, objetivos ativos, depósitos flexíveis e o desafio das 52 semanas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [depositDialogOpen, setDepositDialogOpen] = useState(false);

  const goalsQuery = useQuery({
    queryKey: ["poupa_goals", user?.id],
    queryFn: fetchGoals,
    enabled: Boolean(user),
  });

  const depositsQuery = useQuery({
    queryKey: ["poupa_deposits", user?.id],
    queryFn: () => fetchDeposits(),
    enabled: Boolean(user),
  });

  const createGoalMutation = useMutation({
    mutationFn: (input: GoalInput) => createGoal(user!.id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["poupa_goals"] });
      setGoalDialogOpen(false);
      toast.success("Objetivo criado com sucesso.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao criar objetivo.");
    },
  });

  const createDepositMutation = useMutation({
    mutationFn: (input: DepositInput) => createDeposit(user!.id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["poupa_deposits"] });
      setDepositDialogOpen(false);
      toast.success("Depósito registado com sucesso.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Erro ao registar depósito.");
    },
  });

  const goals = goalsQuery.data ?? [];
  const deposits = depositsQuery.data ?? [];

  const depositsByGoal = useMemo(() => {
    const map = new Map<string, PoupaDeposit[]>();
    for (const d of deposits) {
      const list = map.get(d.goal_id) ?? [];
      list.push(d);
      map.set(d.goal_id, list);
    }
    return map;
  }, [deposits]);

  const goalNamesById = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of goals) map.set(g.id, g.name);
    return map;
  }, [goals]);

  const summary = useMemo(() => {
    const totalSaved = deposits.reduce((sum, d) => sum + d.amount, 0);
    const totalTarget = goals.reduce((sum, g) => sum + g.target_amount, 0);
    const overallPercent = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 1000) / 10) : 0;
    return { totalSaved, totalTarget, overallPercent };
  }, [goals, deposits]);

  if (authLoading) {
    return (
      <AppShell>
        <div className="space-y-4 py-8">
          <div className="h-28 animate-pulse rounded-2xl bg-muted" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-36 animate-pulse rounded-2xl bg-muted" />
            <div className="h-36 animate-pulse rounded-2xl bg-muted" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <section className="mx-auto max-w-2xl space-y-8 py-6 sm:py-12">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
              <Sparkles className="size-3.5 text-primary" />
              Poupança simples e flexível
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Poupa ao teu ritmo, sem calendários rígidos.
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Cria objetivos de poupança, regista depósitos de qualquer valor quando quiseres e acompanha o desafio das
              52 semanas com total privacidade.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg" className="gap-2">
                <Link to="/auth">
                  Começar agora
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <Target className="size-5 text-primary" />
                <CardTitle className="text-base">Objetivos claros</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Define metas semanais, mensais ou anuais com progresso imediato em euros.
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <Wallet className="size-5 text-primary" />
                <CardTitle className="text-base">Depósitos livres</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Regista vários depósitos por semana, adiantamentos ou valores diferentes da meta.
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <TrendingUp className="size-5 text-primary" />
                <CardTitle className="text-base">Desafio 52 semanas</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Modo crescente ou decrescente (€1.378) distinguindo o valor sugerido do valor real.
              </CardContent>
            </Card>
          </div>
        </section>
      </AppShell>
    );
  }

  const isLoadingData = goalsQuery.isLoading || depositsQuery.isLoading;
  const loadError = goalsQuery.error ?? depositsQuery.error;
  const recentDeposits = deposits.slice(0, 6);

  return (
    <AppShell
      {...(goals.length > 0 ? { onQuickDeposit: () => setDepositDialogOpen(true) } : {})}
      onQuickGoal={() => setGoalDialogOpen(true)}
    >
      <div className="space-y-6">
        <section className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-primary-foreground/80">Total poupado</p>
              <p className="money text-4xl font-bold sm:text-5xl">{formatEUR(summary.totalSaved)}</p>
              <p className="text-sm text-primary-foreground/85">
                {goals.length} {goals.length === 1 ? "objetivo ativo" : "objetivos ativos"} · Meta global{" "}
                <span className="money font-semibold">{formatEUR(summary.totalTarget)}</span> ({summary.overallPercent}%)
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setGoalDialogOpen(true)}
                className="gap-1.5"
              >
                <Plus className="size-4" />
                Novo objetivo
              </Button>
              {goals.length > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDepositDialogOpen(true)}
                  className="gap-1.5"
                >
                  <Wallet className="size-4" />
                  Registar depósito
                </Button>
              )}
            </div>
          </div>
        </section>

        {loadError && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-4 text-sm text-destructive">
              Não foi possível carregar os teus dados:{" "}
              {loadError instanceof Error ? loadError.message : "erro inesperado"}.
            </CardContent>
          </Card>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Objetivos ativos</h2>
            <Button type="button" variant="ghost" size="sm" onClick={() => setGoalDialogOpen(true)} className="gap-1">
              <Plus className="size-4" />
              Adicionar
            </Button>
          </div>

          {isLoadingData ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-40 animate-pulse rounded-2xl bg-muted" />
              <div className="h-40 animate-pulse rounded-2xl bg-muted" />
            </div>
          ) : goals.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
                  <PiggyBank className="size-6" />
                </span>
                <div className="space-y-1">
                  <p className="font-semibold">Ainda não tens objetivos de poupança</p>
                  <p className="text-sm text-muted-foreground">
                    Cria o teu primeiro objetivo livre ou começa o desafio das 52 semanas.
                  </p>
                </div>
                <Button type="button" onClick={() => setGoalDialogOpen(true)} className="gap-1.5">
                  <Plus className="size-4" />
                  Criar primeiro objetivo
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {goals.map((goal) => {
                const goalDeposits = depositsByGoal.get(goal.id) ?? [];
                const progress = computeGoalProgress(goal, goalDeposits);
                return (
                  <Link
                    key={goal.id}
                    to="/objetivos/$goalId"
                    params={{ goalId: goal.id }}
                    className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Card className="h-full transition-colors hover:border-primary/50">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <CardTitle className="truncate text-lg">{goal.name}</CardTitle>
                            <CardDescription>
                              {FREQUENCY_LABELS[goal.frequency]}
                              {goal.challenge_type !== "none" ? ` · ${CHALLENGE_LABELS[goal.challenge_type]}` : ""}
                            </CardDescription>
                          </div>
                          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                            {progress.progressPercent}%
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <Progress value={progress.progressPercent} aria-label={`Progresso de ${goal.name}`} />
                        <div className="flex items-baseline justify-between gap-2">
                          <div>
                            <p className="text-xs text-muted-foreground">Poupado</p>
                            <p className="money text-xl font-bold text-primary">{formatEUR(progress.totalDeposited)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">Meta</p>
                            <p className="money text-base font-semibold">{formatEUR(goal.target_amount)}</p>
                          </div>
                        </div>
                        {progress.currentWeekSuggested !== null && (
                          <div className="rounded-lg bg-suggested px-3 py-1.5 text-xs text-suggested-foreground">
                            Semana {progress.currentWeek}/52 · Sugerido esta semana:{" "}
                            <strong className="money">{formatEUR(progress.currentWeekSuggested)}</strong>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold">Atividade recente</h2>
          {recentDeposits.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-center text-sm text-muted-foreground">
                Ainda não existem depósitos registados.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="divide-y p-0">
                {recentDeposits.map((deposit) => (
                  <Link
                    key={deposit.id}
                    to="/objetivos/$goalId"
                    params={{ goalId: deposit.goal_id }}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{goalNamesById.get(deposit.goal_id) ?? "Objetivo"}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="size-3.5" />
                        {formatDatePT(deposit.deposited_at)}
                        {deposit.note ? ` · ${deposit.note}` : ""}
                      </p>
                    </div>
                    <span className="money shrink-0 text-base font-bold text-primary">
                      +{formatEUR(deposit.amount)}
                    </span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      <GoalFormDialog
        open={goalDialogOpen}
        onOpenChange={setGoalDialogOpen}
        submitting={createGoalMutation.isPending}
        onSubmit={async (data) => {
          await createGoalMutation.mutateAsync(data);
        }}
      />

      <DepositFormDialog
        open={depositDialogOpen}
        onOpenChange={setDepositDialogOpen}
        goals={goals}
        submitting={createDepositMutation.isPending}
        onSubmit={async (data) => {
          await createDepositMutation.mutateAsync(data);
        }}
      />
    </AppShell>
  );
}
