"use client";

export default function PrintBoardButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded bg-brand px-3 py-2 text-white"
    >
      Print / Save as PDF
    </button>
  );
}
