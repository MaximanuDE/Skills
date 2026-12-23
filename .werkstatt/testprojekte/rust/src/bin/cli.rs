#![allow(unused)]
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
