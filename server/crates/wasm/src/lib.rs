//! The WebAssembly boundary. Strings go in and out as UTF-8 JSON in linear memory.
//! The Forge function writes the input with `alloc`, calls an export, and reads the packed result.

use context_readiness_domain::plan::ship_plan;
use context_readiness_domain::types::{BlockerMap, ReadinessBrief};
use context_readiness_domain::{compute_brief, create_task_key, parse_snapshot, summarise_release};

/// Reserve `len` bytes for the caller to write an input string into.
#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buf: Vec<u8> = Vec::with_capacity(len);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

/// Hand a string to the caller as a packed pointer and length, length in the high 32 bits.
/// The module is instantiated per Forge invocation, so the leak ends with the invocation.
fn leak_string(s: String) -> u64 {
    let mut b = s.into_bytes();
    let ptr = b.as_mut_ptr() as u64;
    let len = b.len() as u64;
    std::mem::forget(b);
    (len << 32) | (ptr & 0xffff_ffff)
}

/// Read the caller's input, or `None` when it is not valid UTF-8.
///
/// # Safety
/// `ptr` must point at `len` initialised bytes, which holds when it came from `alloc`.
unsafe fn input<'a>(ptr: *const u8, len: usize) -> Option<&'a str> {
    std::str::from_utf8(std::slice::from_raw_parts(ptr, len)).ok()
}

fn error(code: &str) -> String {
    format!("{{\"error\":\"{code}\"}}")
}

/// Snapshot JSON in, readiness brief JSON out.
///
/// # Safety
/// `ptr` must point at `len` bytes written by the caller into memory from `alloc`.
#[no_mangle]
pub unsafe extern "C" fn compute_brief_wasm(ptr: *const u8, len: usize) -> u64 {
    let out = match input(ptr, len).and_then(parse_snapshot) {
        Some(snapshot) => serde_json::to_string(&compute_brief(&snapshot))
            .unwrap_or_else(|_| error("SERIALIZE_FAILED")),
        None => error("INVALID_SNAPSHOT"),
    };
    leak_string(out)
}

#[derive(serde::Deserialize)]
struct ReleaseInput {
    briefs: Vec<ReadinessBrief>,
    truncated: bool,
}

/// The briefs of a release and whether some work was left out in, one release summary out.
///
/// # Safety
/// `ptr` must point at `len` bytes written by the caller into memory from `alloc`.
#[no_mangle]
pub unsafe extern "C" fn summarise_release_wasm(ptr: *const u8, len: usize) -> u64 {
    let release = input(ptr, len).and_then(|text| serde_json::from_str::<ReleaseInput>(text).ok());
    let out = match release {
        Some(r) => serde_json::to_string(&summarise_release(&r.briefs, r.truncated))
            .unwrap_or_else(|_| error("SERIALIZE_FAILED")),
        None => error("INVALID_BRIEFS"),
    };
    leak_string(out)
}

/// A blocker map in, one ship plan out.
///
/// # Safety
/// `ptr` must point at `len` bytes written by the caller into memory from `alloc`.
#[no_mangle]
pub unsafe extern "C" fn ship_plan_wasm(ptr: *const u8, len: usize) -> u64 {
    let map = input(ptr, len).and_then(|text| serde_json::from_str::<BlockerMap>(text).ok());
    let out = match map {
        Some(map) => {
            serde_json::to_string(&ship_plan(&map)).unwrap_or_else(|_| error("SERIALIZE_FAILED"))
        }
        None => error("INVALID_MAP"),
    };
    leak_string(out)
}

/// Key material in, deterministic idempotency key out.
///
/// # Safety
/// `ptr` must point at `len` bytes written by the caller into memory from `alloc`.
#[no_mangle]
pub unsafe extern "C" fn create_task_key_wasm(ptr: *const u8, len: usize) -> u64 {
    leak_string(input(ptr, len).map(create_task_key).unwrap_or_default())
}
