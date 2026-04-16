# Fashion Garment App

A full-stack fashion inspiration library for uploading garment imagery, enriching it with AI-generated metadata, and searching the collection through structured filters and designer notes.

This project is built as a case-study style application with a React frontend, an Express API, PostgreSQL via Prisma, local file uploads, and optional Hugging Face-powered image classification.

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Architecture](#architecture)
- [Data Model](#data-model)
- [How the App Works](#how-the-app-works)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [API Summary](#api-summary)
- [Testing](#testing)
- [Current Status](#current-status)
- [Known Gaps and Next Steps](#known-gaps-and-next-steps)

## Overview

The application supports a lightweight workflow for fashion teams to:

- upload reference images
- capture manual context such as designer, location, season hint, notes, and tags
- run background AI classification on each image
- browse the library visually in a gallery
- search the library using keyword search and metadata-driven filters
- add designer annotations that remain distinct from AI output

The current implementation is backend-first and already includes a usable frontend for upload, gallery browsing, and search/filter workflows.

## Key Features

- Image upload with local file storage
- Background AI classification after upload
- Mock and Hugging Face classifier modes
- Search across titles, notes, filenames, AI descriptions, annotations, and tags
- Dynamic filters generated from the stored dataset
- Designer annotations per image
- Reusable tags with many-to-many image relationships
- PostgreSQL persistence with Prisma ORM
- Jest-based backend and frontend tests
- Playwright end-to-end coverage for the frontend flow
- Docker-based local PostgreSQL setup

## Tech Stack

### Frontend

- React 18
- TypeScript
- Vite
- TanStack Query
- Tailwind CSS

### Backend

- Node.js
- Express 5
- TypeScript
- Zod for validation
- Multer for file uploads

### Data and Infrastructure

- PostgreSQL 16
- Prisma ORM
- Docker Compose for local database runtime

### Testing

- Jest
- Testing Library
- Supertest
- Playwright

## Repository Structure

```text
client/   React application
server/   Express API, Prisma schema, and backend tests
docs/     Supplemental design and architecture notes
eval/     Evaluation-related notes and assets
tests/    Cross-app testing notes
```

## Architecture

At a high level, the system follows a simple three-layer flow:

1. The React client sends upload, query, and annotation requests to the Express API.
2. The Express server validates requests, persists records in PostgreSQL through Prisma, and stores image files on local disk.
3. After an upload succeeds, the server triggers background classification and writes structured AI metadata back to the database.

### Runtime Components

- `client`: single-page React application running on `http://localhost:5173`
- `server`: Express API running on `http://localhost:4000`
- `postgres`: Dockerized PostgreSQL instance exposed on `localhost:5433` by default
- `uploads`: local filesystem directory used for persisted image files

### Request Flow

#### Upload flow

1. A user uploads an image from the frontend.
2. The API stores the file in `server`'s configured upload directory.
3. An `Image` record is created in PostgreSQL.
4. Any user-provided tags are connected or created.
5. The API immediately returns the saved image record to the client.
6. A background classification job runs asynchronously.
7. The image is updated with either:
   - `classificationStatus=COMPLETED` plus an `AiClassification` record
   - `classificationStatus=FAILED` if classification fails

#### Search flow

1. The frontend fetches `/api/filters` to build filter controls dynamically.
2. The frontend fetches `/api/images` with query params based on selected filters.
3. The API composes a Prisma query spanning image metadata, AI metadata, annotations, and tags.
4. Matching records are returned with nested classification, annotations, and tag data.

### Frontend Architecture

The client is organized around three primary UI tabs:

- `Upload`: submit images and optional contextual metadata
- `Gallery`: browse the current image library
- `Search & Filter`: query the library using dynamic filters and keyword search

Data fetching is handled with TanStack Query. The client also polls when images are in `PENDING` classification status so the UI can update as background classification finishes.

### Backend Architecture

The server is a modular Express app with:

- route-level request handling in `server/src/routes`
- environment parsing in `server/src/config/env.ts`
- Prisma access through a shared client in `server/src/lib/prisma.ts`
- file upload handling in `server/src/lib/upload.ts`
- response shaping in `server/src/lib/image-response.ts`
- centralized error and not-found middleware
- AI classifier logic in `server/src/services/ai-classifier.ts`

## Data Model

The core database entities are:

- `Image`: the main uploaded asset and its manual metadata
- `AiClassification`: structured machine-generated metadata for an image
- `Annotation`: designer-authored notes attached to an image
- `Tag`: reusable tag values
- `ImageTag`: join table connecting images and tags

### Entity Relationships

- One `Image` can have one `AiClassification`
- One `Image` can have many `Annotation` records
- One `Image` can have many `Tag` records through `ImageTag`

### Image Fields Captured Today

- file path and public image URL
- original filename
- title
- designer name
- source
- capture timestamp
- season hint
- continent, country, city
- notes
- classification status

### AI Metadata Captured Today

- description
- garment type
- style
- material
- color palette
- pattern
- season
- occasion
- consumer profile
- trend notes
- location context
- confidence
- raw model output

## How the App Works

### Upload

The upload form currently accepts:

- image file
- title
- designer name
- captured date/time
- continent
- country
- city
- season hint
- comma-separated tags
- notes

Accepted file types currently include `jpeg`, `png`, `webp`, `heic`, and `heif`, with a configurable max file size.

### Classification Modes

The API supports three classifier modes:

- `AI_CLASSIFIER_MODE=auto`
  Uses Hugging Face when `HF_TOKEN` is configured, otherwise falls back to the mock classifier.
- `AI_CLASSIFIER_MODE=huggingface`
  Requires a valid `HF_TOKEN` and sends image content to the configured Hugging Face multimodal model.
- `AI_CLASSIFIER_MODE=mock`
  Always generates placeholder metadata locally without external inference.

The default multimodal model in the repo is:

`zai-org/GLM-4.5V:fastest`

### Search and Filter

The search experience currently supports filtering by:

- designer name
- continent
- country
- city
- classification status
- source
- garment type
- style
- material
- pattern
- season
- occasion
- consumer profile
- color palette
- trend notes
- tag
- year
- month

Keyword search spans:

- image title
- user notes
- original filename
- AI description
- annotation notes
- tag names

### Annotations and Tags

Users can add designer annotations to each image from the gallery UI. These notes are stored separately from AI metadata so manual design commentary remains distinct from automated classification output.

## Getting Started

### Prerequisites

- Node.js `22+`
- npm `10+`
- Docker Desktop or a compatible Docker runtime

### 1. Install dependencies

From the repository root:

```bash
npm install
```

### 2. Configure environment variables

Create the root environment file for Docker Compose:

```bash
cp .env.example .env
```

Create the server environment file:

```bash
cp server/.env.example server/.env
```

If you want real AI classification through Hugging Face, add your token to `server/.env`:

```env
HF_TOKEN=your_token_here
AI_CLASSIFIER_MODE=auto
```

If you want to stay fully local, set:

```env
AI_CLASSIFIER_MODE=mock
```

### 3. Start PostgreSQL

```bash
npm run db:up
```

This starts the local PostgreSQL container defined in [`docker-compose.yml`](/Users/girisree/FashionGarmentApp/docker-compose.yml).

### 4. Run Prisma migration

```bash
npm run prisma:migrate --workspace server
```

If needed, generate the Prisma client:

```bash
npm run prisma:generate --workspace server
```

### 5. Start the backend

In one terminal:

```bash
npm run dev:server
```

The API will be available at `http://localhost:4000`.

### 6. Start the frontend

In a second terminal:

```bash
npm run dev:client
```

The client will be available at `http://localhost:5173`.

### 7. Open the app

Visit:

`http://localhost:5173`

## Environment Variables

### Root `.env`

Used by Docker Compose for the local PostgreSQL container.

| Variable | Description | Default |
| --- | --- | --- |
| `POSTGRES_DB` | Database name | `fashion_garment_db` |
| `POSTGRES_USER` | Database user | `postgres` |
| `POSTGRES_PASSWORD` | Database password | `postgres` |
| `POSTGRES_PORT` | Host port mapped to PostgreSQL | `5433` |

### `server/.env`

Used by the Express API.

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | API port | `4000` |
| `CLIENT_URL` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `DATABASE_URL` | Prisma PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5433/fashion_garment_db?schema=public` |
| `UPLOAD_DIR` | Directory used for persisted uploads | `./uploads` |
| `MAX_FILE_SIZE_MB` | Max accepted upload size | `10` |
| `AI_CLASSIFIER_MODE` | `auto`, `huggingface`, or `mock` | `auto` |
| `HF_TOKEN` | Hugging Face access token | empty |
| `HF_BASE_URL` | Hugging Face router base URL | `https://router.huggingface.co/v1` |
| `HF_MULTIMODAL_MODEL` | Multimodal model identifier | `zai-org/GLM-4.5V:fastest` |

## Available Scripts

### Root scripts

| Script | Purpose |
| --- | --- |
| `npm run db:up` | Start PostgreSQL with Docker Compose |
| `npm run db:down` | Stop Docker Compose services |
| `npm run db:logs` | Tail PostgreSQL logs |
| `npm run dev:client` | Start the frontend |
| `npm run dev:server` | Start the backend |
| `npm run build` | Build client and server |
| `npm run lint` | Run placeholder lint scripts |
| `npm run test` | Run client and server test suites |

### Server scripts

Run from the repo root with `--workspace server` or inside `server/`.

| Script | Purpose |
| --- | --- |
| `npm run dev --workspace server` | Start server in watch mode |
| `npm run build --workspace server` | Compile TypeScript server build |
| `npm run test --workspace server` | Run backend tests |
| `npm run prisma:migrate --workspace server` | Run local development migrations |
| `npm run prisma:deploy --workspace server` | Apply migrations in deployment-style mode |
| `npm run prisma:generate --workspace server` | Generate Prisma client |
| `npm run prisma:studio --workspace server` | Open Prisma Studio |

### Client scripts

Run from the repo root with `--workspace client` or inside `client/`.

| Script | Purpose |
| --- | --- |
| `npm run dev --workspace client` | Start Vite dev server |
| `npm run build --workspace client` | Build the frontend |
| `npm run test --workspace client` | Run frontend unit tests |
| `npm run test:e2e --workspace client` | Run Playwright tests |

## API Summary

Base URL:

`http://localhost:4000`

### Health

- `GET /api/health`
  Returns API and database health.
- `GET /api/health/classifier`
  Returns classifier availability and reachability information.

### Images

- `GET /api/images`
  Lists images with optional filtering and search.
- `POST /api/images`
  Uploads an image and creates its record.
- `GET /api/images/:id`
  Fetches one image with AI metadata, annotations, and tags.
- `PATCH /api/images/:id`
  Updates image metadata and optionally replaces tags.

### Classification

- `POST /api/images/:id/classification`
  Upserts AI classification metadata manually or from an external workflow.

### Annotations

- `GET /api/images/:id/annotations`
  Lists annotations for one image.
- `POST /api/images/:id/annotations`
  Creates a designer annotation.
- `PATCH /api/annotations/:annotationId`
  Updates an annotation.
- `DELETE /api/annotations/:annotationId`
  Deletes an annotation.

### Tags

- `GET /api/tags`
  Lists all reusable tags.
- `POST /api/tags`
  Creates a tag if it does not exist.
- `POST /api/images/:id/tags`
  Attaches one or more tags to an image.

### Filters

- `GET /api/filters`
  Returns distinct filter values generated from stored data.

For deeper endpoint notes, see [`docs/API_DESIGN.md`](/Users/girisree/FashionGarmentApp/docs/API_DESIGN.md).

## Testing

### Run all tests

```bash
npm test
```

### Run backend tests only

```bash
npm run test --workspace server
```

### Run frontend tests only

```bash
npm run test --workspace client
```

### Run Playwright e2e tests

```bash
npm run test:e2e --workspace client
```

Current automated coverage includes:

- backend route and persistence behavior
- upload, classification, annotations, tags, filters, and search integration
- frontend upload, gallery, and search tab behavior

## Current Status

Implemented today:

- local PostgreSQL setup via Docker
- Prisma schema and initial migration
- Express API with image, classification, annotation, tag, filter, and health endpoints
- local upload storage and static upload serving
- background classification pipeline
- React frontend with upload, gallery, and search/filter tabs
- unit and integration test scaffolding on both client and server

## Known Gaps and Next Steps

Areas that are still intentionally lightweight or incomplete:

- no authentication or role-based access control yet
- no cloud object storage integration yet
- no production deployment configuration yet
- lint scripts are placeholders today
- no dedicated job queue for background classification yet
- API base URL is currently hardcoded in the client
- frontend editing flows for image metadata, tags, and annotation management can still be expanded

## Additional Notes

- Uploaded files are served from `/uploads`
- If a file is missing from disk, the API returns the record with `imageUrl: null`
- The frontend expects the backend to be available on `localhost:4000`
- The app is designed to work even without external AI credentials when using `mock` mode
