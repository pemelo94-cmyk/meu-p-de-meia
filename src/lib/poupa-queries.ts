import { getSupabase } from "@/lib/supabase";
import type { ChallengeType, GoalFrequency, PoupaDeposit, PoupaGoal } from "@/lib/poupa";

export interface GoalInput {
  name: string;
  target_amount: number;
  frequency: GoalFrequency;
  challenge_type: ChallengeType;
  start_date: string;
  target_date: string | null;
  notes: string | null;
}

export interface DepositInput {
  goal_id: string;
  amount: number;
  deposited_at: string;
  note: string | null;
}

function requireClient() {
  const client = getSupabase();
  if (!client) {
    throw new Error("A ligação ao Supabase ainda não está configurada neste projeto.");
  }
  return client;
}

export async function fetchGoals(): Promise<PoupaGoal[]> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("poupa_goals")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    target_amount: Number(row.target_amount),
  })) as PoupaGoal[];
}

export async function fetchGoalById(goalId: string): Promise<PoupaGoal | null> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("poupa_goals")
    .select("*")
    .eq("id", goalId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { ...data, target_amount: Number(data.target_amount) } as PoupaGoal;
}

export async function fetchDeposits(goalId?: string): Promise<PoupaDeposit[]> {
  const supabase = requireClient();
  let query = supabase
    .from("poupa_deposits")
    .select("*")
    .order("deposited_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (goalId) {
    query = query.eq("goal_id", goalId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    amount: Number(row.amount),
  })) as PoupaDeposit[];
}

export async function createGoal(userId: string, input: GoalInput): Promise<PoupaGoal> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("poupa_goals")
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return { ...data, target_amount: Number(data.target_amount) } as PoupaGoal;
}

export async function updateGoal(goalId: string, input: GoalInput): Promise<PoupaGoal> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("poupa_goals")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", goalId)
    .select()
    .single();
  if (error) throw error;
  return { ...data, target_amount: Number(data.target_amount) } as PoupaGoal;
}

export async function deleteGoal(goalId: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("poupa_goals").delete().eq("id", goalId);
  if (error) throw error;
}

export async function createDeposit(userId: string, input: DepositInput): Promise<PoupaDeposit> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("poupa_deposits")
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return { ...data, amount: Number(data.amount) } as PoupaDeposit;
}

export async function updateDeposit(
  depositId: string,
  input: Omit<DepositInput, "goal_id">,
): Promise<PoupaDeposit> {
  const supabase = requireClient();
  const { data, error } = await supabase
    .from("poupa_deposits")
    .update(input)
    .eq("id", depositId)
    .select()
    .single();
  if (error) throw error;
  return { ...data, amount: Number(data.amount) } as PoupaDeposit;
}

export async function deleteDeposit(depositId: string): Promise<void> {
  const supabase = requireClient();
  const { error } = await supabase.from("poupa_deposits").delete().eq("id", depositId);
  if (error) throw error;
}