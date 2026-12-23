---
name: rust
description: Programmieren in Rust, Stand Rust 1.100 und Edition 2024. Laden bei .rs-Dateien, Cargo.toml, Fehlern des Borrow-Checkers, Lifetimes, Traits, Fehlerbehandlung, async mit Tokio, axum, serde, clap, sqlx, Tests oder unsafe. Nicht für das Spiel „Rust“.
---

# Rust

Stand: **Rust 1.100.1**, **Edition 2024**. Doku: https://doc.rust-lang.org, Crates: https://docs.rs

Weitere Themen: [references/async-web.md](references/async-web.md) (Tokio, axum, sqlx, reqwest) und [references/fortgeschritten.md](references/fortgeschritten.md) (Lifetimes, Smart Pointer, Makros, unsafe, Leistung).

## Projekt

```bash
cargo new app            # neues Programm, --lib für Bibliothek
cargo add serde -F derive
cargo check              # schnelle Prüfung
cargo clippy --all-targets -- -D warnings
cargo fmt
cargo test
cargo run --release
```

```toml
[package]
name = "app"
version = "0.1.0"
edition = "2024"
rust-version = "1.100"

[dependencies]
anyhow = "1"
clap = { version = "4", features = ["derive"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
thiserror = "2"
tokio = { version = "1", features = ["full"] }

[lints.clippy]
unwrap_used = "warn"
```

- `Cargo.lock` gehört ins Repository.
- Mehrere Crates: `[workspace]` mit `members`, gemeinsame Versionen unter `[workspace.dependencies]`, im Mitglied `serde.workspace = true`.

## Besitz und Ausleihen

1. Jeder Wert hat genau einen Besitzer. Zuweisen und Übergeben **verschiebt**, außer der Typ ist `Copy`.
2. Gleichzeitig entweder beliebig viele `&T` oder genau ein `&mut T`.
3. Eine Referenz darf nicht länger leben als der Wert.

```rust
fn longest_name(users: &[User]) -> Option<&str> {
    users.iter().map(|u| u.name.as_str()).max_by_key(|n| n.len())
}
```

| Parameter | Wofür |
|---|---|
| `&str`, `&[T]`, `&Path` | nur lesen, nimmt auch `&String`, `&Vec<T>`, `&PathBuf` |
| `&mut T` | ändern |
| `T` | behalten, z. B. in einem Struct ablegen |
| `impl Into<String>` | bequemer Konstruktor |

### Fehler des Borrow-Checkers lösen

| Meldung | Ursache | Lösung |
|---|---|---|
| E0382 use of moved value | Wert ist verschoben | ausleihen (`&x`), Reihenfolge ändern, zuletzt `clone()` |
| E0499, E0502 | zwei Ausleihen überschneiden sich | Ausleihe früher enden lassen, Wert vorher herauskopieren, Struct aufteilen |
| E0505 move out while borrowed | noch ausgeliehen | Ausleihe zuerst beenden |
| E0507 cannot move out of borrow | aus `&mut` verschieben | `Option::take`, `mem::take`, `mem::replace` |
| E0597 does not live long enough | Referenz überlebt den Wert | Wert weiter außen anlegen oder Besitz zurückgeben |
| E0716 temporary dropped | Zwischenwert stirbt | mit `let` festhalten |

Structs besitzen ihre Daten am besten selbst (`String` statt `&str`). Lifetimes in Structs nur für kurzlebige Sichten.

## Typen und Muster

```rust
#[derive(Debug, Clone, PartialEq)]
enum Payment {
    Cash,
    Card { last4: String },
    Transfer(Iban),
}

fn label(payment: &Payment) -> String {
    match payment {
        Payment::Cash => "bar".into(),
        Payment::Card { last4 } if last4 == "0000" => "Testkarte".into(),
        Payment::Card { last4 } => format!("Karte …{last4}"),
        Payment::Transfer(iban) => format!("Überweisung {iban}"),
    }
}

let Some(user) = find(id) else {
    return Err(AppError::NotFound(id));
};

if let Some(user) = find(id) && user.active {
    println!("{}", user.name);
}
```

- Ungültige Zustände unmöglich machen: Enum statt mehrerer `bool` und `Option`, eigener Typ (`struct UserId(u64);`) statt nackter Zahl.
- Bei eigenen Enums auf `_ =>` verzichten, dann meldet der Compiler neue Varianten.
- Let-Chains (`if let … && …`) gibt es nur in Edition 2024.

## Fehlerbehandlung

```rust
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ConfigError {
    #[error("Datei {path} nicht lesbar")]
    Read { path: String, #[source] source: std::io::Error },
    #[error("ungültiges JSON")]
    Parse(#[from] serde_json::Error),
}

pub fn load(path: &str) -> Result<Config, ConfigError> {
    let text = std::fs::read_to_string(path)
        .map_err(|source| ConfigError::Read { path: path.into(), source })?;
    Ok(serde_json::from_str(&text)?)
}
```

