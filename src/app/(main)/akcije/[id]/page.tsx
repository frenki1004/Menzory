import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CheckCircle2, MapPin, PackageOpen, Users } from "lucide-react";
import { joinFoodDriveAction } from "@/app/actions";
import { ActionForm } from "@/components/action-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getCurrentUser, getFoodDriveById } from "@/lib/api";
import { isFoodDriveOpen } from "@/lib/food-drive-rules";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function FoodDriveDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nova?: string }>;
}) {
  const [{ id }, { nova }] = await Promise.all([params, searchParams]);
  const [drive, user] = await Promise.all([getFoodDriveById(id), getCurrentUser()]);

  if (!drive) notFound();

  const open = isFoodDriveOpen(new Date(drive.endDate));

  return (
    <div className="mx-auto max-w-4xl">
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href="/akcije">
          <ArrowLeft className="size-4" />
          Natrag na akcije
        </Link>
      </Button>

      {nova === "1" ? (
        <Alert className="mb-4 border-primary/30 bg-accent">
          <CheckCircle2 className="size-4 text-primary" />
          <AlertDescription>Akcija je objavljena i vidljiva je kupcima.</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 md:grid-cols-[1.6fr_1fr] md:items-start">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{drive.title}</CardTitle>
            <p className="text-sm text-muted-foreground">Organizator: {drive.organizer.name}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-line text-sm leading-relaxed">{drive.description}</p>
            <dl className="grid gap-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4" />
                <dd>
                  {formatDateTime(drive.startDate)} – {formatDateTime(drive.endDate)}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="size-4" />
                <dd>{drive.location}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Users className="size-4" />
                <dd>Prijavljenih: {drive.participantCount}</dd>
              </div>
            </dl>
            {drive.neededItems ? (
              <div className="rounded-lg border bg-muted/40 p-4">
                <p className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <PackageOpen className="size-4" />
                  Potrebni proizvodi
                </p>
                <p className="whitespace-pre-line text-sm">{drive.neededItems}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sudjelovanje</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {!open ? (
              <p className="text-muted-foreground">Akcija je završila i prijave više nisu moguće.</p>
            ) : drive.isOrganizer ? (
              <p className="text-muted-foreground">
                Vi ste organizator ove akcije. Na nju je prijavljeno {drive.participantCount}{" "}
                sudionika.
              </p>
            ) : drive.myParticipation ? (
              <div className="space-y-2">
                <p className="flex items-center gap-2 font-medium text-primary">
                  <CheckCircle2 className="size-4" />
                  Prijavljeni ste na akciju
                </p>
                <p className="text-muted-foreground">Planirate donirati:</p>
                <p className="whitespace-pre-line">{drive.myParticipation.itemsDescription}</p>
              </div>
            ) : !user ? (
              <div className="space-y-3">
                <p className="text-muted-foreground">Za sudjelovanje u akciji morate biti prijavljeni.</p>
                <Button asChild size="sm">
                  <Link href="/auth/signin">Prijava</Link>
                </Button>
              </div>
            ) : user.role !== "BUYER" ? (
              <p className="text-muted-foreground">Na akcije se mogu prijaviti samo kupci.</p>
            ) : (
              <ActionForm action={joinFoodDriveAction} submitLabel="Prijavi se na akciju">
                <input type="hidden" name="foodDriveId" value={drive.id} />
                <div className="space-y-1.5">
                  <Label htmlFor="itemsDescription">Što planirate donirati? *</Label>
                  <Textarea
                    id="itemsDescription"
                    name="itemsDescription"
                    rows={4}
                    required
                    placeholder="npr. 2 kg tjestenine, 3 konzerve graha"
                  />
                </div>
              </ActionForm>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
