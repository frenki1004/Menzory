import Link from "next/link";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { canCreateFoodDrive, getActiveFoodDrives } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function FoodDrivesPage() {
  const [drives, canCreate] = await Promise.all([getActiveFoodDrives(), canCreateFoodDrive()]);

  return (
    <div>
      <PageHeader
        title="Akcije prikupljanja hrane"
        description="Pridružite se akcijama prodajnih mjesta i humanitarnih organizacija i donirajte hranu onima kojima je potrebna."
        actions={
          canCreate ? (
            <Button asChild size="sm">
              <Link href="/akcije/nova">+ Nova akcija</Link>
            </Button>
          ) : null
        }
      />

      {drives.length === 0 ? (
        <EmptyState
          title="Trenutačno nema aktivnih akcija"
          description="Kad prodajna mjesta ili humanitarne organizacije pokrenu akciju prikupljanja hrane, pojavit će se ovdje."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {drives.map((drive) => (
            <Link key={drive.id} href={`/akcije/${drive.id}`} className="group">
              <Card className="h-full transition-shadow group-hover:shadow-md">
                <CardHeader>
                  <CardTitle className="text-base">{drive.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{drive.organizer.name}</p>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4" />
                    {formatDateTime(drive.startDate)} – {formatDateTime(drive.endDate)}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="size-4" />
                    {drive.location}
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="size-4" />
                    Prijavljenih: {drive.participantCount}
                  </p>
                  {drive.neededItems ? (
                    <p className="line-clamp-2 text-foreground">Potrebno: {drive.neededItems}</p>
                  ) : null}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
