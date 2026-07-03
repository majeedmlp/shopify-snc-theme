"use client";

import { useState } from "react";

import { useCart, useCartForm } from "../../lib/cart";

export function CartNote() {
  const { formProps, register } = useCartForm();
  const storedNote = useCart((state) => state.data.note ?? "");
  const notePending = useCart((state) => state.pending.note);
  const [draft, setDraft] = useState(storedNote);
  const [lastSynced, setLastSynced] = useState(storedNote);

  // Adjust the draft during render when the server note changes, but only while
  // no save is in-flight so we never clobber in-progress typing.
  if (!notePending && storedNote !== lastSynced) {
    setLastSynced(storedNote);
    setDraft(storedNote);
  }

  return (
    <form {...formProps()} className="space-y-1">
      <label htmlFor="cart-note" className="text-xs text-zinc-500">
        Order note
      </label>
      <textarea
        id="cart-note"
        {...register("note", { value: draft })}
        onChange={(event) => setDraft(event.currentTarget.value)}
        rows={2}
        className="w-full rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm dark:border-zinc-700"
      />
      <button
        type="submit"
        {...register("note-update")}
        className="text-xs underline"
      >
        {notePending ? "Saving…" : "Save note"}
      </button>
    </form>
  );
}
