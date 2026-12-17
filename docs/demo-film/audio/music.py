# MusicGen large on CUDA: three takes of a ~150 s bed, 30 s seed plus 20 s continuations on the last 10 s.
import sys, numpy as np, torch, soundfile as sf, time
from transformers import AutoProcessor, MusicgenForConditionalGeneration
name = "facebook/musicgen-large"
t0 = time.time()
proc = AutoProcessor.from_pretrained(name)
model = MusicgenForConditionalGeneration.from_pretrained(name, torch_dtype=torch.float32).to("cuda")
sr = model.config.audio_encoder.sampling_rate
print("loaded", round(time.time() - t0), "s", flush=True)
prompt = ("modern upbeat tech product launch music, clean electronic pop, crisp punchy drums, warm analog synth bass, "
          "bright plucked synth arpeggios, optimistic and confident, polished modern mix, steady groove, no vocals, 112 bpm")
target = float(sys.argv[1]) if len(sys.argv) > 1 else 150
for seed in (1, 2, 3):
    torch.manual_seed(seed)
    inp = proc(text=[prompt], padding=True, return_tensors="pt").to("cuda")
    audio = model.generate(**inp, max_new_tokens=1500, do_sample=True, guidance_scale=3.5)[0, 0].float().cpu().numpy()
    while len(audio) / sr < target:
        tail = audio[-int(10 * sr):]
        inp = proc(audio=[tail], sampling_rate=sr, text=[prompt], padding=True, return_tensors="pt").to("cuda")
        out = model.generate(**inp, max_new_tokens=1500, do_sample=True, guidance_scale=3.5)[0, 0].float().cpu().numpy()
        audio = np.concatenate([audio, out[len(tail):]])
    sf.write(f"/home/marimo/work/out/bed{seed}.wav", audio, sr)
    print("take", seed, round(len(audio) / sr), "s at", round(time.time() - t0), "s", flush=True)
