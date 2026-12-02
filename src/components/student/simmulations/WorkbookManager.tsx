"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Copy,
  FilePlus2,
  FolderOpen,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  createWorkbook,
  deleteWorkbook,
  duplicateWorkbook,
  saveWorkbook,
  subscribeWorkbooks,
  workbooksServerSnapshot,
  workbooksSnapshot,
  type Workbook,
} from "@/lib/simmulations/logicWorkbooks";

function timeLabel(value: string) {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function noopSubscribe() {
  return () => {};
}

function clientReady() {
  return true;
}

function serverReady() {
  return false;
}

export function WorkbookManager() {
  const router = useRouter();
  const workbooks = useSyncExternalStore(subscribeWorkbooks, workbooksSnapshot, workbooksServerSnapshot);
  const ready = useSyncExternalStore(noopSubscribe, clientReady, serverReady);
  const [newName, setNewName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  function handleCreate() {
    const book = createWorkbook(newName);
    saveWorkbook(book);
    setNewName("");
    router.push(`/dashboard/simmulations/logic-gates/workbooks/${book.id}`);
  }

  function startRename(book: Workbook) {
    setRenamingId(book.id);
    setRenameValue(book.name);
  }

  function commitRename() {
    if (!renamingId) return;
    const book = workbooks.find((item) => item.id === renamingId);
    if (!book) return;
    const name = renameValue.trim() || "Untitled circuit";
    saveWorkbook({ ...book, name });
    setRenamingId(null);
  }

  function handleDuplicate(book: Workbook) {
    saveWorkbook(duplicateWorkbook(book));
  }

  function handleDelete(id: string) {
    if (!window.confirm("Delete this workbook? This cannot be undone.")) return;
    deleteWorkbook(id);
    if (renamingId === id) setRenamingId(null);
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-6">
        <Link
          href="/dashboard/simmulations/logic-gates"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Logic Gates Lab
        </Link>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
            Your logic workbooks
          </span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Create a new empty circuit workspace, or open a workbook you made earlier. Everything is saved in this browser.
        </p>
      </header>

      <section className="mb-8 rounded-2xl border border-border bg-card/60 p-5">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <FilePlus2 className="h-4 w-4 text-primary" /> Create a new workbook
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Workbook name (optional)"
            className="min-w-0 flex-1 rounded-xl border border-border bg-background/70 px-3 py-2.5 text-sm text-foreground outline-none ring-primary/50 focus:ring-2"
          />
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            <FilePlus2 className="h-4 w-4" /> Create & open
          </button>
        </div>
      </section>

      <section>
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <BookOpen className="h-4 w-4 text-cyan-300" /> Earlier workbooks
        </p>
        {!ready ? (
          <p className="text-sm text-muted-foreground">Loading your workbooks…</p>
        ) : workbooks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/40 p-8 text-center">
            <p className="text-sm font-medium text-foreground">No workbooks yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create your first workbook above to open a blank circuit workspace with every logic gate ready to drag, drop and connect.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workbooks.map((book) => (
              <article key={book.id} className="rounded-2xl border border-border bg-card/60 p-4">
                {renamingId === book.id ? (
                  <div className="flex gap-2">
                    <input
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      autoFocus
                      onKeyDown={(event) => {
                        if (event.key === "Enter") commitRename();
                        if (event.key === "Escape") setRenamingId(null);
                      }}
                      className="min-w-0 flex-1 rounded-lg border border-border bg-background/70 px-2.5 py-1.5 text-sm outline-none ring-primary/50 focus:ring-2"
                    />
                    <button
                      type="button"
                      onClick={commitRename}
                      className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <h2 className="truncate text-sm font-semibold text-foreground">{book.name}</h2>
                )}
                <p className="mt-1 text-[11px] text-muted-foreground">Updated {timeLabel(book.updatedAt)}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/simmulations/logic-gates/workbooks/${book.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-400/15"
                  >
                    <FolderOpen className="h-3.5 w-3.5" /> Open
                  </Link>
                  <button
                    type="button"
                    onClick={() => startRename(book)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(book)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Copy className="h-3.5 w-3.5" /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(book.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 px-3 py-1.5 text-xs text-red-300 transition-colors hover:bg-red-400/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
