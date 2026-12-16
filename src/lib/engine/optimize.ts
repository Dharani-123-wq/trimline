import { CATALOG, getModel, isRecommendable, PRICING_CHECKED_ON } from "../catalog";
import {
  REQUIRED_TIER,
  ROUTER_CLASSIFIER_TOKENS,
  ROUTING_EASY_SHARE,
  ROUTING_QUALITY_FACTOR,
  TIER_LABEL,
  meetsRequirement,
  tierFor,
} from "../tiers";
import type {
  LeverName,
  LineResult,
  LineStatus,
  ModelOption,
  ModelPrice,
  Quality,
  Report,
  TaskType,
  Verdict,
  WorkloadLine,
} from "../types";
import { COMMIT_DISCOUNT, planCost, routerOverhead, type PlanEntry, type Treatment } from "./cost";

const EPS = 1e-9;

export const TASK_LABEL: Record<TaskType, string> = {
  chat: "chat",
  classification: "classification/extraction",
  summarisation: "summarisation",
  code: "code generation",
  rag: "RAG/Q&A",
  agentic: "agentic/multi-step",
};

export const QUALITY_LABEL: Record<Quality, string> = {
  frontier: "must stay frontier",
  good_enough: "good enough is fine",
  cheapest: "cheapest that works",
};

const pct = (n: number) => `${Math.round(n * 100)}%`;

function tradeoffFor(m: ModelPrice, current: ModelPrice, task: TaskType): string {
  const parts: string[] = [];
  const tier = tierFor(m, task);
  parts.push(
    tier === 1
      ? "Frontier-tier quality for this task"
      : tier === 2
        ? "Strong, but can trail frontier models on the hardest requests"
        : "Efficient tier: run it on your own eval set before switching",
  );
  if (m.provider !== current.provider) parts.push("needs a provider switch (new SDK, re-test prompts)");
  if (m.batchDiscount === undefined) parts.push("no batch discount");
  else if (!m.batchStacksWithCache) parts.push("batch and cache discounts do not combine");
  if (m.cacheReadPerM === undefined) parts.push("no prompt caching");
  const first = parts[0] ?? "";
  const rest = parts.slice(1);
  return rest.length ? `${first}; ${rest.join("; ")}.` : `${first}.`;
}

interface Evaluated {
  model: ModelPrice;
  baseCost: number;
  fullCost: number;
}

function evaluate(model: ModelPrice, line: WorkloadLine, base: Treatment): Evaluated {
  return {
    model,
    baseCost: planCost([{ model, share: 1 }], line, base).cost,
    fullCost: planCost([{ model, share: 1 }], line, { cache: true, batch: true }).cost,
  };
}

export function analyseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  const base: Treatment = { cache: line.usesCaching, batch: line.usesBatch };
  const full: Treatment = { cache: true, batch: true };
  const c0 = planCost([{ model: current, share: 1 }], line, base).cost;

  const currentMeets = meetsRequirement(current, line.task, line.quality);
  const eligible = CATALOG.filter(
    (m) => meetsRequirement(m, line.task, line.quality) && (isRecommendable(m) || m.id === current.id),
  );
  const evaluated = eligible.map((m) => evaluate(m, line, base));

  // ---- Lever 1: downgrade. Only models that are no more expensive than today at list treatment. ----
  let target = current;
  if (currentMeets) {
    const viable = evaluated.filter((e) => e.baseCost <= c0 + EPS);
    viable.sort((a, b) => a.fullCost - b.fullCost || a.baseCost - b.baseCost);
    const best = viable[0];
    const currentEval = viable.find((e) => e.model.id === current.id);
    // keep the current model unless a candidate is strictly cheaper once all levers are applied
    if (best && (!currentEval || best.fullCost < currentEval.fullCost - EPS)) target = best.model;
  }
  const c1 = planCost([{ model: target, share: 1 }], line, base).cost;

  // ---- Lever 2: routing. Easy requests go to a small model; a classifier call is paid on every request. ----
  let plan: PlanEntry[] = [{ model: target, share: 1 }];
  let overhead = 0;
  let routing: LineResult["routing"] = null;
  const easyShare = ROUTING_EASY_SHARE[line.task] * ROUTING_QUALITY_FACTOR[line.quality];
  if (currentMeets && easyShare > 0 && target.class !== "small") {
    const routers = CATALOG.filter((m) => isRecommendable(m) && m.class === "small" && m.id !== target.id)
      .map((m) => ({ m, cost: planCost([{ model: m, share: 1 }], line, full).cost }))
      .sort((a, b) => a.cost - b.cost);
    const router = routers[0]?.m;
    if (router) {
      const oh = routerOverhead(router, line, ROUTER_CLASSIFIER_TOKENS);
      const routedPlan: PlanEntry[] = [
        { model: target, share: 1 - easyShare },
        { model: router, share: easyShare },
      ];
      const routed = planCost(routedPlan, line, base).cost + oh;
      if (routed < c1 - EPS) {
        plan = routedPlan;
        overhead = oh;
        routing = { routerModelId: router.id, share: easyShare, overheadMonthly: oh };
      }
    }
  }
  const c2 = planCost(plan, line, base).cost + overhead;

  // ---- Lever 3: caching, on the plan that survived levers 1-2 (never on a model we replaced). ----
  const afterCache = planCost(plan, line, { cache: true, batch: base.batch });
  const c3 = afterCache.cost + overhead;

  // ---- Lever 4: batch, on the traffic that can wait. ----
  const afterBatch = planCost(plan, line, full);
  const c4 = afterBatch.cost + overhead;

  const levers: Record<LeverName, number> = {
    downgrade: Math.max(0, c0 - c1),
    routing: Math.max(0, c1 - c2),
    caching: Math.max(0, c2 - c3),
    batch: Math.max(0, c3 - c4),
  };
  const committedSavings = c4 * COMMIT_DISCOUNT;
  const selfServe = c0 - c4;

  // ---- Options: top three models for this line ----
  const optionPool = currentMeets ? evaluated.filter((e) => e.baseCost <= c0 + EPS) : evaluated;
  const options: ModelOption[] = optionPool
    .slice()
    .sort((a, b) => a.fullCost - b.fullCost || a.baseCost - b.baseCost)
    .slice(0, 3)
    .map((e) => ({
      modelId: e.model.id,
      name: e.model.name,
      provider: e.model.provider,
      tier: tierFor(e.model, line.task),
      inputPerM: e.model.inputPerM * (e.model.priceMultiplier ?? 1),
      outputPerM: e.model.outputPerM * (e.model.priceMultiplier ?? 1),
      monthlyCost: e.fullCost,
      savingsVsCurrent: c0 - e.fullCost,
      tradeoff: tradeoffFor(e.model, current, line.task),
      isCurrent: e.model.id === current.id,
      isTarget: e.model.id === target.id,
    }));

  const status: LineStatus = !currentMeets
    ? "below_bar"
    : selfServe < Math.max(5, c0 * 0.03)
      ? "efficient"
      : "optimised";

  const reason = buildReason({
    line, current, target, status, routing, levers, options, c0, cacheUsed: afterBatch.cacheUsed,
  });

  return {
    line,
    currentMonthly: c0,
    optimisedMonthly: c4,
    committedMonthly: c4 - committedSavings,
    levers,
    committedSavings,
    targetModelId: target.id,
    routing,
    cachingApplied: levers.caching > 0.005,
    batchApplied: levers.batch > 0.005,
    status,
    reason,
    options,
  };
}

