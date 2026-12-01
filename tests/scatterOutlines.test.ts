import { expect, it } from "vitest";
import { clipScatterOutlines, containsPoint } from "../src/components/viewer/clipScatterOutlines";
import { SOFT_COLORS } from "../src/components/viewer/colors";
import { makeScatterOutlineLayer, type Point } from "../src/components/viewer/scatterOutlines";
import type { Argument, Cluster } from "../src/types/result";

function cluster(id: string): Cluster {
  return { level: 1, id, label: `ラベル${id}`, takeaway: "", value: 0, parent: "0", density_rank_percentile: 0 };
}

function args(clusterId: string, points: Point[]): Argument[] {
  return points.map(([x, y], i) => ({
    arg_id: `${clusterId}-${i}`,
    argument: "",
    comment_id: i,
    x,
    y,
    p: 0,
    cluster_ids: ["0", clusterId],
  }));
}

const square = (left: number, bottom: number, size: number): Point[] => [
  [left, bottom],
  [left + size, bottom],
  [left + size, bottom + size],
  [left, bottom + size],
];

it("重なりを調整した輪郭は shape、調整しなかった輪郭は塗りのトレースで描く", () => {
  const clusters = [cluster("1_1"), cluster("1_2"), cluster("1_3")];
  // 1_1 の点は重なりに無く、1_2 だけが重なりにある → 1_1 側だけ切り抜く
  const byCluster = new Map([
    ["1_1", args("1_1", square(0, 0, 4))],
    ["1_2", args("1_2", square(2, 1, 2))],
    ["1_3", args("1_3", square(10, 10, 1))],
  ]);
  const { traces, shapes, stats } = makeScatterOutlineLayer(clusters, byCluster, clipScatterOutlines);
  expect(stats).toMatchObject({ overlaps: 1, oneSided: 1, remaining: 0, rejected: 0 });

  expect(shapes).toHaveLength(1);
  expect(shapes[0]).toMatchObject({ type: "path", fillrule: "evenodd", line: { color: SOFT_COLORS[0] } });
  expect(String(shapes[0].path)).toMatch(/^M .* Z$/);

  // 未調整の 2 つは従来どおりホバーでクラスタ名を出すトレース
  expect(traces.map((t) => t.text)).toEqual(["ラベル1_2", "ラベル1_3"]);
  expect(traces[0]).toMatchObject({ fill: "toself", hoveron: "fills", line: { color: SOFT_COLORS[1] } });
});

it("3 点未満のクラスタには輪郭を作らず、切り抜きなしでは全て凸包のまま", () => {
  const clusters = [cluster("1_1"), cluster("1_2")];
  const byCluster = new Map([
    ["1_1", args("1_1", square(0, 0, 4))],
    ["1_2", args("1_2", square(2, 1, 2).slice(0, 2))],
  ]);
  const { traces, shapes, stats } = makeScatterOutlineLayer(clusters, byCluster);
  expect(stats).toBeUndefined();
  expect(shapes).toHaveLength(0);
  expect(traces).toHaveLength(1);
});

it("分割後の輪郭も各クラスタの全点を含む", () => {
  const a = square(0, 0, 4);
  const b = square(2, 2, 4);
  const { result } = clipScatterOutlines([
    { id: "a", hull: a, points: a },
    { id: "b", hull: b, points: b },
  ]);
  expect(a.every((p) => containsPoint(p, result.get("a") ?? []))).toBe(true);
  expect(b.every((p) => containsPoint(p, result.get("b") ?? []))).toBe(true);
});
