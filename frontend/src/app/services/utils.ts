import { HttpErrorResponse } from '@angular/common/http';

/** Local-date ISO string (yyyy-MM-dd), avoiding the UTC shift of toISOString(). */
export function toIsoDate(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Cannot reach the server. Please check that the backend is running.';
    }
    const body = err.error;
    if (body && typeof body.message === 'string') {
      return body.message;
    }
  }
  return 'Something went wrong. Please try again.';
}

export function fieldErrorsOf(err: unknown): Record<string, string> {
  if (err instanceof HttpErrorResponse && err.error && err.error.fieldErrors) {
    return err.error.fieldErrors as Record<string, string>;
  }
  return {};
}

export function amenityIcon(name: string): string {
  const icons: Record<string, string> = {
    WiFi: '📶',
    Pool: '🏊',
    Breakfast: '🍳',
    Gym: '🏋️',
    Spa: '💆',
    Parking: '🅿️',
    Restaurant: '🍽️',
    Coworking: '💻',
  };
  return icons[name] ?? '✔';
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const diff = new Date(checkOut + 'T00:00:00').getTime() - new Date(checkIn + 'T00:00:00').getTime();
  return Math.max(0, Math.round(diff / 86400000));
}

export function nextDayIso(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + 1);
  return toIsoDate(d);
}