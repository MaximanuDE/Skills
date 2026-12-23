type User={id:string;nickname?:string};declare const users:User[];declare const response:Response;declare function save(x:unknown):void;
type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; data: User[] };

function view(state: State): string {
  switch (state.status) {
    case "loading": return "Loading …";
    case "error": return state.message;
    case "success": return `${state.data.length} entries`;
    default: return state satisfies never; // reports missing cases
  }
}

const routes = {
  home: "/",
  user: "/user/:id",
} as const satisfies Record<string, `/${string}`>;
type RouteName = keyof typeof routes;
function isUser(value: unknown): value is User {
  return typeof value === "object" && value !== null && "id" in value;
}

function assertDefined<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value == null) throw new Error(`${name} fehlt`);
}

const names = users.map((u) => u.nickname).filter((n) => n !== undefined); // string[]
function pick<T, K extends keyof T>(source: T, keys: readonly K[]): Pick<T, K> {
  return Object.fromEntries(keys.map((key) => [key, source[key]])) as Pick<T, K>;
}

function createStore<const T extends readonly string[]>(keys: T, initial: NoInfer<T[number]>) {
  return { keys, current: initial };
}
type Editable<T> = { -readonly [K in keyof T]: T[K] };
type Handlers<T> = { [K in keyof T & string as `on${Capitalize<K>}`]: (value: T[K]) => void };
type ElementOf<T> = T extends readonly (infer E)[] ? E : never;
export {}