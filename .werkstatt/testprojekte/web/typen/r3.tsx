import {ErrorBoundary} from "react-error-boundary";type Comment={id:string;text:string};declare function Skeleton():null;declare const commentsPromise:Promise<Comment[]>;
import { Suspense, use } from "react";

function Comments({ promise }: { promise: Promise<Comment[]> }) {
  const comments = use(promise);
  return <ul>{comments.map((c) => <li key={c.id}>{c.text}</li>)}</ul>;
}

<ErrorBoundary fallback={<p>Fehler beim Laden</p>}>
  <Suspense fallback={<Skeleton />}>
    <Comments promise={commentsPromise} />
  </Suspense>
</ErrorBoundary>;
