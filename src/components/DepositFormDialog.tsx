import { useEffect, useState, type FormEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getTodayISODate, parsePositiveAmount, type PoupaDeposit, type PoupaGoal } from "@/lib/poupa";
import type { DepositInput } from "@/lib/poupa-queries";

interface DepositFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goals: PoupaGoal[];
  fixedGoalId?: string;
  initialDeposit?: PoupaDeposit | null;
  suggestedAmount?: number | null;
  submitting: boolean;
  onSubmit: (data: DepositInput) => Promise<void>;
}

export function DepositFormDialog({
  open,
  onOpenChange,
  goals,
  fixedGoalId,
  initialDeposit,
  suggestedAmount,
  submitting,
  onSubmit,
}: DepositFormDialogProps) {
  const [goalId, setGoalId] = useState(fixedGoalId ?? "");
  const [amount, setAmount] = useState("");
  const [depositedAt, setDepositedAt] = useState(getTodayISODate());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialDeposit) {
      setGoalId(initialDeposit.goal_id);
      setAmount(String(initialDeposit.amount).replace(".", ","));
      setDepositedAt(initialDeposit.deposited_at.slice(0, 10));
      setNote(initialDeposit.note ?? "");
    } else {
      setGoalId(fixedGoalId ?? goals[0]?.id ?? "");
      setAmount(suggestedAmount ? String(suggestedAmount) : "");
      setDepositedAt(getTodayISODate());
      setNote("");
    }
    setError(null);
  }, [open, initialDeposit, fixedGoalId, goals, suggestedAmount]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!goalId) {
      setError("Seleciona um objetivo.");
      return;
    }
    const parsedAmount = parsePositiveAmount(amount);
    if (parsedAmount === null) {
      setError("Indica um valor positivo válido (ex.: 25 ou 12,50).");
      return;
    }
    if (!depositedAt) {
      setError("Indica a data do depósito.");
      return;
    }

    setError(null);
    await onSubmit({
      goal_id: goalId,
      amount: parsedAmount,
      deposited_at: depositedAt,
      note: note.trim() ? note.trim() : null,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initialDeposit ? "Editar depósito" : "Registar depósito"}</DialogTitle>
          <DialogDescription>
            Podes depositar qualquer valor e em qualquer data, incluindo reforços antecipados ou múltiplos depósitos no
            mesmo período.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!fixedGoalId && !initialDeposit && (
            <div className="space-y-1.5">
              <Label htmlFor="deposit-goal">Objetivo</Label>
              <select
                id="deposit-goal"
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                required
              >
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="deposit-amount">Valor (€)</Label>
              <Input
                id="deposit-amount"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="25,00"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deposit-date">Data</Label>
              <Input
                id="deposit-date"
                type="date"
                value={depositedAt}
                onChange={(e) => setDepositedAt(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="deposit-note">Nota (opcional)</Label>
            <Input
              id="deposit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex.: Transferência extra, semana adiantada..."
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "A guardar..." : initialDeposit ? "Guardar alterações" : "Guardar depósito"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}