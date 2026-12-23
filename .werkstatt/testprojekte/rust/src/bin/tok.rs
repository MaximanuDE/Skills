#![allow(unused)]
use std::time::Duration; struct User{name:String} async fn load_user(_:i32)->anyhow::Result<User>{todo!()} async fn load_orders(_:i32)->anyhow::Result<()>{todo!()} async fn slow()->anyhow::Result<()>{todo!()}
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
