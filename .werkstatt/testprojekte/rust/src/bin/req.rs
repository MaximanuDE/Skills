#![allow(unused)]
use std::time::Duration; use serde::{Serialize,Deserialize}; #[derive(Deserialize)] struct User{}
async fn f(url:&str,token:&str)->anyhow::Result<()>{let client = reqwest::Client::builder().timeout(Duration::from_secs(10)).build()?;
let user: User = client.get(url).bearer_auth(token).send().await?.error_for_status()?.json().await?;
Ok(())}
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
fn main(){}