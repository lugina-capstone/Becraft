"use client";

import * as React from "react";
import { toast } from "sonner";

import {
  purgeEventAction,
  purgeMaterialAction,
  purgeSummaryAction,
} from "@/app/(app)/organisasi/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

const NOUN = { event: "acara", material: "materi" } as const;

/** Tombol hapus permanen acara atau materi organisasi; judul diketik ulang sebagai konfirmasi. */
function PurgeButton({
  kind,
  id,
  title,
}: {
  kind: keyof typeof NOUN;
  id: string;
  title: string;
}) {
  const noun = NOUN[kind];
  const fieldId = `konfirmasi-${id}`;
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const [lines, setLines] = React.useState<string[]>();
  const [error, setError] = React.useState<string>();
  const [pending, startTransition] = React.useTransition();
  const matches = typed.trim() === title.trim();

  function show() {
    setTyped("");
    setError(undefined);
    setLines(undefined);
    setOpen(true);
    startTransition(async () => {
      const result = await purgeSummaryAction(kind, id);
      if (result.error) return setError(result.error);
      setLines(result.lines);
    });
  }

  function purge() {
    startTransition(async () => {
      const action = kind === "event" ? purgeEventAction : purgeMaterialAction;
      const result = await action(id, typed);
      if (result.error) return setError(result.error);
      toast.success(`${title} dihapus permanen.`);
      setOpen(false);
    });
  }

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        className="border-danger-200 text-danger-500 hover:bg-danger-50"
        onClick={show}
      >
        Hapus permanen
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus permanen {noun}?</DialogTitle>
            <DialogDescription>
              {title} akan dihapus dari sistem dan tidak bisa dikembalikan.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-danger-200 bg-danger-50 p-3 text-body text-danger-700">
            <p className="text-body-strong">Yang ikut terhapus</p>
            {lines ? (
              <ul className="mt-1 list-disc pl-5">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1">{error ? "Tidak bisa dimuat." : "Memuat…"}</p>
            )}
          </div>
          <FormField
            id={fieldId}
            label={`Ketik judul ${noun} untuk konfirmasi`}
            description="Akun peserta dan rubrik tidak ikut terhapus."
            error={error}
          >
            <Input
              id={fieldId}
              autoComplete="off"
              placeholder={title}
              value={typed}
              onChange={(event) => {
                setTyped(event.target.value);
                setError(undefined);
              }}
            />
          </FormField>
          <DialogFooter className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              disabled={!matches || !lines || pending}
              onClick={purge}
            >
              Hapus permanen
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { PurgeButton };
