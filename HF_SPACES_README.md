---
title: GMNI PRSM
emoji: "\u264A"
colorFrom: purple
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# GMNI PRSM — Free 24/7 Cloud Web App (Zero Impact on Older PCs)

Runs 100% in the browser with **nothing installed on your PC**. Close the tab and zero background processes or files remain.

## 3-Minute $0 Deployment on Hugging Face Spaces (Recommended: 2 vCPU / 16 GB RAM Free)

1. Go to https://huggingface.co/new-space and create a **Private** or **Public** Space:
   - **Space name:** `gmni-prsm`
   - **SDK:** `Docker` (Blank template)
   - **Hardware:** `CPU basic · 2 vCPU · 16 GB` (**FREE**)
2. Copy this file's contents into the Space's `README.md`, then upload/push this repo (`Dockerfile`, `.dockerignore`, `frontend/`, `backend/` — **never** upload `backend/.env`!).
   - Keep `backend/bundled_tts/leda_voice.safetensors` included so server-side Leda voice works locally on the free 16 GB CPU container with zero Gemini TTS quota burn.
3. In your Space **Settings -> Variables and secrets**, add:
   - **Secret `GMNI_ACCESS_PASSCODE`** = a private passcode only you & your brother know (locks the entire site so strangers can't burn your API keys)
   - **Secret `GEMINI_API_KEY`** = your free Gemini API key
   - Optional backup keys: `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
   - Optional free persistent DB across restarts: create a free Upstash Redis database and set `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (even without Upstash, **Backup / Restore JSON** buttons live right in the sidebar!).

Once the Space builds (~3 minutes), share the `https://<your-name>-gmni-prsm.hf.space` URL with your brother. On his 2015 Windows PC, **Safe Mode** turns on automatically (disabling heavy blur, continuous GPU animations, and eager video preloading).

> **Alternative ($0 Render Free Web Service):** Connect the repo on Render and deploy via `render.yaml` (`GMNI_DISABLE_LOCAL_POCKET_TTS=1` is pre-set so Render's 512 MB RAM tier runs cleanly using cloud Gemini Leda TTS).
