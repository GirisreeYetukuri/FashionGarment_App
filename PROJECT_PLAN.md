# Fashion Garment App Plan

## Goal

Build a lightweight full-stack web app for fashion designers to:

- upload garment inspiration images
- store AI-generated garment metadata
- search and filter the image library
- add designer annotations
- evaluate model output on a labeled test set

Frontend stack:

- React
- React Query
- Tailwind CSS

Backend stack:

- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- Docker for local database

## Proposed Repository Structure

```text
/client          React app
/server          Express API + Prisma
/eval            evaluation script + labeled test set
/tests           cross-app integration/e2e tests if needed
/docs            optional extra notes
README.md        setup + architecture + evaluation summary
docker-compose.yml
```

## High-Level Build Phases

1. Set up the monorepo structure and shared tooling.
2. Configure Dockerized PostgreSQL and Prisma.
3. Build the Express backend and define the first stable API contracts.
4. Build the React frontend shell against those real backend contracts.
5. Implement upload flow and image record creation.
6. Implement search, filters, and annotations.
7. Add AI classification integration.
8. Add evaluation workflow and test dataset support.
9. Add testing, polish, and final documentation.

## Step-By-Step Plan

### Step 1: Initialize the project structure

What to configure:

- Create `client`, `server`, `eval`, and `tests` folders.
- Add a root `package.json` with workspace support.
- Add a root `.gitignore`.
- Add a root `README.md` placeholder.

Why this first:

- It gives us a clean foundation before adding app-specific tooling.
- It keeps frontend and backend dependencies isolated.

Output of this step:

- Repo has a stable folder structure.
- We can run install commands from the root later.

### Step 2: Set up the backend app

What to configure:

- Create `server/package.json`.
- Configure Express server entrypoint.
- Add TypeScript or plain JavaScript decision.
- Add basic scripts such as `dev`, `start`, `prisma:generate`, `prisma:migrate`.

Recommendation:

- Use TypeScript in the backend for safer Prisma models and request/response typing.

Output of this step:

- Backend server can boot with a health route such as `GET /api/health`.

### Step 3: Configure Docker and PostgreSQL

What to configure:

- Add `docker-compose.yml` with a PostgreSQL service.
- Define database name, user, password, port mapping, and persistent volume.
- Add `.env` files for root or server-level configuration.

Suggested environment variables:

- `DATABASE_URL`
- `PORT`
- `CLIENT_URL`
- `OPENAI_API_KEY` or chosen AI provider key
- `UPLOAD_DIR` if storing images locally in dev

Output of this step:

- Database starts locally with one command.
- Prisma can connect to it.

### Step 4: Set up Prisma

What to configure:

- Initialize Prisma in the `server` app.
- Create the first schema and migration.
- Add Prisma client generation.
- Optionally add seed support.

Recommended initial data models:

- `Image`
- `AiClassification`
- `Annotation`
- `Tag`
- `ImageTag`

Suggested `Image` fields:

- `id`
- `imageUrl` or `imagePath`
- `originalFilename`
- `designerName`
- `capturedAt`
- `continent`
- `country`
- `city`
- `createdAt`
- `updatedAt`

Suggested `AiClassification` fields:

- `id`
- `imageId`
- `description`
- `garmentType`
- `style`
- `material`
- `colorPalette`
- `pattern`
- `season`
- `occasion`
- `consumerProfile`
- `trendNotes`
- `confidence`
- `rawModelOutput`

Suggested `Annotation` fields:

- `id`
- `imageId`
- `note`
- `createdBy`
- `createdAt`

Output of this step:

- Database schema is ready for CRUD operations.

### Step 5: Set up the backend app

What to configure:

- Create `server/package.json`.
- Configure Express server entrypoint.
- Add TypeScript or plain JavaScript decision.
- Add basic scripts such as `dev`, `start`, `prisma:generate`, `prisma:migrate`.
- Add global error handling and API route structure.

Recommendation:

- Use TypeScript in the backend for safer Prisma models and request/response typing.

Why backend first:

- The frontend in this project depends on real data contracts for uploads, image records, filters, AI metadata, and annotations.
- Defining backend routes and response shapes first will reduce rework on the frontend.

Recommended first routes:

- `GET /api/health`
- `GET /api/images`
- `GET /api/images/:id`
- `POST /api/images`
- `POST /api/images/:id/annotations`
- `GET /api/filters`

Output of this step:

- Backend server can boot locally and expose stable API contracts for the UI.

### Step 6: Decide image storage strategy

Recommended first version:

- Store uploaded image files locally on disk in development.
- Save the image path in PostgreSQL.

Why:

- Fastest way to get the core workflow running.
- Avoids early complexity from S3 or cloud storage.

Future upgrade path:

- Move to S3, Cloudinary, or another object store later.

Output of this step:

- Backend can accept uploads and persist file references.

### Step 7: Build the first backend endpoints

What to configure:

- File upload middleware with `multer`
- Validation for request payloads
- Service/controller separation
- Error handling middleware

Recommended initial routes:

- `GET /api/health`
- `POST /api/images`
- `GET /api/images`
- `GET /api/images/:id`
- `POST /api/images/:id/annotations`
- `GET /api/filters`

Behavior to support:

- upload image
- create DB record
- fetch image grid data
- fetch dynamic filter options from actual DB values

Output of this step:

- API supports the base library workflow without AI yet.

### Step 8: Set up the frontend app

What to configure:

- Create `client/package.json`.
- Use Vite for a fast React setup.
- Add React Query provider and app routing.
- Add Tailwind CSS configuration.
- Add an API client layer that targets the real backend endpoints from Steps 5 and 7.

Why frontend second:

- At this point the API shapes are already defined, so the frontend can be built against real contracts instead of placeholders.
- This keeps React Query hooks, form payloads, and filter state aligned with the backend model.

