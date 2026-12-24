import { slugify, slugifyTyping } from "@/lib/content/posts";

/**
 * register() options for a "Web address" box: whatever is typed, pasted or autofilled
 * becomes a valid address. Emptying the box hands it back to the name or title, and
 * leaving it empty fills it in from there (`getSource`).
 */
export function slugFieldOptions({
  getSource,
  setSlug,
  setSlugEdited,
}: {
  getSource: () => string;
  setSlug: (slug: string) => void;
  setSlugEdited: (edited: boolean) => void;
}) {
  return {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target;
      setSlugEdited(input.value !== "");
      // Leave a half-typed accent (such as ō) alone; leaving the box tidies it.
      if ((e.nativeEvent as InputEvent | undefined)?.isComposing) return;
      const tidy = slugifyTyping(input.value);
      if (tidy === input.value) return;
      const caret = slugifyTyping(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
      setSlug(tidy);
      if (document.activeElement === input) input.setSelectionRange(caret, caret);
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      const tidy = slugify(e.target.value) || slugify(getSource());
      if (tidy !== e.target.value) setSlug(tidy);
    },
  };
}
