# Async, web, database

## Tokio

```rust
#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let (a, b) = tokio::try_join!(load_user(1), load_orders(1))?;

    let mut set = tokio::task::JoinSet::new();
    for id in 0..10 {
        set.spawn(async move { load_user(id).await });
    }
    while let Some(result) = set.join_next().await {
        let user = result??; // task error, then our own error
        println!("{}", user.name);
    }

    tokio::time::timeout(Duration::from_secs(5), slow()).await??;
    Ok(())
}
```

- A future does nothing until it is run with `.await` or `spawn`.
- `tokio::spawn` requires `Send + 'static`: move data in or clone an `Arc`.
- Never block: `tokio::time::sleep` instead of `std::thread::sleep`, heavy computation in `tokio::task::spawn_blocking`.
- Never hold a `std::sync::MutexGuard` across `.await`. Let the lock end in a block or, if necessary, use `tokio::sync::Mutex`.
- `select!` cancels the remaining branches. Only use futures there that tolerate cancellation, e.g. `recv()`.

Channels: `mpsc` (many senders, one receiver), `oneshot` (one response), `broadcast` (everyone gets everything), `watch` (latest value only). Clean shutdown: `CancellationToken` from `tokio-util` and `tokio::signal::ctrl_c()`.

## axum 0.8

```rust
use axum::{Json, Router, extract::{Path, State}, http::StatusCode, response::{IntoResponse, Response}, routing::get};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;

#[derive(Clone)]
struct AppState { db: PgPool }

#[derive(Serialize, sqlx::FromRow)]
struct Todo { id: i64, title: String }

#[derive(Deserialize)]
struct NewTodo { title: String }

enum AppError { NotFound, Internal(anyhow::Error) }

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            Self::NotFound => StatusCode::NOT_FOUND.into_response(),
            Self::Internal(error) => {
                tracing::error!(?error);
                StatusCode::INTERNAL_SERVER_ERROR.into_response()
            }
        }
    }
}

impl<E: Into<anyhow::Error>> From<E> for AppError {
    fn from(error: E) -> Self { Self::Internal(error.into()) }
}

async fn show(State(state): State<AppState>, Path(id): Path<i64>) -> Result<Json<Todo>, AppError> {
    let todo = sqlx::query_as::<_, Todo>("SELECT id, title FROM todos WHERE id = $1")
        .bind(id)
        .fetch_optional(&state.db)
        .await?
        .ok_or(AppError::NotFound)?;
    Ok(Json(todo))
}

async fn create(State(state): State<AppState>, Json(body): Json<NewTodo>) -> Result<(StatusCode, Json<Todo>), AppError> {
    let todo = sqlx::query_as::<_, Todo>("INSERT INTO todos (title) VALUES ($1) RETURNING id, title")
        .bind(body.title)
        .fetch_one(&state.db)
        .await?;
    Ok((StatusCode::CREATED, Json(todo)))
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt::init();
    let db = PgPool::connect(&std::env::var("DATABASE_URL")?).await?;
    let app = Router::new()
        .route("/todos/{id}", get(show))
        .route("/todos", axum::routing::post(create))
        .with_state(AppState { db });
    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}
```

- Paths since 0.8: `/{id}` and `/{*rest}`. The old `/:id` panics at startup.
- The extractor that reads the body (`Json`, `Form`) is always the **last** parameter.
- Unclear error message for a handler: put `#[axum::debug_handler]` in front of it.
- CORS, logging, compression, timeouts: `tower-http` with `.layer(…)`.

## sqlx

- `query!("…", id)` checks SQL against the database at compile time. For CI without a database, run `cargo sqlx prepare` and commit `.sqlx/`.
- Pass values only with `bind`, never via `format!`.
- Migrations: `sqlx migrate add <name>`, in the program `sqlx::migrate!().run(&db).await?`.
- Transaction: `let mut tx = db.begin().await?;`, execute on `&mut *tx`, then `tx.commit().await?`. Without `commit` it is rolled back.

## reqwest

```rust
let client = reqwest::Client::builder().timeout(Duration::from_secs(10)).build()?;
let user: User = client.get(url).bearer_auth(token).send().await?.error_for_status()?.json().await?;
```

Create the `Client` once and reuse it. Do not forget `error_for_status()`: otherwise a 404 status is not an error.

## serde

```rust
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Settings {
    #[serde(default)]
    dark_mode: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    nickname: Option<String>,
}

#[derive(Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Event { Created { id: u64 }, Deleted { id: u64 } }
```
