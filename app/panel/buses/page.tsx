"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { SlideOverDrawer } from "@/components/ui/SlideOverDrawer";
import { BusCabinMap, buildPreviewSeats } from "@/components/ui/BusCabinMap";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import { IconPlus } from "@/components/ui/Icons";
import type { Bus } from "@/types";

const HEADERS = ["Coach Name", "Capacity", "Cabin Layout", "Created", ""];
const DEFAULT_ROWS = "8";
const DEFAULT_COLUMNS = "2";

export default function PanelBusesPage() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Create Bus drawer
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [totalRows, setTotalRows] = useState(DEFAULT_ROWS);
  const [columnsLeft, setColumnsLeft] = useState(DEFAULT_COLUMNS);
  const [columnsRight, setColumnsRight] = useState(DEFAULT_COLUMNS);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Existing Bus blueprint preview drawer
  const [previewBus, setPreviewBus] = useState<Bus | null>(null);

  const rowsNum = Number(totalRows);
  const leftNum = Number(columnsLeft);
  const rightNum = Number(columnsRight);
  const previewSeatsCount =
    rowsNum > 0 && leftNum > 0 && rightNum > 0 ? rowsNum * (leftNum + rightNum) : 0;
  const canSubmit = name.trim() !== "" && rowsNum >= 1 && leftNum >= 1 && rightNum >= 1;

  const livePreviewSeats = useMemo(
    () => buildPreviewSeats(rowsNum, leftNum, rightNum),
    [rowsNum, leftNum, rightNum]
  );

  const inspectedBusSeats = useMemo(() => {
    if (!previewBus) return [];
    const colsPerRow = Math.max(1, previewBus.columns_left + previewBus.columns_right);
    const rows = Math.ceil(previewBus.total_seats / colsPerRow);
    return buildPreviewSeats(rows, previewBus.columns_left, previewBus.columns_right);
  }, [previewBus]);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .listBuses()
      .then((res) => {
        if (!cancelled) setBuses(res);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Unable to load fleet roster. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function closeDrawer() {
    setIsOpen(false);
    setName("");
    setTotalRows(DEFAULT_ROWS);
    setColumnsLeft(DEFAULT_COLUMNS);
    setColumnsRight(DEFAULT_COLUMNS);
    setFormError("");
    setIsSubmitting(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    try {
      const created = await adminApi.createBus({
        name: name.trim(),
        total_rows: rowsNum,
        columns_left: leftNum,
        columns_right: rightNum,
      });
      setBuses((prev) => [created, ...prev]);
      closeDrawer();
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "A coach with this name already exists."
          : "Failed to create coach. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PanelHeader
        title="Fleet & Coaches"
        description="Configure executive coach layouts. Seat maps generate automatically from rows and aisle columns."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary min-h-10">
            <IconPlus className="h-4 w-4" />
            Add coach
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : buses.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>
            No coaches registered yet — add the first vehicle to your fleet.
          </EmptyRow>
        ) : (
          buses.map((bus) => (
            <Row key={bus.id}>
              <Cell>
                <span className="font-semibold text-ink">{bus.name}</span>
              </Cell>
              <Cell mono nowrap>
                {bus.total_seats} seats
              </Cell>
              <Cell mono muted nowrap>
                {bus.columns_left} | aisle | {bus.columns_right}
              </Cell>
              <Cell mono muted nowrap>
                {formatDate(bus.created_at)}
              </Cell>
              <Cell nowrap align="right">
                <button
                  type="button"
                  onClick={() => setPreviewBus(bus)}
                  className="cursor-pointer rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-signal hover:text-signal"
                >
                  Cabin blueprint
                </button>
              </Cell>
            </Row>
          ))
        )}
      </Table>

      {/* Add Coach Slide-Over Drawer with Live BusCabinMap Preview */}
      <SlideOverDrawer
        isOpen={isOpen}
        onClose={closeDrawer}
        title="Register Fleet Coach"
        subtitle="Adjust rows and aisle splits to preview the exact generated cabin map."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          <div>
            <label htmlFor="bus-name" className="label">
              Coach name
            </label>
            <input
              id="bus-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. TAYO Executive 01"
              className="input"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="bus-rows" className="label">
                Rows
              </label>
              <input
                id="bus-rows"
                type="number"
                min={1}
                max={20}
                required
                value={totalRows}
                onChange={(e) => setTotalRows(e.target.value)}
                placeholder="8"
                className="input font-mono"
              />
            </div>
            <div>
              <label htmlFor="bus-left" className="label">
                Left cols
              </label>
              <input
                id="bus-left"
                type="number"
                min={1}
                max={3}
                required
                value={columnsLeft}
                onChange={(e) => setColumnsLeft(e.target.value)}
                className="input font-mono"
              />
            </div>
            <div>
              <label htmlFor="bus-right" className="label">
                Right cols
              </label>
              <input
                id="bus-right"
                type="number"
                min={1}
                max={3}
                required
                value={columnsRight}
                onChange={(e) => setColumnsRight(e.target.value)}
                className="input font-mono"
              />
            </div>
          </div>

          {/* Live Architectural Cabin Preview */}
          <div className="rounded-xl border border-line bg-dispatch p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
                Live Cabin Schematic
              </span>
              <span className="font-mono text-xs font-bold text-ink tabular-nums">
                {leftNum || 0}-{rightNum || 0} · {previewSeatsCount} seats
              </span>
            </div>

            {livePreviewSeats.length === 0 ? (
              <p className="py-8 text-center text-xs text-ink-secondary">
                Enter at least 1 row and 1 column on each side to preview seats.
              </p>
            ) : (
              <div className="flex max-h-[340px] justify-center overflow-auto py-1">
                <BusCabinMap
                  seats={livePreviewSeats}
                  bus={{
                    name: name.trim() || "Preview Coach",
                    columns_left: leftNum,
                    columns_right: rightNum,
                    total_seats: previewSeatsCount,
                  }}
                  previewOnly
                />
              </div>
            )}
          </div>

          <div className="mt-2 flex gap-2.5 border-t border-line pt-4">
            <button type="button" onClick={closeDrawer} className="btn-ghost flex-1">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !canSubmit}
              className="btn-primary flex-1"
            >
              {isSubmitting ? "Creating…" : "Create coach"}
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      {/* Existing Bus Blueprint Drawer */}
      <SlideOverDrawer
        isOpen={Boolean(previewBus)}
        onClose={() => setPreviewBus(null)}
        title={previewBus?.name ?? "Cabin Blueprint"}
        subtitle={
          previewBus
            ? `${previewBus.total_seats} seats · ${previewBus.columns_left}-${previewBus.columns_right} configuration`
            : undefined
        }
      >
        {previewBus && (
          <div className="flex flex-col items-center">
            <BusCabinMap seats={inspectedBusSeats} bus={previewBus} previewOnly />
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}
