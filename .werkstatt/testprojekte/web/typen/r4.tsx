import {useTransition,useDeferredValue,Activity,ViewTransition,createContext,use} from "react";declare const setTab:(s:string)=>void;declare const query:string,tab:string,open:boolean;declare function Chat():null;declare function Panel():null;type Theme="a";export function D(){const [isPending, startTransition] = useTransition();
startTransition(() => setTab("posts")); // alte Ansicht bleibt bedienbar
const deferred = useDeferredValue(query); // langsame Liste hinkt nach, Eingabe bleibt flüssig
return <><Activity mode={tab === "chat" ? "visible" : "hidden"}>
  <Chat />
</Activity>

<ViewTransition>
  {open && <Panel />}
</ViewTransition>
</>}
const ThemeContext = createContext<Theme | null>(null);

export function useTheme() {
  const theme = use(ThemeContext);
  if (!theme) throw new Error("useTheme braucht <ThemeContext>");
  return theme;
}
type ButtonProps = React.ComponentProps<"button"> & { variant?: "primary" | "ghost" };

function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return <button className={`btn btn-${variant} ${className ?? ""}`} {...props} />;
}
