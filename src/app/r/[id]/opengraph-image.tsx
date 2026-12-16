import { ImageResponse } from "next/og";
import { getModel } from "@/lib/catalog";
import { usdWhole } from "@/lib/format";
import { isReportId } from "@/lib/server/guard";
import { getStore } from "@/lib/server/store";

export const alt = "Trimline LLM cost report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = isReportId(id) ? await getStore().getReport(id).catch(() => null) : null;
  const r = report?.result;
  const t = r?.totals;
  const efficient = !r || r.alreadyEfficient;
  const big = efficient ? "Already efficient" : usdWhole(t!.selfServeSavingsAnnual);
  const sub = efficient ? "No meaningful LLM savings to find" : "could be saved per year on LLM costs";
  const first = r?.lines.find((l) => l.targetModelId !== l.line.modelId) ?? r?.lines[0];
  const move = first && first.targetModelId !== first.line.modelId ? `${getModel(first.line.modelId).name} → ${getModel(first.targetModelId).name}` : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f6f2e9", color: "#11151c", padding: 64, fontFamily: "Georgia, serif" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          Trimline<span style={{ color: "#0b6b4f" }}>.</span>
          <span style={{ marginLeft: 16, fontSize: 24, fontFamily: "sans-serif", color: "#4f5866", alignSelf: "center" }}>by Meterline</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: efficient ? 110 : 150, fontWeight: 700, color: "#0b6b4f", lineHeight: 1 }}>{big}</div>
          <div style={{ fontSize: 42, marginTop: 12, fontFamily: "sans-serif" }}>{sub}</div>
          {move && <div style={{ fontSize: 30, marginTop: 20, fontFamily: "sans-serif", color: "#4f5866" }}>{move}</div>}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "sans-serif", fontSize: 32 }}>
          <div style={{ display: "flex" }}>{t ? `${usdWhole(t.currentMonthly)}/mo → ${usdWhole(t.optimisedMonthly)}/mo` : "Free LLM cost audit"}</div>
          <div style={{ display: "flex", color: "#4f5866" }}>Get yours free. No login.</div>
        </div>
      </div>
    ),
    size,
  );
}
