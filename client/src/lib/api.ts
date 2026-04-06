import type { Annotation, FiltersResponse, ImageRecord } from "../types";

const API_BASE_URL = "http://localhost:4000";

async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message: string }).message)
        : "Request failed";
    throw new Error(message);
  }

  return payload as T;
}

type ApiEnvelope<T> = { data: T };

export async function fetchImages(query?: Record<string, string>) {
  const params = new URLSearchParams(query);
  const response = await fetch(`${API_BASE_URL}/api/images?${params.toString()}`);
  const payload = await parseJson<ApiEnvelope<ImageRecord[]>>(response);
  return payload.data;
}

export async function fetchFilters() {
  const response = await fetch(`${API_BASE_URL}/api/filters`);
  const payload = await parseJson<ApiEnvelope<FiltersResponse>>(response);
  return payload.data;
}

export async function uploadImage(formData: FormData) {
  const response = await fetch(`${API_BASE_URL}/api/images`, {
    method: "POST",
    body: formData,
  });

  const payload = await parseJson<ApiEnvelope<ImageRecord>>(response);
  return payload.data;
}

export async function createAnnotation(
  imageId: string,
  input: { note: string; createdBy?: string },
) {
  const response = await fetch(`${API_BASE_URL}/api/images/${imageId}/annotations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const payload = await parseJson<ApiEnvelope<Annotation>>(response);
  return payload.data;
}
