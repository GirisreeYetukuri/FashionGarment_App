# API Design

This document maps the case-study requirements to backend endpoints.

## Core resources

- `Image`
- `AiClassification`
- `Annotation`
- `Tag`
- dynamic `Filter` values generated from stored data

## Endpoints

### Health

- `GET /api/health`
  - verifies the API is up
  - checks database connectivity through Prisma

### Images

- `GET /api/images`
  - list image records
  - supports filtering by:
    - `designerName`
    - `continent`
    - `country`
    - `city`
    - `classificationStatus`
    - `source`
    - `garmentType`
    - `style`
    - `material`
    - `pattern`
    - `season`
    - `occasion`
    - `consumerProfile`
    - `year`
    - `month`
    - `tag`
    - `search`

- `POST /api/images`
  - multipart upload endpoint
  - expected form fields:
    - `image`
    - `title`
    - `designerName`
    - `source`
    - `capturedAt`
    - `seasonHint`
    - `continent`
    - `country`
    - `city`
    - `notes`
    - `tags`

- `GET /api/images/:id`
  - fetch a single image with classification, annotations, and tags

- `PATCH /api/images/:id`
  - update image metadata
  - optional tags payload can replace current tag links

### AI classification

- `POST /api/images/:id/classification`
  - upserts AI-generated metadata
  - stores:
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
  - also updates image classification status

### Annotations

- `GET /api/images/:id/annotations`
  - list annotations for a specific image

- `POST /api/images/:id/annotations`
  - create a designer note for an image

- `PATCH /api/annotations/:annotationId`
  - update an annotation

- `DELETE /api/annotations/:annotationId`
  - delete an annotation

### Tags

- `GET /api/tags`
  - list all available tags

- `POST /api/tags`
  - create a reusable tag if it does not already exist

- `POST /api/images/:id/tags`
  - attach one or more existing/new tags to an image

### Filters

- `GET /api/filters`
  - returns distinct values generated from stored image and classification data
  - includes:
    - designer names
    - continents
    - countries
    - cities
    - season hints
    - classification statuses
    - sources
    - garment types
    - styles
    - materials
    - patterns
    - seasons
    - occasions
    - consumer profiles
    - color palettes
    - trend notes
    - tags
    - years
    - months

## Error handling strategy

- Zod validates request params, query strings, and bodies
- invalid payloads return `400`
- not found resources return `404`
- upload errors return `400`
- Prisma request failures return `400`
- unexpected server failures return `500`

## Notes

- Uploaded images are served from `/uploads`
- AI integration can call `POST /api/images/:id/classification` after model inference
- Search currently covers title, notes, filename, AI description, annotations, and tags
- Backend automated tests use `Jest` + `Supertest`
- Current end-to-end backend coverage exercises upload, classification, annotation, filter generation, and search