Recommended initial pages:

- Library page
- Upload page
- Image details drawer or page

Output of this step:

- Frontend runs locally and can call the backend health endpoint and initial image APIs.

### Step 9: Build the frontend foundation

What to configure:

- App layout
- API client layer
- React Query setup
- Tailwind design tokens and utility patterns

Recommended UI sections:

- top navigation
- upload area
- filter sidebar
- image grid
- image details panel

Recommended frontend modules:

- `features/images`
- `features/filters`
- `features/annotations`
- `components/ui`
- `lib/api`

Output of this step:

- Frontend displays uploaded records from the API.

### Step 10: Implement upload flow

What to configure:

- Upload form with image preview
- Metadata fields for designer and location/time context
- Mutation with React Query
- Success/error states

Minimum metadata to capture manually:

- designer name
- country/city
- captured month or date

Output of this step:

- User can upload an image and see it appear in the library.

### Step 11: Implement AI classification

What to configure:

- Server-side AI classification service
- Prompt that requests both natural language description and structured JSON output
- Parsing and validation of model output
- Storage of both parsed fields and raw response

Recommended workflow:

1. User uploads image.
2. Server stores file and creates image row.
3. Server sends image to the AI model.
4. Server parses response into structured attributes.
5. Server stores classification results.
6. Frontend refreshes image details.

Practical note:

- We should build the API so AI classification can be real or mocked.
- That lets us keep moving even before API keys are wired in.

Output of this step:

- Each uploaded image gets searchable AI metadata.

### Step 12: Implement search and dynamic filters

What to configure:

- Full-text search on description and annotations
- Filter state management in the UI
- Backend query building based on optional filters
- Dynamic filter option endpoint

Filter groups to support:

- garment type
- style
- material
- color palette
- pattern
- season
- occasion
- consumer profile
- trend notes
- continent
- country
- city
- year
- month
- designer

Output of this step:

- Designers can quickly narrow a large image library.

### Step 13: Implement designer annotations

What to configure:

- Notes and tags UI
- API endpoints for create/list annotations
- Clear distinction between AI data and human notes

Important product requirement:

- User annotations must be searchable and visually separate from AI-generated content.

Output of this step:

- App supports long-term knowledge capture beyond model output.

### Step 14: Add evaluation workflow

What to configure:

- `eval` folder with dataset metadata
- script to run classifier on 50-100 images
- manually labeled expected values
- comparison script for per-attribute accuracy

Suggested evaluation output:

- accuracy by garment type
- accuracy by style
- accuracy by material
- accuracy by occasion
- accuracy by location context
- notes on strengths, weaknesses, and next improvements

Output of this step:

- We satisfy the case study requirement for model evaluation.

### Step 15: Add tests

What to configure:

- Unit tests for model output parsing
- Integration tests for filtering
- End-to-end test for upload -> classify -> filter

Suggested tools:

- Backend unit/integration: Vitest or Jest + Supertest
- Frontend/component: Vitest + Testing Library
- E2E: Playwright

Output of this step:

- We cover the core workflow and reduce regression risk.

### Step 16: Final polish and documentation

What to configure:

- Complete `README.md`
- architecture notes
- local setup steps
- trade-offs and assumptions
- known limitations

README should clearly include:

- how to start Docker
- how to run DB migrations
- how to start backend
- how to start frontend
- how to run tests
- how evaluation works

Output of this step:

- Repo is easy to review and aligned with the assignment brief.

## Recommended Technical Decisions

### Frontend

- React with Vite
- React Query for server state
- Tailwind CSS for styling
- React Router for navigation
- Optional: `react-hook-form` for upload and annotation forms

### Backend

- Express.js
- Prisma ORM
- PostgreSQL in Docker
- Multer for uploads
- Zod for request and AI output validation

### Testing

- Vitest for unit tests
- Supertest for API tests
- Playwright for end-to-end tests

## Suggested Delivery Order

If we want the fastest path to a working demo with minimal rework, build in this order:

1. Repo scaffolding
2. Docker PostgreSQL
3. Prisma schema + migration
4. Express API with `GET /health`
5. Define initial `images`, `annotations`, and `filters` contracts
6. React app shell
7. Connect frontend to real backend endpoints
8. Upload image to backend
9. Library grid
10. Mock AI classification
11. Real AI integration
12. Search + filters
13. Annotations
14. Evaluation
15. Tests
16. README polish

## First Milestone We Should Build

Milestone 1:

- repo structure created
- Docker PostgreSQL running
- Prisma connected
- Express server running
- first API contracts defined for images and filters

Milestone 2:

- React app running
- health check from frontend to backend working
- frontend wired to initial backend endpoints

This sequencing is stronger because the frontend starts once the backend contracts are stable enough to build against.

## Notes On Scope Control

To stay aligned with the case study and keep it realistic within a short timebox:

- Start with local image storage, not cloud storage.
- Use a single-user workflow first.
- Keep authentication out unless explicitly needed.
- Implement AI metadata as one classification record per image.
- Support dynamic filters from database values instead of hardcoding.
- Make the first version reliable before making it visually elaborate.

## Backend-First Recommendation

For this project, backend-first is the better default because:

- upload flow depends on real file handling and persistence
- filter UI depends on actual queryable fields
- React Query hooks are easier to design once endpoint payloads are known
- Prisma schema naturally drives the shape of the app's core objects

The frontend should still start early, but only after the backend skeleton, database, and first response contracts are ready.

## What We Should Do Next

Next implementation step:

1. Create the monorepo folder structure and root workspace config.
2. Then set up Docker + PostgreSQL + Prisma.
3. Then create the Express backend skeleton before starting the frontend.

That gives us the strongest base for everything else.
