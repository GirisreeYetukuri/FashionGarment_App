# Fashion Garment App

Backend-first implementation of the fashion garment classification and inspiration library case study.

## Planned Stack

- Frontend: React, React Query, Tailwind CSS
- Backend: Node.js, Express.js
- Database: PostgreSQL with Prisma ORM
- Local database runtime: Docker

## Repository Layout

```text
client/   React frontend
server/   Express API and Prisma schema
eval/     Evaluation scripts and labeled test data
tests/    Cross-app integration or e2e tests
docs/     Additional project notes
```

## Current Status

Project structure initialized. Database setup now includes Dockerized PostgreSQL and an initial Prisma schema.

## AI Classification Configuration

The server supports three classifier modes:

- `AI_CLASSIFIER_MODE=auto` uses Hugging Face when `HF_TOKEN` is present and falls back to a mock classifier otherwise.
- `AI_CLASSIFIER_MODE=huggingface` requires `HF_TOKEN` and sends uploaded images to the configured Hugging Face multimodal model.
- `AI_CLASSIFIER_MODE=mock` always uses local placeholder metadata generation.

Relevant server environment variables:

- `HF_TOKEN`
- `HF_BASE_URL`
- `HF_MULTIMODAL_MODEL`

Recommended Hugging Face model:

- `HF_MULTIMODAL_MODEL=zai-org/GLM-4.5V:fastest`

Hugging Face also supports policy suffixes like `:fastest`, `:cheapest`, and `:preferred` to let the router choose a provider automatically. `:fastest` picks the fastest available provider for that model.
