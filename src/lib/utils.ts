import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type FlattenedError = {
  formErrors?: string[];
  fieldErrors?: Record<string, string[] | undefined>;
};

function isFlattenedError(value: unknown): value is FlattenedError {
  return typeof value === "object" && value !== null && ("formErrors" in value || "fieldErrors" in value);
}

export function getErrorMessage(error: unknown, fallback = "Ocorreu um erro") {
  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (Array.isArray(error)) {
    const message = error.filter((item): item is string => typeof item === "string" && item.trim().length > 0).join(", ");
    if (message) return message;
  }

  if (isFlattenedError(error)) {
    const formMessage = error.formErrors?.find(Boolean);
    if (formMessage) return formMessage;

    const fieldMessage = Object.values(error.fieldErrors ?? {})
      .flat()
      .find((message): message is string => typeof message === "string" && message.trim().length > 0);

    if (fieldMessage) return fieldMessage;
  }

  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }

  return fallback;
}
