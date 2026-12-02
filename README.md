# Oracle Practice

A governance and knowledge hub for an Oracle Fusion practice — track every project, its
health, module setups, process flows and UAT in one place, backed by a shared knowledge base.

This repository currently holds an **interactive HTML prototype** (`index.html`) with sample
data, built to shape the design before the production app is built.

## What it covers

- **Dashboard** — practice-wide KPIs (active projects, average setup %, UAT pass rate, open
  risks), project health cards sorted by RAG, and a cross-practice "Needs attention" list.
- **Projects** — drill into an engagement: Overview, Module setups, Process flows, UAT, and
  RAID (risks / actions / issues / decisions).
- **Setups** and **UAT** — cross-project rollups.
- **Knowledge base** — searchable articles: concepts, how-tos, known issues, decisions, SQL.
- Global search, light/dark theme, responsive layout.

## Run it

It is a single self-contained file — no build step.

- Open `index.html` directly in a browser, or
- Serve the folder: `python3 -m http.server` then open http://localhost:8000

## GitHub Pages

Because the app is a single `index.html` at the repo root, you can publish it with GitHub
Pages: **Settings → Pages → Source: Deploy from a branch → `main` / root**. It will then be
available at `https://javeedin.github.io/Oracle.Practice/`.

## Status

Prototype — the data is illustrative sample data, not a real portfolio. The intended
production build is a standalone app with its own storage and sign-in.
