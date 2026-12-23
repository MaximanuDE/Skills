# Advanced Rust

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

- A lifetime does not extend anything, it only describes what depends on what.
- It can be omitted if there is exactly one input reference or `&self`.
- `T: 'static` means "contains no borrowed data", not "lives forever". `String` satisfies this.
- A struct that references itself: not possible. Store indices instead.

## Smart pointers

| Type | Purpose |
|---|---|
| `Box<T>` | heap, recursive types, `dyn Trait` |
| `Rc<T>` / `Arc<T>` | multiple owners, one thread / many threads |
| `Cell<T>`, `RefCell<T>` | mutation despite `&T`, `RefCell` checks at runtime and panics on violation |
| `Mutex<T>`, `RwLock<T>` | the same across threads |
| `Weak<T>` | prevents cycles, e.g. a reference to the parent node |
| `Cow<'_, str>` | borrowed, copied only when needed |

`Arc<Mutex<T>>` is the solution for shared state. Hold the lock as briefly as possible. If a counter is enough, use `AtomicU64`.

## Threads

```rust
std::thread::scope(|s| {
    for chunk in data.chunks_mut(1000) {
        s.spawn(move || chunk.iter_mut().for_each(|x| *x *= 2));
    }
});
```

`thread::scope` allows borrowed data. For parallel computation over collections, `rayon` (`par_iter()`) is the easiest option.

- `Send`: may move to another thread. `Sync`: `&T` may be shared. `Rc` is neither.

## Generics in detail

- Associated type (`type Item;`) if there is only one implementation per type, generic (`From<T>`) if several make sense.
- `dyn Trait` requires methods without generics and without `Self` as the return type. Exempt a method with `where Self: Sized`.
- State in the type: `struct Door<S> { _state: PhantomData<S> }` with `Door<Open>` and `Door<Closed>` turns wrong ordering into compiler errors.
- Constants: `struct Grid<const W: usize, const H: usize>([[u8; W]; H]);`

## Macros

```rust
macro_rules! map {
    ($($key:expr => $value:expr),* $(,)?) => {
        ::std::collections::HashMap::from([$(($key, $value)),*])
    };
}
```

First a function, then a generic, then a macro. Procedural macros need their own crate with `proc-macro = true`, `syn` and `quote`. Inspect the result with `cargo expand`.

## unsafe

- `unsafe` does not turn off checks. It only additionally allows: reading raw pointers, calling unsafe functions, `static mut`, unsafe traits, fields of a `union`.
- Keep the block small, with `// SAFETY:` and the justification above it. Expose a safe function to the outside.
- Check with Miri: `cargo +nightly miri test`.

```rust
unsafe extern "C" {
    safe fn abs(value: i32) -> i32;
}

#[unsafe(no_mangle)]
pub extern "C" fn add(a: i32, b: i32) -> i32 { a + b }
```

## Performance

1. Measure with `--release`, never in a debug build.
2. Benchmarks with `criterion` or `divan`, profiling with `samply` or `cargo flamegraph`.
3. What usually helps: fewer `clone` and `collect` calls, `Vec::with_capacity`, `&str` instead of `String`, `BufReader` and `BufWriter`.

```toml
[profile.release]
lto = "thin"
codegen-units = 1
```

Slow compilation: `cargo check` instead of `build`, fewer features, split a large project into workspace crates, `cargo build --timings`.
