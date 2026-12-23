---
name: rust
description: Programming in Rust, as of Rust 1.100 and Edition 2024. Load for .rs files, Cargo.toml, borrow checker errors, lifetimes, traits, error handling, async with Tokio, axum, serde, clap, sqlx, tests or unsafe. Not for the game "Rust".
---

# Rust

As of: **Rust 1.100.1**, **Edition 2024**. Docs: https://doc.rust-lang.org, crates: https://docs.rs

More topics: [references/async-web.md](references/async-web.md) (Tokio, axum, sqlx, reqwest) and [references/advanced.md](references/advanced.md) (lifetimes, smart pointers, macros, unsafe, performance).

## Project

```bash
cargo new app            # new program, --lib for a library
cargo add serde -F derive
cargo check              # fast check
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

- `Cargo.lock` belongs in the repository.
- Multiple crates: `[workspace]` with `members`, shared versions under `[workspace.dependencies]`, `serde.workspace = true` in the member.

## Ownership and borrowing

1. Every value has exactly one owner. Assigning and passing **moves** it, unless the type is `Copy`.
2. At any one time, either any number of `&T` or exactly one `&mut T`.
3. A reference must not outlive its value.

```rust
fn longest_name(users: &[User]) -> Option<&str> {
    users.iter().map(|u| u.name.as_str()).max_by_key(|n| n.len())
}
```

| Parameter | Use for |
|---|---|
| `&str`, `&[T]`, `&Path` | reading only, also accepts `&String`, `&Vec<T>`, `&PathBuf` |
| `&mut T` | modifying |
| `T` | keeping, e.g. storing in a struct |
| `impl Into<String>` | convenient constructor |

### Fixing borrow checker errors

| Message | Cause | Fix |
|---|---|---|
| E0382 use of moved value | value has been moved | borrow (`&x`), change the order, `clone()` as a last resort |
| E0499, E0502 | two borrows overlap | end the borrow earlier, copy the value out first, split the struct |
| E0505 move out while borrowed | still borrowed | end the borrow first |
| E0507 cannot move out of borrow | moving out of `&mut` | `Option::take`, `mem::take`, `mem::replace` |
| E0597 does not live long enough | reference outlives the value | create the value further out or return ownership |
| E0716 temporary dropped | temporary value is dropped | keep it with `let` |

Structs should preferably own their data (`String` instead of `&str`). Use lifetimes in structs only for short-lived views.

## Types and patterns

```rust
#[derive(Debug, Clone, PartialEq)]
enum Payment {
    Cash,
    Card { last4: String },
    Transfer(Iban),
}

fn label(payment: &Payment) -> String {
    match payment {
        Payment::Cash => "cash".into(),
        Payment::Card { last4 } if last4 == "0000" => "Test card".into(),
        Payment::Card { last4 } => format!("Card …{last4}"),
        Payment::Transfer(iban) => format!("Transfer {iban}"),
    }
}

let Some(user) = find(id) else {
    return Err(AppError::NotFound(id));
};

if let Some(user) = find(id) && user.active {
    println!("{}", user.name);
}
```

- Make invalid states impossible: an enum instead of several `bool`s and `Option`s, a dedicated type (`struct UserId(u64);`) instead of a bare number.
- Avoid `_ =>` with your own enums, then the compiler reports new variants.
- Let chains (`if let … && …`) exist only in Edition 2024.

## Error handling

```rust
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ConfigError {
    #[error("cannot read file {path}")]
    Read { path: String, #[source] source: std::io::Error },
    #[error("invalid JSON")]
    Parse(#[from] serde_json::Error),
}

pub fn load(path: &str) -> Result<Config, ConfigError> {
    let text = std::fs::read_to_string(path)
        .map_err(|source| ConfigError::Read { path: path.into(), source })?;
    Ok(serde_json::from_str(&text)?)
}
```

- **Library:** custom error types with `thiserror`. **Program:** `anyhow::Result` with `.context("…")`.
- `unwrap()` only in tests and prototypes. `expect("reason why this cannot happen")` for programming errors.
- `Option` to `Result`: `.ok_or(…)`, `.ok_or_else(|| …)`.

## Traits and generics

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

- `impl Trait` and generics are compiled per type (fast). `Box<dyn Trait>` is needed for mixed types in a list or parts that are swappable at runtime.
- Implementing a foreign trait for a foreign type is not possible (orphan rule): wrap it in your own type.
- Implement `From`, and you get `Into` for free. Common derives: `Debug, Clone, PartialEq, Eq, Hash, Default`.

## Iterators and collections

```rust
let total: u32 = orders.iter().filter(|o| o.paid).map(|o| o.amount).sum();
let names: Vec<_> = users.iter().map(|u| u.name.clone()).collect();
let parsed: Result<Vec<i32>, _> = "1,2,3".split(',').map(str::parse).collect();

let mut counts: HashMap<&str, usize> = HashMap::new();
for word in text.split_whitespace() {
    *counts.entry(word).or_default() += 1;
}
```

- `iter()` borrows, `iter_mut()` borrows mutably, `into_iter()` consumes.
- Iterators do nothing until `collect`, `sum`, `for` or similar consumes them.
- Removing while iterating: `vec.retain(|x| …)`.
- `HashMap` is unordered, `BTreeMap` is sorted.

Text: `String` is UTF-8. `s[0]` does not exist, `s.len()` counts bytes. Access characters via `s.chars()`.

Numbers: overflow panics in debug builds and wraps around in release builds. `checked_add`, `saturating_sub` or `wrapping_mul` state what is meant. Convert with `u32::try_from(x)?` instead of `as`, which silently truncates.

## Modules

```
src/
├── main.rs       startup only
├── lib.rs        pub mod config; pub mod user;
├── config.rs
├── user.rs       mod store;
└── user/store.rs
```

Everything is private until preceded by `pub`. `pub(crate)` applies only within your own crate. Put logic in `lib.rs` so tests can reach it.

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

Tests of the public interface live in `tests/*.rs`. Code examples in `///` comments also run as tests. Async: `#[tokio::test]`.

## Command line

```rust
use clap::{Parser, Subcommand};

#[derive(Parser)]
#[command(version, about)]
struct Cli {
    /// More output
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

## New features that online examples often miss

- **Edition 2024:** `gen` is reserved, `unsafe extern "C" { … }`, `#[unsafe(no_mangle)]`, `static mut` references are forbidden, `impl Trait` as a return type captures all lifetimes (restrict with `+ use<'a, T>`). Migrate with `cargo fix --edition`.
- `async fn` in traits works without an extra crate. `dyn Trait` still needs `async-trait` or `Box::pin`.
- `std::sync::LazyLock` and `OnceLock` replace `lazy_static` and `once_cell`.
- Async closures: `async || { … }`.
- The type `!` (never returns) has been generally usable since 1.100.
