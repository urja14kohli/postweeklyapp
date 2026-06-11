import { useState, useRef, useLayoutEffect, useCallback, useEffect } from "react";

const GAP_PX = 24;

function getColumnCount(width: number): number {
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

function distributeToShortestColumns(heights: number[], columnCount: number): number[] {
  const colHeights = Array(columnCount).fill(0);
  const assignment: number[] = [];

  for (let i = 0; i < heights.length; i++) {
    let shortest = 0;
    for (let c = 1; c < columnCount; c++) {
      if (colHeights[c] < colHeights[shortest]) shortest = c;
    }
    assignment[i] = shortest;
    colHeights[shortest] += heights[i] + GAP_PX;
  }

  return assignment;
}

function groupByColumn<T>(items: T[], assignment: number[], columnCount: number): T[][] {
  const cols: T[][] = Array.from({ length: columnCount }, () => []);
  items.forEach((item, i) => {
    cols[assignment[i] ?? i % columnCount].push(item);
  });
  return cols;
}

export function useShortestColumnMasonry<T extends { id: string }>(items: T[]) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [columnCount, setColumnCount] = useState(3);
  const [assignment, setAssignment] = useState<number[]>(() =>
    items.map((_, i) => i % 3)
  );

  const itemIds = items.map((p) => p.id).join(",");

  const relayout = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.offsetWidth;
    const count = getColumnCount(width);
    setColumnCount(count);

    const heights = items.map((item) => {
      const el = measureRefs.current.get(item.id);
      return el?.offsetHeight ?? 0;
    });

    if (heights.some((h) => h === 0)) return;

    setAssignment(distributeToShortestColumns(heights, count));
  }, [items, itemIds]);

  useLayoutEffect(() => {
    relayout();
  }, [relayout]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => relayout());
    observer.observe(container);

    for (const el of measureRefs.current.values()) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [relayout, itemIds]);

  const columns = groupByColumn(items, assignment, columnCount);

  const setMeasureRef = useCallback((key: string) => {
    return (el: HTMLDivElement | null) => {
      if (el) measureRefs.current.set(key, el);
      else measureRefs.current.delete(key);
    };
  }, []);

  return { containerRef, columns, columnCount, setMeasureRef, relayout };
}
