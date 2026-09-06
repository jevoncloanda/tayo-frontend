"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api/admin";
import { errorStatus } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { AdminModal } from "@/components/panel/AdminModal";
import { Cell, EmptyRow, PanelHeader, Row, Table, TableSkeleton } from "@/components/panel/Table";
import { Alert } from "@/components/ui/Alert";
import type { Bus } from "@/types";

const HEADERS = ["Name", "Seats", "Layout", "Created"];
const DEFAULT_COLUMNS = "2";

export default function PanelBusesPage() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [totalRows, setTotalRows] = useState("");
  const [columnsLeft, setColumnsLeft] = useState(DEFAULT_COLUMNS);
  const [columnsRight, setColumnsRight] = useState(DEFAULT_COLUMNS);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rowsNum = Number(totalRows);
  const leftNum = Number(columnsLeft);
  const rightNum = Number(columnsRight);
  const previewSeats =
    rowsNum > 0 && leftNum > 0 && rightNum > 0 ? rowsNum * (leftNum + rightNum) : 0;
  const canSubmit = name.trim() !== "" && rowsNum >= 1 && leftNum >= 1 && rightNum >= 1;

  useEffect(() => {
    let cancelled = false;

    adminApi
      .listBuses()
      .then((res) => {
        if (!cancelled) setBuses(res);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Couldn't load buses. Please refresh.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function closeModal() {
    setIsOpen(false);
    setName("");
    setTotalRows("");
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
      closeModal();
    } catch (err) {
      setFormError(
        errorStatus(err) === 409
          ? "A bus with this name already exists."
          : "Failed to create bus. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PanelHeader
        title="Buses"
        description="Each bus generates its own seat map from the row and column layout."
        action={
          <button type="button" onClick={() => setIsOpen(true)} className="btn-primary">
            + Create bus
          </button>
        }
      />

      {loadError && <Alert className="mb-4">{loadError}</Alert>}

      <Table headers={HEADERS}>
        {loading ? (
          <TableSkeleton colSpan={HEADERS.length} />
        ) : buses.length === 0 ? (
          <EmptyRow colSpan={HEADERS.length}>No buses yet — create the first one.</EmptyRow>
        ) : (
          buses.map((bus) => (
            <Row key={bus.id}>
              <Cell>{bus.name}</Cell>
              <Cell muted>{bus.total_seats}</Cell>
              <Cell muted nowrap>
                {bus.columns_left} | aisle | {bus.columns_right}
              </Cell>
              <Cell muted nowrap>
                {formatDate(bus.created_at)}
              </Cell>
            </Row>
          ))
        )}
      </Table>

      <AdminModal isOpen={isOpen} onClose={closeModal} title="Create bus">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && <Alert>{formError}</Alert>}

          <div>
            <label htmlFor="bus-name" className="label">
              Bus name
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

          <div>
            <label htmlFor="bus-rows" className="label">
              Total rows
            </label>
            <input
              id="bus-rows"
              type="number"
              min={1}
              required
              value={totalRows}
              onChange={(e) => setTotalRows(e.target.value)}
              placeholder="e.g. 10"
              className="input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="bus-left" className="label">
                Columns left
              </label>
              <input
                id="bus-left"
                type="number"
                min={1}
                required
                value={columnsLeft}
                onChange={(e) => setColumnsLeft(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="bus-right" className="label">
                Columns right
              </label>
              <input
                id="bus-right"
                type="number"
                min={1}
                required
                value={columnsRight}
                onChange={(e) => setColumnsRight(e.target.value)}
                className="input"
              />
            </div>
          </div>

          <p className="rounded-xl border border-line bg-ink-raised px-4 py-3 text-sm text-fg-muted">
            Layout{" "}
            <span className="font-medium text-fg">
              {columnsLeft || 0} | aisle | {columnsRight || 0}
            </span>{" "}
            → <span className="font-medium text-fg">{previewSeats} seats</span>
          </p>

          <button
            type="submit"
            disabled={isSubmitting || !canSubmit}
            className="btn-primary w-full"
          >
            {isSubmitting ? "Creating…" : "Create bus"}
          </button>
        </form>
      </AdminModal>
    </div>
  );
}