- **Bibliothek:** eigene Fehlertypen mit `thiserror`. **Programm:** `anyhow::Result` mit `.context("…")`.
- `unwrap()` nur in Tests und Prototypen. `expect("Grund, warum das nicht passieren kann")` bei Programmierfehlern.
- `Option` zu `Result`: `.ok_or(…)`, `.ok_or_else(|| …)`.

## Traits und Generics

```rust
pub trait Storage {
    fn get(&self, key: &str) -> Option<String>;

    fn get_or(&self, key: &str, default: &str) -> String {
        self.get(key).unwrap_or_else(|| default.to_owned())
    }
}

fn print_all(items: impl IntoIterator<Item = impl std::fmt::Display>) {
    for item in items {
        println!("{item}");
    }
}
```

- `impl Trait` und Generics werden je Typ übersetzt (schnell). `Box<dyn Trait>` braucht man für gemischte Typen in einer Liste oder austauschbare Teile zur Laufzeit.
- Fremder Trait für fremden Typ geht nicht (Orphan Rule): eigenen Typ darum legen.
- `From` umsetzen, `Into` kommt geschenkt. Übliche Ableitungen: `Debug, Clone, PartialEq, Eq, Hash, Default`.

## Iteratoren und Sammlungen

```rust
let total: u32 = orders.iter().filter(|o| o.paid).map(|o| o.amount).sum();
let names: Vec<_> = users.iter().map(|u| u.name.clone()).collect();
let parsed: Result<Vec<i32>, _> = "1,2,3".split(',').map(str::parse).collect();

let mut counts: HashMap<&str, usize> = HashMap::new();
for word in text.split_whitespace() {
    *counts.entry(word).or_default() += 1;
}
```

- `iter()` leiht aus, `iter_mut()` leiht änderbar, `into_iter()` verbraucht.
- Iteratoren tun nichts, bis `collect`, `sum`, `for` oder Ähnliches sie verbraucht.
- Beim Durchlaufen löschen: `vec.retain(|x| …)`.
- `HashMap` ist ungeordnet, `BTreeMap` sortiert.

Text: `String` ist UTF-8. `s[0]` gibt es nicht, `s.len()` zählt Bytes. Zeichen über `s.chars()`.

Zahlen: Überlauf bricht im Debug-Build ab und rechnet im Release-Build im Kreis weiter. `checked_add`, `saturating_sub` oder `wrapping_mul` sagen, was gemeint ist. Umwandeln mit `u32::try_from(x)?` statt `as`, das still abschneidet.

## Module

```
src/
├── main.rs       nur Start
├── lib.rs        pub mod config; pub mod user;
├── config.rs
├── user.rs       mod store;
└── user/store.rs
```

Alles ist privat, bis `pub` davorsteht. `pub(crate)` gilt nur im eigenen Crate. Logik in `lib.rs`, damit Tests sie erreichen.

## Tests

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_negative() {
        assert!(matches!(parse("-1"), Err(ParseError::Negative)));
    }

    #[test]
    fn reads_file() -> anyhow::Result<()> {
        assert_eq!(load("tests/data/ok.json")?.port, 8080);
        Ok(())
    }
}
```

Tests der öffentlichen Schnittstelle liegen in `tests/*.rs`. Codebeispiele in `///`-Kommentaren laufen als Test mit. Asynchron: `#[tokio::test]`.

## Kommandozeile

```rust
use clap::{Parser, Subcommand};

#[derive(Parser)]
#[command(version, about)]
struct Cli {
    /// Mehr Ausgaben
    #[arg(short, long)]
    verbose: bool,
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { name: String, #[arg(long, default_value_t = 1)] count: u32 },
    List,
}

fn main() -> anyhow::Result<()> {
    let cli = Cli::parse();
    match cli.command {
        Command::Add { name, count } => println!("{count} × {name}"),
        Command::List => {}
    }
    Ok(())
}
```

## Neuerungen, die Beispiele im Netz oft nicht kennen

- **Edition 2024:** `gen` ist reserviert, `unsafe extern "C" { … }`, `#[unsafe(no_mangle)]`, `static mut`-Referenzen sind verboten, `impl Trait` als Rückgabe fängt alle Lifetimes ein (einschränken mit `+ use<'a, T>`). Umstellen mit `cargo fix --edition`.
- `async fn` in Traits geht ohne Zusatz-Crate. Für `dyn Trait` braucht es weiterhin `async-trait` oder `Box::pin`.
- `std::sync::LazyLock` und `OnceLock` ersetzen `lazy_static` und `once_cell`.
- Async-Closures: `async || { … }`.
- Der Typ `!` (kehrt nie zurück) ist seit 1.100 allgemein nutzbar.
