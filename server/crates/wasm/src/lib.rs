use context_readiness_domain::{compute_brief, create_task_key, parse_snapshot};

#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let mut buf: Vec<u8> = Vec::with_capacity(len);
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

fn leak_string(s: String) -> u64 {
    let mut b = s.into_bytes();
    let ptr = b.as_mut_ptr() as u64;
    let len = b.len() as u64;
    std::mem::forget(b);
    (len << 32) | (ptr & 0xffff_ffff)
}

#[no_mangle]
pub extern "C" fn compute_brief_wasm(ptr: *const u8, len: usize) -> u64 {
    let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
    let out = match std::str::from_utf8(slice) {
        Ok(text) => match parse_snapshot(text) {
            Some(snapshot) => {
                let brief = compute_brief(&snapshot);
                serde_json::to_string(&brief).unwrap_or_else(|e| format!("{{\"error\":\"{}\"}}", e))
            }
            None => "{\"error\":\"invalid snapshot json\"}".to_string(),
        },
        Err(_) => "{\"error\":\"invalid utf8\"}".to_string(),
    };
    leak_string(out)
}

#[no_mangle]
pub extern "C" fn create_task_key_wasm(ptr: *const u8, len: usize) -> u64 {
    let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
    let out = match std::str::from_utf8(slice) {
        Ok(text) => create_task_key(text),
        Err(_) => String::new(),
    };
    leak_string(out)
}
