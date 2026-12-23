# Fortgeschrittenes Rust

## Lifetimes

```rust
struct Parser<'a> { input: &'a str }

impl<'a> Parser<'a> {
    fn word(&mut self) -> &'a str {
        let (word, rest) = self.input.split_once(' ').unwrap_or((self.input, ""));
        self.input = rest;
        word
    }
}
```

- Eine Lifetime verlängert nichts, sie beschreibt nur, was wovon abhängt.
- Weglassen geht, wenn es genau eine Eingabe-Referenz oder `&self` gibt.
- `T: 'static` heißt „enthält keine geliehenen Daten“, nicht „lebt ewig“. `String` erfüllt das.
- Struct, das auf sich selbst verweist: geht nicht. Stattdessen Indizes speichern.

## Smart Pointer

| Typ | Zweck |
|---|---|
| `Box<T>` | Heap, rekursive Typen, `dyn Trait` |
| `Rc<T>` / `Arc<T>` | mehrere Besitzer, ein Thread / viele Threads |
| `Cell<T>`, `RefCell<T>` | Ändern trotz `&T`, `RefCell` prüft zur Laufzeit und bricht bei Verstoß ab |
| `Mutex<T>`, `RwLock<T>` | dasselbe über Threads |
| `Weak<T>` | verhindert Zyklen, z. B. Verweis auf Elternknoten |
| `Cow<'_, str>` | geliehen, nur bei Bedarf kopiert |

`Arc<Mutex<T>>` ist die Lösung für geteilten Zustand. Sperre so kurz wie möglich halten. Reicht ein Zähler, `AtomicU64` nehmen.

## Threads

```rust
std::thread::scope(|s| {
    for chunk in data.chunks_mut(1000) {
        s.spawn(move || chunk.iter_mut().for_each(|x| *x *= 2));
    }
});
```

`thread::scope` erlaubt geliehene Daten. Für parallele Rechnungen über Sammlungen ist `rayon` (`par_iter()`) am einfachsten.

- `Send`: darf den Thread wechseln. `Sync`: `&T` darf geteilt werden. `Rc` ist beides nicht.

## Generics im Detail

- Assoziierter Typ (`type Item;`), wenn es je Typ nur eine Umsetzung gibt, Generic (`From<T>`), wenn mehrere sinnvoll sind.
- `dyn Trait` verlangt Methoden ohne Generics und ohne `Self` als Rückgabe. Ausnahme mit `where Self: Sized`.
- Zustand im Typ: `struct Door<S> { _state: PhantomData<S> }` mit `Door<Open>` und `Door<Closed>` macht falsche Reihenfolgen zu Compilerfehlern.
- Konstanten: `struct Grid<const W: usize, const H: usize>([[u8; W]; H]);`

## Makros

```rust
macro_rules! map {
    ($($key:expr => $value:expr),* $(,)?) => {
        ::std::collections::HashMap::from([$(($key, $value)),*])
    };
}
```

Erst Funktion, dann Generic, dann Makro. Prozedurale Makros brauchen ein eigenes Crate mit `proc-macro = true`, `syn` und `quote`. Ergebnis ansehen mit `cargo expand`.

## unsafe

- `unsafe` schaltet Prüfungen nicht ab. Es erlaubt nur zusätzlich: rohe Zeiger lesen, unsafe-Funktionen aufrufen, `static mut`, unsafe-Traits, Felder von `union`.
- Block klein halten, darüber `// SAFETY:` mit der Begründung. Nach außen eine sichere Funktion anbieten.
- Mit Miri prüfen: `cargo +nightly miri test`.

```rust
unsafe extern "C" {
    safe fn abs(value: i32) -> i32;
}

#[unsafe(no_mangle)]
pub extern "C" fn add(a: i32, b: i32) -> i32 { a + b }
```

## Leistung

1. Mit `--release` messen, nie im Debug-Build.
2. Benchmarks mit `criterion` oder `divan`, Profil mit `samply` oder `cargo flamegraph`.
3. Meist hilft: weniger `clone` und `collect`, `Vec::with_capacity`, `&str` statt `String`, `BufReader` und `BufWriter`.

```toml
[profile.release]
lto = "thin"
codegen-units = 1
```

Langsames Übersetzen: `cargo check` statt `build`, weniger Features, großes Projekt in Workspace-Crates teilen, `cargo build --timings`.
