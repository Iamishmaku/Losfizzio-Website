"use client";

import { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./Gestione.module.scss";

interface Props {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Richiesta di conferma prima di togliere un piatto. Con Esc o toccando fuori non succede niente. */
export function ConfirmDialog({ title, message, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.confirm}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div className={styles.confirmBody}>
        <h2 id="confirm-title">{title}</h2>
        <p>{message}</p>
        <div className={styles.formActions}>
          <Button type="button" variant="secondary" autoFocus onClick={onCancel}>
            Annulla
          </Button>
          <Button type="button" icon={<Trash2 />} onClick={onConfirm}>
            Sì, elimina
          </Button>
        </div>
      </div>
    </dialog>
  );
}
