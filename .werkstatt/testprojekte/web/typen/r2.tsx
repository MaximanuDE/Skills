import { useActionState, useOptimistic } from "react";
import { useFormStatus } from "react-dom";

type FormState = { error?: string };

function SubmitButton() {
  const { pending } = useFormStatus(); // nur unterhalb des Formulars
  return <button disabled={pending}>{pending ? "Speichert …" : "Speichern"}</button>;
}

function NameForm({ save }: { save: (name: string) => Promise<string | null> }) {
  const [state, formAction] = useActionState(async (_prev: FormState, form: FormData): Promise<FormState> => {
    const error = await save(String(form.get("name")));
    return error ? { error } : {};
  }, {});

  return (
    <form action={formAction}>
      <label>Name <input name="name" required /></label>
      <SubmitButton />
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}

function Like({ likes, like }: { likes: number; like: () => Promise<void> }) {
  const [optimistic, addLike] = useOptimistic(likes, (n: number) => n + 1);
  return (
    <form action={async () => { addLike(null); await like(); }}>
      <button>{optimistic} Likes</button>
    </form>
  );
}
export {NameForm,Like}