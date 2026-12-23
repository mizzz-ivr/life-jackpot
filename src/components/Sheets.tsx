"use client";
import { X } from "lucide-react";
import { useStore, type Sheet } from "@/stores/gameStore";
import { STAT_KEYS, STAT_LABELS, netWorth } from "@/game/types";
import { eligibleJobs } from "@/game/engine";
import { ECONOMY_LABEL } from "@/game/engine";
import { PROPERTIES } from "@/data/basics";
import { TALENT_MAP, FAMILY_MAP } from "@/data/basics";
import { fmtYen } from "@/lib/share";

export default function Sheets() {
  const {
    game: s,
    sheet,
    setSheet,
    takeJob,
    buyProperty,
    sellProperty,
    invest,
    sellStocks,
  } = useStore();
  if (!s || !sheet) return null;
  const close = () => setSheet(null);
  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/60"
      onClick={close}
    >
      <div
        className="w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#141B2D] border border-white/10 p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-black text-lg">
            {
              (
                {
                  person: "人物",
                  job: "仕事",
                  family: "家族",
                  assets: "資産",
                  history: "履歴",
                } as Record<Sheet & string, string>
              )[sheet]
            }
          </h3>
          <button
            onClick={close}
            aria-label="閉じる"
            className="p-1 rounded-full bg-white/10"
          >
            <X size={18} />
          </button>
        </div>
        {sheet === "person" && (
          <div>
            <p className="text-sm text-slate-300 mb-1">
              {s.name}／{s.age}歳／才能「{TALENT_MAP.get(s.talentId)?.name}
              」／家庭「{FAMILY_MAP.get(s.familyEnvId)?.name}」
            </p>
            <p className="text-xs text-slate-400 mb-3">
              学歴：{s.education}／景気：{ECONOMY_LABEL[s.economy]}
              ／特殊モード：{s.mode?.name ?? "なし"}
            </p>
            <div className="space-y-2">
              {STAT_KEYS.map((k) => (
                <div key={k} className="flex items-center gap-2 text-sm">
                  <span className="w-16">{STAT_LABELS[k]}</span>
                  <div className="flex-1 h-3 rounded bg-white/10 overflow-hidden">
                    <div
                      className={`h-full ${k === "stress" ? "bg-[#FF365D]" : "bg-[#37E7FF]"}`}
                      style={{ width: `${s.stats[k]}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-bold">{s.stats[k]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        {sheet === "job" && (
          <div>
            <p className="text-sm mb-2">
              現在：<b>{s.jobTitle}</b>（年収 {fmtYen(s.assets.salary)}）
            </p>
            <p className="text-xs text-slate-400 mb-3">
              転職可能な職業（条件を満たしたもののみ表示）
            </p>
            <div className="space-y-2 max-h-[50vh] overflow-y-auto">
              {eligibleJobs(s)
                .filter((j) => j.id !== s.jobId)
                .slice(0, 30)
                .map((j) => (
                  <button
                    key={j.id}
                    onClick={() => {
                      takeJob(j.id);
                      close();
                    }}
                    className="w-full text-left rounded-xl bg-white/5 hover:bg-white/10 p-3"
                  >
                    <span className="font-bold">{j.name}</span>
                    <span className="text-xs text-[#FFD166] ml-2">
                      {j.category}／レア{j.rarity}
                    </span>
                    <span className="block text-xs text-slate-400">
                      初任年収 {fmtYen(j.baseSalary)}〜上限{" "}
                      {fmtYen(j.salaryCap)}／スキル：{j.skill}
                    </span>
                  </button>
                ))}
              {eligibleJobs(s).length <= 1 && (
                <p className="text-sm text-slate-400">
                  今は転職できる職業がありません。能力を上げましょう。
                </p>
              )}
            </div>
          </div>
        )}
        {sheet === "family" && (
          <div className="text-sm space-y-2">
            <p>
              交際状態：
              {
                (
                  {
                    single: "独身",
                    dating: "交際中",
                    cohabiting: "同棲中",
                    married: "結婚",
                    divorced: "離婚",
                    widowed: "死別",
                  } as Record<string, string>
                )[s.family.status]
              }
            </p>
            {s.family.partnerName && (
              <p>
                パートナー：{s.family.partnerName}（{s.family.partnerJob}／年収{" "}
                {fmtYen(s.family.partnerIncome)}）／関係値 {s.family.relation}
              </p>
            )}
            <p>結婚回数：{s.family.marriages}回</p>
            <p>
              子ども：{s.family.children.length}人
              {s.family.children.length > 0 &&
                `（${s.family.children.map((a) => `${a}歳`).join("、")}）`}
            </p>
            <p>ペット：{s.family.pet ?? "なし"}</p>
            <p className="text-xs text-slate-400">
              出会い・結婚・出産はライフイベントで進展します。行動方針「恋愛」で発生率UP。
            </p>
          </div>
        )}
        {sheet === "assets" && (
          <div className="text-sm space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {[
                ["現金", s.assets.cash],
                ["株式資産", s.assets.stocks],
                ["不動産", s.assets.propertyValue],
                ["事業", s.assets.businessValue],
                ["借金", -s.assets.debt],
                ["住宅ローン", -s.assets.mortgage],
                ["純資産", netWorth(s.assets)],
                ["生涯収入", s.assets.lifetimeIncome],
              ].map(([k, v]) => (
                <div key={k as string} className="rounded-xl bg-white/5 p-2">
                  <span className="text-xs text-slate-400">{k as string}</span>
                  <p className="font-bold">{fmtYen(v as number)}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                className="flex-1 rounded-lg bg-[#39E58C]/20 py-2 font-bold"
                onClick={() => invest(100000)}
              >
                株式に10万円投資
              </button>
              <button
                className="flex-1 rounded-lg bg-white/10 py-2 font-bold"
                onClick={() => sellStocks(100000)}
              >
                株式を10万円売却
              </button>
            </div>
            <h4 className="font-bold">
              住宅（現在：
              {PROPERTIES.find((p) => p.id === s.assets.propertyId)?.name ??
                "実家暮らし"}
              ）
            </h4>
            <div className="space-y-2 max-h-[36vh] overflow-y-auto">
              {PROPERTIES.filter((p) => p.price > 0).map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl bg-white/5 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-sm">{p.name}</p>
                    <p className="text-xs text-slate-400">
                      {p.desc}／価格 {fmtYen(p.price)}／幸福+{p.happiness}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      disabled={s.assets.cash < p.price}
                      className="rounded bg-[#FFD166] text-black text-xs font-bold px-2 py-1 disabled:opacity-30"
                      onClick={() => buyProperty(p.id, false)}
                    >
                      一括購入
                    </button>
                    <button
                      disabled={s.assets.cash < p.price * 0.2}
                      className="rounded bg-white/15 text-xs font-bold px-2 py-1 disabled:opacity-30"
                      onClick={() => buyProperty(p.id, true)}
                    >
                      ローン購入
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {s.assets.propertyValue > 0 && (
              <button
                className="w-full rounded-lg bg-[#FF365D]/20 py-2 font-bold"
                onClick={() => sellProperty()}
              >
                現在の不動産を売却する
              </button>
            )}
          </div>
        )}
        {sheet === "history" && (
          <div className="space-y-1 text-sm max-h-[60vh] overflow-y-auto">
            {[...s.history].reverse().map((h, i) => (
              <p key={i} className="border-b border-white/5 pb-1">
                <span className="text-[#37E7FF] font-bold mr-2">{h.age}歳</span>
                {h.text}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
