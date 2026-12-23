# Async, Web, Datenbank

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
        let user = result??; // Task-Fehler, dann eigener Fehler
        println!("{}", user.name);
    }

    tokio::time::timeout(Duration::from_secs(5), slow()).await??;
    Ok(())
}
```

- Ein Future tut nichts, bis es mit `.await` oder `spawn` läuft.
- `tokio::spawn` verlangt `Send + 'static`: Daten hineinverschieben oder `Arc` klonen.
- Nie blockieren: statt `std::thread::sleep` `tokio::time::sleep`, schwere Rechnung in `tokio::task::spawn_blocking`.
- Einen `std::sync::MutexGuard` nie über `.await` halten. Sperre in einem Block enden lassen oder, falls nötig, `tokio::sync::Mutex` nehmen.
- `select!` bricht die übrigen Zweige ab. Dort nur Futures verwenden, die Abbruch vertragen, z. B. `recv()`.

Kanäle: `mpsc` (viele Sender, ein Empfänger), `oneshot` (eine Antwort), `broadcast` (alle bekommen alles), `watch` (nur neuester Wert). Sauber beenden: `CancellationToken` aus `tokio-util` und `tokio::signal::ctrl_c()`.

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

- Pfade seit 0.8: `/{id}` und `/{*rest}`. Das alte `/:id` bricht beim Start ab.
- Der Extractor, der den Body liest (`Json`, `Form`), steht immer als **letzter** Parameter.
- Unklare Fehlermeldung bei einem Handler: `#[axum::debug_handler]` davorsetzen.
- CORS, Protokoll, Kompression, Zeitgrenzen: `tower-http` mit `.layer(…)`.

## sqlx

- `query!("…", id)` prüft SQL beim Übersetzen gegen die Datenbank. Für CI ohne Datenbank `cargo sqlx prepare` ausführen und `.sqlx/` einchecken.
- Werte nur mit `bind` übergeben, nie per `format!`.
- Migrationen: `sqlx migrate add <name>`, im Programm `sqlx::migrate!().run(&db).await?`.
- Transaktion: `let mut tx = db.begin().await?;`, ausführen auf `&mut *tx`, dann `tx.commit().await?`. Ohne `commit` wird zurückgerollt.

## reqwest

```rust
let client = reqwest::Client::builder().timeout(Duration::from_secs(10)).build()?;
let user: User = client.get(url).bearer_auth(token).send().await?.error_for_status()?.json().await?;
```

Den `Client` einmal anlegen und wiederverwenden. `error_for_status()` nicht vergessen: ein Status 404 ist sonst kein Fehler.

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