function buildReason(args: {
  line: WorkloadLine;
  current: ModelPrice;
  target: ModelPrice;
  status: LineStatus;
  routing: LineResult["routing"];
  levers: Record<LeverName, number>;
  options: ModelOption[];
  c0: number;
  cacheUsed: boolean;
}): string {
  const { line, current, target, status, routing, levers, options } = args;
  const bar = `"${QUALITY_LABEL[line.quality]}" bar for ${TASK_LABEL[line.task]}`;

  if (status === "below_bar") {
    const fix = options[0];
    const extra = fix ? ` The cheapest model that meets it is ${fix.name} at about ${usd(fix.monthlyCost)}/mo.` : "";
    return `${current.name} is a ${TIER_LABEL[tierFor(current, line.task)].toLowerCase()}-tier model for this task, below your ${bar}.${extra} Savings shown come only from caching and batch.`;
  }

  const actions: string[] = [];
  if (target.id !== current.id) {
    actions.push(`move from ${current.name} to ${target.name} (${TIER_LABEL[tierFor(target, line.task)].toLowerCase()} tier still meets your ${bar})`);
  }
  if (routing) {
    actions.push(`route the easiest ${pct(routing.share)} of requests to ${getModel(routing.routerModelId).name}`);
  }
  if (levers.caching > 0.005) actions.push(`cache the repeated prefix (${pct(line.repeatedPrefixShare)} of input)`);
  if (levers.batch > 0.005) actions.push(`batch the requests that can wait (${pct(line.batchableShare)})`);

  if (status === "efficient" || actions.length === 0) {
    return `Already efficient: ${current.name} is among the cheapest models that meet your ${bar}, and caching or batch would add under 3%.`;
  }
  const [first, ...rest] = actions;
  const sentence = rest.length ? `${first}, ${rest.slice(0, -1).join(", ")}${rest.length > 1 ? " and " : ""}${rest[rest.length - 1]}` : first;
  return `${sentence![0]!.toUpperCase()}${sentence!.slice(1)}.`;
}

function usd(n: number): string {
  return `$${Math.round(n).toLocaleString("en-US")}`;
}

export function buildReport(lines: WorkloadLine[]): Report {
  const results = lines.map(analyseLine);
  const sum = (f: (r: LineResult) => number) => results.reduce((s, r) => s + f(r), 0);
  const levers: Report["totals"]["levers"] = {
    downgrade: sum((r) => r.levers.downgrade),
    routing: sum((r) => r.levers.routing),
    caching: sum((r) => r.levers.caching),
    batch: sum((r) => r.levers.batch),
    committed: sum((r) => r.committedSavings),
  };
  const currentMonthly = sum((r) => r.currentMonthly);
  const optimisedMonthly = sum((r) => r.optimisedMonthly);
  const committedSavingsMonthly = levers.committed;
  const selfServeSavingsMonthly = currentMonthly - optimisedMonthly;
  const totalSavingsMonthly = selfServeSavingsMonthly + committedSavingsMonthly;

  const verdict: Verdict = totalSavingsMonthly >= 1000 ? "high" : totalSavingsMonthly < 50 ? "low" : "medium";
  const alreadyEfficient = selfServeSavingsMonthly < Math.max(50, currentMonthly * 0.05);

  return {
    version: 1,
    pricingCheckedOn: PRICING_CHECKED_ON,
    lines: results,
    totals: {
      currentMonthly,
      optimisedMonthly,
      committedMonthly: optimisedMonthly - committedSavingsMonthly,
      selfServeSavingsMonthly,
      committedSavingsMonthly,
      totalSavingsMonthly,
      selfServeSavingsAnnual: selfServeSavingsMonthly * 12,
      totalSavingsAnnual: totalSavingsMonthly * 12,
      levers,
    },
    verdict,
    alreadyEfficient,
    headline: alreadyEfficient
      ? "Your setup is already efficient"
      : `Save about ${usd(selfServeSavingsMonthly * 12)} a year`,
  };
}

export { REQUIRED_TIER };
