#![allow(unused)]
use std::collections::HashMap;
struct User{name:String,active:bool} #[derive(Debug,Clone,PartialEq)] struct Iban; impl std::fmt::Display for Iban{fn fmt(&self,f:&mut std::fmt::Formatter)->std::fmt::Result{Ok(())}}
#[derive(serde::Deserialize)] pub struct Config{port:u16} struct Order{paid:bool,amount:u32} enum AppError{NotFound(u32)} fn find(_:u32)->Option<User>{None}
fn longest_name(users: &[User]) -> Option<&str> {
    users.iter().map(|u| u.name.as_str()).max_by_key(|n| n.len())
}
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

fn t(id:u32)->Result<(),AppError>{let Some(user) = find(id) else {
    return Err(AppError::NotFound(id));
};

if let Some(user) = find(id) && user.active {
    println!("{}", user.name);
}
Ok(())}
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
fn it(orders:Vec<Order>,users:Vec<User>,text:&str){let total: u32 = orders.iter().filter(|o| o.paid).map(|o| o.amount).sum();
let names: Vec<_> = users.iter().map(|u| u.name.clone()).collect();
let parsed: Result<Vec<i32>, _> = "1,2,3".split(',').map(str::parse).collect();

let mut counts: HashMap<&str, usize> = HashMap::new();
for word in text.split_whitespace() {
    *counts.entry(word).or_default() += 1;
}
}
struct Parser<'a> { input: &'a str }

impl<'a> Parser<'a> {
    fn word(&mut self) -> &'a str {
        let (word, rest) = self.input.split_once(' ').unwrap_or((self.input, ""));
        self.input = rest;
        word
    }
}
fn th(data:&mut Vec<i32>){std::thread::scope(|s| {
    for chunk in data.chunks_mut(1000) {
        s.spawn(move || chunk.iter_mut().for_each(|x| *x *= 2));
    }
});
}
macro_rules! map {
    ($($key:expr => $value:expr),* $(,)?) => {
        ::std::collections::HashMap::from([$(($key, $value)),*])
    };
}
unsafe extern "C" {
    safe fn abs(value: i32) -> i32;
}

#[unsafe(no_mangle)]
pub extern "C" fn add(a: i32, b: i32) -> i32 { a + b }
fn main(){let _=map!{1=>2};}