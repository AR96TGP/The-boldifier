# Unmix — credits and licences
- Separation model: CDX23 (Hybrid Transformer Demucs trained on Divide and Remaster) by ZFTurbo — MIT licence. Converted to ONNX (float16 weights, attention computed in chunks; same maths).
- Best quality model: BandIt Plus (band-split RNN, speech / music / effects) DnR checkpoint from the Music-Source-Separation-Training project by ZFTurbo — MIT licence. BandIt architecture by Karn N. Watcharasupat et al. Re-implemented here and converted to ONNX (float16 weights, RNNs run in groups; same maths).
- Demucs architecture: Meta Research — MIT licence (code).
- ONNX Runtime Web 1.31.1 — Microsoft, MIT licence (github.com/microsoft/onnxruntime).
- mediabunny 1.66.8 — Vanilagy and contributors, Mozilla Public License 2.0 (vendor/mediabunny-LICENSE.txt), used unmodified.
Everything runs in the browser; no audio leaves the device.
