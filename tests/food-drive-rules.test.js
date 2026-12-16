const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

// Čista domenska pravila učitavaju se izravno iz izvornog koda (Node type stripping),
// bez Prisme i bez žive baze.
const {
  validateFoodDrive,
  isFoodDriveOpen,
  validateParticipation,
} = require("../src/lib/food-drive-rules.ts");

const HOUR = 60 * 60 * 1000;
const NOW = new Date("2026-12-16T12:00:00.000Z");
const hoursFromNow = (hours) => new Date(NOW.getTime() + hours * HOUR);

const validDraft = {
  title: "Zimska akcija za pučku kuhinju",
  description: "Prikupljamo trajne namirnice.",
  location: "Ilica 10, Zagreb",
  startDate: hoursFromNow(1),
  endDate: hoursFromNow(48),
};

describe("Validacija nove akcije prikupljanja hrane", () => {
  test("prihvaća ispravnu akciju", () => {
    assert.deepEqual(validateFoodDrive(validDraft, NOW), { ok: true });
  });

  test("prihvaća akciju koja je već počela, a još nije završila", () => {
    const draft = { ...validDraft, startDate: hoursFromNow(-24) };
    assert.deepEqual(validateFoodDrive(draft, NOW), { ok: true });
  });

  test("odbija prazan naziv, opis ili lokaciju", () => {
    const cases = [
      ["title", "Naziv akcije je obavezan."],
      ["description", "Opis akcije je obavezan."],
      ["location", "Lokacija akcije je obavezna."],
    ];
    for (const [field, error] of cases) {
      const result = validateFoodDrive({ ...validDraft, [field]: "   " }, NOW);
      assert.deepEqual(result, { ok: false, error }, `polje ${field}`);
    }
  });

  test("odbija početak nakon kraja i početak jednak kraju", () => {
    const error = "Početak akcije mora biti prije njezina kraja.";
    const after = { ...validDraft, startDate: hoursFromNow(50) };
    const same = { ...validDraft, startDate: validDraft.endDate };
    assert.deepEqual(validateFoodDrive(after, NOW), { ok: false, error });
    assert.deepEqual(validateFoodDrive(same, NOW), { ok: false, error });
  });

  test("odbija akciju koja je već završila ili završava upravo sada", () => {
    const error = "Kraj akcije mora biti u budućnosti.";
    const past = { ...validDraft, startDate: hoursFromNow(-48), endDate: hoursFromNow(-1) };
    const endsNow = { ...validDraft, startDate: hoursFromNow(-48), endDate: NOW };
    assert.deepEqual(validateFoodDrive(past, NOW), { ok: false, error });
    assert.deepEqual(validateFoodDrive(endsNow, NOW), { ok: false, error });
  });
});

describe("Otvorenost akcije za prijave", () => {
  test("akcija je otvorena dok ne završi", () => {
    assert.equal(isFoodDriveOpen(hoursFromNow(1), NOW), true);
  });

  test("akcija je zatvorena u trenutku završetka i nakon njega", () => {
    assert.equal(isFoodDriveOpen(NOW, NOW), false);
    assert.equal(isFoodDriveOpen(hoursFromNow(-1), NOW), false);
  });
});

describe("Prijava kupca na akciju", () => {
  test("prihvaća opis planiranih proizvoda", () => {
    assert.deepEqual(validateParticipation("2 kg tjestenine, 3 konzerve"), { ok: true });
  });

  test("odbija prazan opis i opis od samih razmaka", () => {
    const error = "Navedite proizvode koje planirate donirati.";
    assert.deepEqual(validateParticipation(""), { ok: false, error });
    assert.deepEqual(validateParticipation("   "), { ok: false, error });
  });
});
