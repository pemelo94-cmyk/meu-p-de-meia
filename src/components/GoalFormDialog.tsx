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
import { Textarea } from "@/components/ui/textarea";
import {
  CHALLENGE_52_TOTAL,
  CHALLENGE_LABELS,
  FREQUENCY_LABELS,
  getTodayISODate,
  parsePositiveAmount,
  type ChallengeType,
  type GoalFrequency,
  type PoupaGoal,
} from "@/lib/poupa";
import type { GoalInput } from "@/lib/poupa-queries";

interface GoalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialGoal?: PoupaGoal | null;
  submitting: boolean;
  onSubmit: (data: GoalInput) => Promise<void>;
}

export function GoalFormDialog({
  open,
  onOpenChange,
  initialGoal,
  submitting,
  onSubmit,
}: GoalFormDialogProps) {
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [frequency, setFrequency] = useState<GoalFrequency>("monthly");
  const [challengeType, setChallengeType] = useState<ChallengeType>("none");
  const [startDate, setStartDate] = useState(getTodayISODate());
  const [targetDate, setTargetDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialGoal) {
      setName(initialGoal.name);
      setTargetAmount(String(initialGoal.target_amount).replace(".", ","));
      setFrequency(initialGoal.frequency);
      setChallengeType(initialGoal.challenge_type);
      setStartDate(initialGoal.start_date);
      setTargetDate(initialGoal.target_date ?? "");
      setNotes(initialGoal.notes ?? "");
    } else {
      setName("");
      setTargetAmount("");
      setFrequency("monthly");
      setChallengeType("none");
      setStartDate(getTodayISODate());
      setTargetDate("");
      setNotes("");
    }
    setError(null);
  }, [open, initialGoal]);

  function handleChallengeChange(next: ChallengeType) {
    setChallengeType(next);
    if (next !== "none") {
      setFrequency("weekly");
      if (!targetAmount.trim() || targetAmount.trim() === "1378" || targetAmount.trim() === "1378,00") {
        setTargetAmount(String(CHALLENGE_52_TOTAL));
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Indica um nome para o objetivo.");
      return;
    }
    const parsedAmount = parsePositiveAmount(targetAmount);
    if (parsedAmount === null) {
      setError("Indica um montante-alvo positivo válido (ex.: 1500 ou 1378,00).");
      return;
    }
    if (!startDate) {
      setError("Seleciona a data de início.");
      return;
    }
    if (targetDate && targetDate < startDate) {
      setError("A data-alvo não pode ser anterior à data de início.");
      return;
    }

    setError(null);
    await onSubmit({
      name: trimmedName,
      target_amount: parsedAmount,
      frequency,
      challenge_type: challengeType,
      start_date: startDate,
      target_date: targetDate.trim() ? targetDate : null,
      notes: notes.trim() ? notes.trim() : null,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initialGoal ? "Editar objetivo" : "Novo objetivo de poupança"}</DialogTitle>
          <DialogDescription>
            Define a tua meta ou escolhe o desafio das 52 semanas (total sugerido de €1.378).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goal-name">Nome do objetivo</Label>
            <Input
              id="goal-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Fundo de emergência, Férias, Desafio 52 semanas"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-challenge">Tipo de objetivo</Label>
            <select
              id="goal-challenge"
              value={challengeType}
              onChange={(e) => handleChallengeChange(e.target.value as ChallengeType)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {(Object.keys(CHALLENGE_LABELS) as ChallengeType[]).map((key) => (
                <option key={key} value={key}>
                  {CHALLENGE_LABELS[key]}
                </option>
              ))}
            </select>
            {challengeType !== "none" && (
              <p className="text-xs text-muted-foreground">
                {challengeType === "ascending_52"
                  ? "Semana 1: €1, Semana 2: €2, ... Semana 52: €52 (total sugerido €1.378)."
                  : "Semana 1: €52, Semana 2: €51, ... Semana 52: €1 (total sugerido €1.378)."}{" "}
                Podes depositar qualquer valor em qualquer data.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goal-target">Montante-alvo (€)</Label>
              <Input
                id="goal-target"
                inputMode="decimal"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="1378,00"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-frequency">Frequência</Label>
              <select
                id="goal-frequency"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as GoalFrequency)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {(Object.keys(FREQUENCY_LABELS) as GoalFrequency[]).map((key) => (
                  <option key={key} value={key}>
                    {FREQUENCY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="goal-start">Data de início</Label>
              <Input
                id="goal-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="goal-target-date">Data-alvo (opcional)</Label>
              <Input
                id="goal-target-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-notes">Notas (opcional)</Label>
            <Textarea
              id="goal-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Algum detalhe útil sobre este objetivo..."
              rows={3}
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
              {submitting ? "A guardar..." : initialGoal ? "Guardar alterações" : "Criar objetivo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}