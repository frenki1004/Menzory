/**
 * Čista domenska pravila akcija prikupljanja hrane (F-017, F-018).
 *
 * Modul namjerno nema importa i koristi samo TypeScript sintaksu koja se može
 * izbrisati (type stripping), kako bi ga `node --test` mogao izravno učitati.
 */

export type RuleResult = { ok: true } | { ok: false; error: string };

export interface FoodDriveDraft {
  title: string;
  description: string;
  location: string;
  startDate: Date;
  endDate: Date;
}

/** Provjera podataka nove akcije (F-017). */
export function validateFoodDrive(draft: FoodDriveDraft, now: Date = new Date()): RuleResult {
  if (!draft.title.trim()) {
    return { ok: false, error: "Naziv akcije je obavezan." };
  }
  if (!draft.description.trim()) {
    return { ok: false, error: "Opis akcije je obavezan." };
  }
  if (!draft.location.trim()) {
    return { ok: false, error: "Lokacija akcije je obavezna." };
  }
  if (draft.startDate.getTime() >= draft.endDate.getTime()) {
    return { ok: false, error: "Početak akcije mora biti prije njezina kraja." };
  }
  if (draft.endDate.getTime() <= now.getTime()) {
    return { ok: false, error: "Kraj akcije mora biti u budućnosti." };
  }
  return { ok: true };
}

/** Akcija je otvorena za prijave dok nije završila (F-018). */
export function isFoodDriveOpen(endDate: Date, now: Date = new Date()): boolean {
  return endDate.getTime() > now.getTime();
}

/** Kupac mora navesti što planira donirati (F-018). */
export function validateParticipation(itemsDescription: string): RuleResult {
  if (!itemsDescription.trim()) {
    return { ok: false, error: "Navedite proizvode koje planirate donirati." };
  }
  return { ok: true };
}
