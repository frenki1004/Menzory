import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { createFoodDriveAction } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { canCreateFoodDrive } from "@/lib/api";
import { toDateTimeInput } from "@/lib/format";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function NewFoodDrivePage() {
  const canCreate = await canCreateFoodDrive();
  const start = new Date();
  const end = new Date(start.getTime() + 7 * DAY_MS);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Nova akcija prikupljanja hrane"
        description="Pokrenite akciju na koju se kupci mogu prijaviti i donirati hranu. Akcija je vidljiva do svog završetka."
      />

      {canCreate ? (
        <Card>
          <CardContent className="p-6">
            <ActionForm action={createFoodDriveAction} submitLabel="Objavi akciju">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="title">Naziv akcije *</Label>
                  <Input id="title" name="title" required placeholder="npr. Zimska akcija za pučku kuhinju" />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description">Opis *</Label>
                  <Textarea
                    id="description"
                    name="description"
                    rows={4}
                    required
                    placeholder="Kome je akcija namijenjena, kako se predaje hrana…"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="neededItems">Potrebni proizvodi</Label>
                  <Textarea
                    id="neededItems"
                    name="neededItems"
                    rows={3}
                    placeholder="npr. tjestenina, riža, konzerve, ulje, dječja hrana"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="location">Lokacija *</Label>
                  <Input id="location" name="location" required placeholder="npr. Ilica 10, Zagreb" />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="startDate">Početak *</Label>
                    <Input
                      id="startDate"
                      name="startDate"
                      type="datetime-local"
                      defaultValue={toDateTimeInput(start)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="endDate">Kraj *</Label>
                    <Input
                      id="endDate"
                      name="endDate"
                      type="datetime-local"
                      defaultValue={toDateTimeInput(end)}
                      required
                    />
                  </div>
                </div>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      ) : (
        <Alert className="border-amber-300 bg-amber-50">
          <AlertCircle className="size-4 text-amber-700" />
          <AlertDescription className="text-amber-900">
            Akciju može organizirati samo prodajno mjesto ili odobrena humanitarna organizacija.
          </AlertDescription>
        </Alert>
      )}

      <div className="mt-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/akcije">Natrag na akcije</Link>
        </Button>
      </div>
    </div>
  );
}
