import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Calendar, Edit2, Plus, Trash2, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/components/AuthContext";
import { GoalFormDialog } from "@/components/GoalFormDialog";
import { DepositFormDialog } from "@/components/DepositFormDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  CHALLENGE_52_TOTAL,
  CHALLENGE_LABELS,
  FREQUENCY_LABELS,
  computeGoalProgress,
  formatDatePT,
  formatEUR,
  get52WeekSchedule,
  type PoupaDeposit,
} from "@/lib/poupa";
import {
  createDeposit,
  deleteDeposit,
  deleteGoal,
  fetchDeposits,
  fetchGoalById,
  updateDeposit,
  updateGoal,
  type DepositInput,
  type GoalInput,
} from "@/lib/poupa-queries";

export const Route = createFileRoute("/objetivos/$goalId")({
  head: () => ({
    meta: [
      { title: "Detalhe do objetivo — Poupa+" },
      { name: "description", content: "Consulta o progresso, depósitos e plano do teu objetivo de poupança." },
      { property: "og:title", content: "Detalhe do objetivo — Poupa+" },
      { property: "og:description", content: "Consulta o progresso, depósitos e plano do teu objetivo de poupança." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GoalDetailPage,
});

function GoalDetailPage() {
  const { goalId } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editGoalOpen, setEditGoalOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [editingDeposit, setEditingDeposit] = useState<PoupaDeposit | null>(null);
  const [prefillAmount, setPrefillAmount] = useState<number | null>(null);
  const [showAllWeeks, setShowAllWeeks] = useState(false);

  const goalQuery = useQuery({
    queryKey: ["poupa_goal", goalId],
    queryFn: () => fetchGoalById(goalId),
    enabled: Boolean(user),
  });

  const depositsQuery = useQuery({
    queryKey: ["poupa_deposits", goalId],
    queryFn: () => fetchDeposits(goalId),
    enabled: Boolean(user),
  });

  const updateGoalMutation = useMutation({
    mutationFn: (input: GoalInput) => updateGoal(goalId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["poupa_goal", goalId] });
      void queryClient.invalidateQueries({ queryKey: ["poupa_goals"] });
      setEditGoalOpen(false);
      toast.success("Objetivo atualizado.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao atualizar objetivo."),
  });

  const deleteGoalMutation = useMutation({
    mutationFn: () => deleteGoal(goalId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["poupa_goals"] });
      void queryClient.invalidateQueries({ queryKey: ["poupa_deposits"] });
      toast.success("Objetivo apagado.");
      void navigate({ to: "/", replace: true });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao apagar objetivo."),
  });

  const saveDepositMutation = useMutation({
    mutationFn: async (input: DepositInput) => {
      if (editingDeposit) {
        return updateDeposit(editingDeposit.id, {
          amount: input.amount,
          deposited_at: input.deposited_at,
          note: input.note,
        });
      }
      return createDeposit(user!.id, input);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["poupa_deposits"] });
      setDepositOpen(false);
      setEditingDeposit(null);
      setPrefillAmount(null);
      toast.success(editingDeposit ? "Depósito atualizado." : "Depósito registado.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao guardar depósito."),
  });

  const deleteDepositMutation = useMutation({
    mutationFn: (depositId: string) => deleteDeposit(depositId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["poupa_deposits"] });
      toast.success("Depósito apagado.");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Erro ao apagar depósito."),
  });

  const goal = goalQuery.data;
  const deposits = depositsQuery.data ?? [];

  const progress = useMemo(() => (goal ? computeGoalProgress(goal, deposits) : null), [goal, deposits]);

  const schedule = useMemo(() => {
    if (!goal || goal.challenge_type === "none") return [];
    return get52WeekSchedule(goal.challenge_type, goal.start_date);
  }, [goal]);

  if (authLoading || goalQuery.isLoading) {
    return (
      <AppShell>
        <div className="space-y-4 py-6">
          <div className="h-32 animate-pulse rounded-2xl bg-muted" />
          <div className="h-48 animate-pulse rounded-2xl bg-muted" />
        </div>
      </AppShell>
    );
  }

  if (!user) {
    return (
      <AppShell>
        <Card className="mx-auto max-w-md">
          <CardContent className="space-y-4 py-8 text-center">
            <p className="font-medium">Inicia sessão para veres este objetivo.</p>
            <Button asChild>
              <Link to="/auth">Iniciar sessão</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (!goal || !progress) {
    return (
      <AppShell>
        <Card className="mx-auto max-w-md">
          <CardContent className="space-y-4 py-8 text-center">
            <p className="font-medium">Objetivo não encontrado.</p>
            <Button asChild variant="outline">
              <Link to="/">Voltar ao início</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  const visibleWeeks = showAllWeeks
    ? schedule
    : schedule.slice(Math.max(0, (progress.currentWeek ?? 1) - 2), (progress.currentWeek ?? 1) + 6);

  return (
    <AppShell
      onQuickDeposit={() => {
        setEditingDeposit(null);
        setPrefillAmount(null);
        setDepositOpen(true);
      }}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary">
            <ArrowLeft className="size-4" />
            Voltar ao dashboard
          </Link>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditGoalOpen(true)} className="gap-1.5">
              <Edit2 className="size-3.5" />
              Editar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 text-destructive hover:text-destructive"
              onClick={() => {
                if (window.confirm(`Apagar o objetivo "${goal.name}" e o seu histórico?`)) {
                  deleteGoalMutation.mutate();
                }
              }}
            >
              <Trash2 className="size-3.5" />
              Apagar
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="text-2xl">{goal.name}</CardTitle>
                <CardDescription className="mt-1">
                  {FREQUENCY_LABELS[goal.frequency]} · Início: {formatDatePT(goal.start_date)}
                  {goal.target_date ? ` · Meta: ${formatDatePT(goal.target_date)}` : ""}
                </CardDescription>
              </div>
              <Button
                type="button"
                onClick={() => {
                  setEditingDeposit(null);
                  setPrefillAmount(null);
                  setDepositOpen(true);
                }}
                className="gap-1.5"
              >
                <Plus className="size-4" />
                Adicionar depósito
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-secondary/60 p-3.5">
                <p className="text-xs font-medium text-muted-foreground">Efetivamente poupado</p>
                <p className="money mt-1 text-2xl font-bold text-primary">{formatEUR(progress.totalDeposited)}</p>
              </div>
              <div className="rounded-xl bg-muted/60 p-3.5">
                <p className="text-xs font-medium text-muted-foreground">Em falta</p>
                <p className="money mt-1 text-2xl font-bold">{formatEUR(progress.remainingAmount)}</p>
              </div>
              <div className="rounded-xl bg-muted/60 p-3.5">
                <p className="text-xs font-medium text-muted-foreground">Progresso</p>
                <p className="money mt-1 text-2xl font-bold">{progress.progressPercent}%</p>
              </div>
            </div>

            <Progress value={progress.progressPercent} aria-label="Progresso do objetivo" />

            {goal.notes && <p className="text-sm text-muted-foreground">{goal.notes}</p>}
          </CardContent>
        </Card>

        {goal.challenge_type !== "none" && progress.currentWeek !== null && progress.suggestedToDate !== null && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Trophy className="size-5 text-primary" />
                {CHALLENGE_LABELS[goal.challenge_type]}
              </CardTitle>
              <CardDescription>
                Total sugerido nas 52 semanas: <strong className="money">{formatEUR(CHALLENGE_52_TOTAL)}</strong>. O
                progresso acima reflete sempre o total realmente depositado.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-suggested p-3.5 text-suggested-foreground">
                  <p className="text-xs font-medium">Sugerido acumulado até à semana {progress.currentWeek}</p>
                  <p className="money mt-1 text-xl font-bold">{formatEUR(progress.suggestedToDate)}</p>
                  <p className="mt-0.5 text-xs">
                    Sugestão da semana {progress.currentWeek}:{" "}
                    <strong className="money">{formatEUR(progress.currentWeekSuggested ?? 0)}</strong>
                  </p>
                </div>
                <div className="rounded-xl bg-secondary/60 p-3.5">
                  <p className="text-xs font-medium text-muted-foreground">Diferença (poupado vs sugerido)</p>
                  <p
                    className={`money mt-1 text-xl font-bold ${
                      (progress.differenceFromSuggested ?? 0) >= 0 ? "text-primary" : "text-destructive"
                    }`}
                  >
                    {(progress.differenceFromSuggested ?? 0) >= 0 ? "+" : ""}
                    {formatEUR(progress.differenceFromSuggested ?? 0)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {(progress.differenceFromSuggested ?? 0) >= 0
                      ? "Estás adiantado face ao plano sugerido."
                      : "Podes reforçar quando quiseres com qualquer valor."}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Referência semanal</p>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setShowAllWeeks((v) => !v)}>
                    {showAllWeeks ? "Ver semanas próximas" : "Ver todas as 52 semanas"}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {visibleWeeks.map((week) => {
                    const covered = progress.totalDeposited >= week.cumulativeSuggested;
                    const isCurrent = week.weekNumber === progress.currentWeek;
                    return (
                      <button
                        key={week.weekNumber}
                        type="button"
                        onClick={() => {
                          setEditingDeposit(null);
                          setPrefillAmount(week.suggestedAmount);
                          setDepositOpen(true);
                        }}
                        className={`rounded-xl border p-2.5 text-left transition-colors hover:border-primary ${
                          covered
                            ? "border-primary/40 bg-secondary/70"
                            : isCurrent
                              ? "border-primary bg-suggested/70"
                              : "bg-card"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Sem. {week.weekNumber}</span>
                          <span>{covered ? "Coberta" : isCurrent ? "Atual" : ""}</span>
                        </div>
                        <p className="money mt-1 text-base font-bold">{formatEUR(week.suggestedAmount)}</p>
                        <p className="money text-[11px] text-muted-foreground">
                          Acum. {formatEUR(week.cumulativeSuggested)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Histórico de depósitos ({deposits.length})</h2>
          </div>

          {deposits.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Ainda não registaste depósitos neste objetivo.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="divide-y p-0">
                {deposits.map((deposit) => (
                  <div key={deposit.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="min-w-0">
                      <p className="money text-base font-bold text-primary">+{formatEUR(deposit.amount)}</p>
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="size-3.5" />
                        {formatDatePT(deposit.deposited_at)}
                        {deposit.note ? ` · ${deposit.note}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Editar depósito"
                        onClick={() => {
                          setEditingDeposit(deposit);
                          setPrefillAmount(null);
                          setDepositOpen(true);
                        }}
                      >
                        <Edit2 className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Apagar depósito"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          if (window.confirm("Apagar este depósito?")) {
                            deleteDepositMutation.mutate(deposit.id);
                          }
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      <GoalFormDialog
        open={editGoalOpen}
        onOpenChange={setEditGoalOpen}
        initialGoal={goal}
        submitting={updateGoalMutation.isPending}
        onSubmit={async (data) => {
          await updateGoalMutation.mutateAsync(data);
        }}
      />

      <DepositFormDialog
        open={depositOpen}
        onOpenChange={(open) => {
          setDepositOpen(open);
          if (!open) {
            setEditingDeposit(null);
            setPrefillAmount(null);
          }
        }}
        goals={[goal]}
        fixedGoalId={goal.id}
        initialDeposit={editingDeposit}
        suggestedAmount={prefillAmount}
        submitting={saveDepositMutation.isPending}
        onSubmit={async (data) => {
          await saveDepositMutation.mutateAsync(data);
        }}
      />
    </AppShell>
  );
}