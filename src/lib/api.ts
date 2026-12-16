/**
 * FRONTEND ↔ BACKEND CONTRACT
 * ---------------------------------------------------------------------------
 * Every page/component calls this module only. Each function is a placeholder
 * until the backend team implements it (see FRONTEND-BACKEND-CONTRACT.md).
 *
 * Rules for the implementer:
 *  - Keep the exported name and signature; replace the body.
 *  - Queries (get*) return the view models from src/lib/types.ts.
 *  - Mutations return `{ ok: true }` or throw an ApiError with a code.
 *  - Never return Prisma models directly: map Decimal -> number, Date -> ISO.
 */

import type {
  ApiErrorCode,
  CategoryView,
  CharitiesAwaitingApprovalView,
  CreateDonationRequestInput,
  CreateFoodDriveInput,
  CreateOfferInput,
  CreateReservationInput,
  CurrentUser,
  DonationRequestView,
  FoodDriveDetailView,
  FoodDriveListItem,
  JoinFoodDriveInput,
  MembershipPlanView,
  MembershipView,
  OfferFilter,
  OfferListItem,
  PickupResultView,
  ProfileView,
  ReservationView,
  ReviewInput,
  Role,
  StoreOfferView,
  UpdateOfferInput,
  UpdateProfileInput,
} from "@/lib/types";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isFoodDriveOpen, validateFoodDrive, validateParticipation } from "@/lib/food-drive-rules";
import { isCancellationAllowed } from "@/lib/reservation-rules";
import * as offerService from "@/services/offer.service";
import * as reservationService from "@/services/reservation.service";

export class ApiError extends Error {
  constructor(
    public code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

class NotImplementedError extends Error {
  constructor(name: string) {
    super(`Backend nije implementiran: ${name}()`);
    this.name = "NotImplementedError";
  }
}

/** Placeholder for every query: returns an empty result until implemented. */
function empty<T>(name: string): T {
  void name;
  return [] as unknown as T;
}

/** Placeholder for every mutation: throws until implemented. */
function todo(name: string): never {
  throw new NotImplementedError(name);
}

/* ---------------------------------------------------------------- helpers */

/** ID prijavljenog korisnika iz Auth.js sesije; baca UNAUTHENTICATED ako nitko nije prijavljen. */
async function requireUserId(): Promise<string> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    throw new ApiError("UNAUTHENTICATED", "Za ovu radnju morate biti prijavljeni.");
  }
  return userId;
}

/** ID prodajnog mjesta prijavljenog korisnika; baca FORBIDDEN ako korisnik nema prodajno mjesto. */
async function requireStoreId(
  forbiddenMessage = "Samo prodajno mjesto može potvrditi preuzimanje.",
): Promise<string> {
  const userId = await requireUserId();
  const store = await prisma.store.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!store) {
    throw new ApiError("FORBIDDEN", forbiddenMessage);
  }
  return store.id;
}

/** Prisma ponuda (s prodajnim mjestom i kategorijom) -> OfferListItem: Decimal -> number, Date -> ISO. */
type OfferWithRelations = NonNullable<Awaited<ReturnType<typeof offerService.getOfferById>>>;

function toOfferListItem(offer: OfferWithRelations): OfferListItem {
  return {
    id: offer.id,
    title: offer.title,
    description: offer.description,
    offerType: offer.offerType,
    isDonation: offer.isDonation,
    price: Number(offer.price),
    originalPrice: offer.originalPrice === null ? null : Number(offer.originalPrice),
    availableQuantity: offer.availableQuantity,
    status: offer.status,
    pickupStart: offer.pickupStart.toISOString(),
    pickupEnd: offer.pickupEnd.toISOString(),
    store: offer.store,
    category: offer.category,
  };
}

/** Datum iz obrasca (ISO ili datetime-local); baca INVALID_INPUT ako nije valjan. */
function parseDate(value: string, label: string): Date {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) {
    throw new ApiError("INVALID_INPUT", `${label} nije valjan datum.`);
  }
  return date;
}

/* ---------------------------------------------------------------- session */

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) return null;

  return {
    id: user.id,
    name: user.name ?? null,
    email: user.email ?? null,
    image: user.image ?? null,
    role: user.role,
  };
}

export async function getMyProfile(): Promise<ProfileView | null> {
  // BACKEND: profile.service.ts -> getProfile(userId)
  return null;
}

export async function updateMyProfile(input: UpdateProfileInput): Promise<{ ok: true }> {
  // BACKEND: profile.service.ts -> updateProfile(userId, input)
  void input;
  return todo("updateMyProfile");
}

export async function setInitialRole(role: Role): Promise<{ ok: true }> {
  // BACKEND: auth/role.service.ts -> setInitialRole(userId, role)
  void role;
  return todo("setInitialRole");
}

/* ----------------------------------------------------------------- ponude */

export async function getCategories(): Promise<CategoryView[]> {
  // BACKEND: category.service.ts -> listCategories()
  return empty("getCategories");
}

export async function getActiveOffers(filter: OfferFilter = {}): Promise<OfferListItem[]> {
  const offers = await offerService.getActiveOffers({
    q: filter.q,
    categorySlug: filter.categorySlug,
    maxPrice: filter.maxPrice,
    storeId: filter.storeId,
    // Bez filtra prikazuju se i donacije; "samo donacije" sužava popis.
    ...(filter.donationOnly ? { isDonation: true } : {}),
  });
  return offers.map(toOfferListItem);
}

export async function getOfferById(id: string): Promise<OfferListItem | null> {
  const offer = await offerService.getOfferById(id);
  return offer ? toOfferListItem(offer) : null;
}

export async function getStoreOffers(): Promise<StoreOfferView[]> {
  // BACKEND: offer.service.ts -> getStoreOffers(storeId)
  return empty("getStoreOffers");
}

export async function createOffer(input: CreateOfferInput): Promise<{ ok: true }> {
  const storeId = await requireStoreId("Samo prodajno mjesto može objaviti ponudu.");
  const offerInput: offerService.CreateOfferInput = {
    storeId,
    categoryId: input.categoryId ?? null,
    title: input.title,
    description: input.description ?? null,
    offerType: input.offerType,
    price: input.price,
    originalPrice: input.originalPrice ?? null,
    quantity: input.quantity,
    isDonation: input.isDonation,
    pickupStart: parseDate(input.pickupStart, "Početak preuzimanja"),
    pickupEnd: parseDate(input.pickupEnd, "Kraj preuzimanja"),
  };

  // Poslovna pravila (F-006) provjerava offer.service; greške vraćamo kao INVALID_INPUT.
  const validation = offerService.validateOfferInput(offerInput);
  if (!validation.valid) {
    throw new ApiError("INVALID_INPUT", validation.error ?? "Neispravni podaci ponude.");
  }

  await offerService.createOffer(offerInput);
  return { ok: true };
}

export async function updateOffer(id: string, input: UpdateOfferInput): Promise<{ ok: true }> {
  // BACKEND: offer.service.ts -> updateOffer(storeId, id, input)
  void id;
  void input;
  return todo("updateOffer");
}

export async function withdrawOffer(id: string): Promise<{ ok: true }> {
  // BACKEND: offer.service.ts -> withdrawOffer(storeId, id)  (status = CANCELLED)
  void id;
  return todo("withdrawOffer");
}

/* ------------------------------------------------------------ rezervacije */

export async function createReservation(input: CreateReservationInput): Promise<{ ok: true }> {
  const userId = await requireUserId();
  await reservationService.createReservation({
    userId,
    offerId: input.offerId,
    quantity: input.quantity,
  });
  return { ok: true };
}

export async function cancelReservation(id: string): Promise<{ ok: true }> {
  // BACKEND: reservation.service.ts -> cancelReservation(userId, id)
  //          Pravilo: dopušteno samo > 1 h prije pickupEnd (P-04), vraća količinu.
  void id;
  return todo("cancelReservation");
}

export async function getUserReservations(): Promise<ReservationView[]> {
  const userId = await requireUserId();
  const reservations = await reservationService.getUserReservations(userId);

  return reservations.map((r) => {
    const isActive = r.status === "PENDING" || r.status === "CONFIRMED";
    return {
      id: r.id,
      status: r.status,
      totalAmount: Number(r.totalAmount),
      // Kod se prikazuje samo dok je rezervacija aktivna (NF-04).
      pickupCode: isActive ? r.pickupCode : null,
      expiresAt: r.expiresAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
      store: r.store,
      items: r.items.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        offerTitle: item.offer.title,
        offerType: item.offer.offerType,
      })),
      // Pravilo roka otkazivanja iz PR #32 (F-011, UC-05).
      canCancel: isActive && isCancellationAllowed(r.expiresAt),
      hasReview: r.review !== null,
    };
  });
}

export async function confirmPickup(pickupCode: string): Promise<PickupResultView> {
  const storeId = await requireStoreId();
  const reservation = await reservationService.confirmPickup({ storeId, pickupCode });
  return {
    id: reservation.id,
    storeName: reservation.store.name,
    // Reservation nema zaseban completedAt; updatedAt je trenutak potvrde preuzimanja.
    completedAt: reservation.updatedAt.toISOString(),
    items: reservation.items.map((item) => ({
      offerTitle: item.offer.title,
      quantity: item.quantity,
    })),
  };
}

export async function createReview(input: ReviewInput): Promise<{ ok: true }> {
  // BACKEND: review.service.ts -> createReview(userId, input)
  void input;
  return todo("createReview");
}

/* ---------------------------------------------------------------- donacije */

export async function getDonationOffers(): Promise<OfferListItem[]> {
  // BACKEND: offer.service.ts -> getActiveOffers({ isDonation: true })
  return empty("getDonationOffers");
}

export async function createDonationRequest(
  input: CreateDonationRequestInput,
): Promise<{ ok: true }> {
  // BACKEND: donation.service.ts -> createDonationRequest(charityId, input)
  void input;
  return todo("createDonationRequest");
}

export async function getMyDonationRequests(): Promise<DonationRequestView[]> {
  // BACKEND: donation.service.ts -> getCharityRequests(charityId)
  return empty("getMyDonationRequests");
}

export async function getStoreDonationRequests(): Promise<DonationRequestView[]> {
  // BACKEND: donation.service.ts -> getStoreRequests(storeId)
  return empty("getStoreDonationRequests");
}

export async function decideDonationRequest(
  id: string,
  decision: "APPROVED" | "REJECTED",
): Promise<{ ok: true }> {
  // BACKEND: donation.service.ts -> decideDonationRequest(storeId, id, decision)
  void id;
  void decision;
  return todo("decideDonationRequest");
}

/* ------------------------------------------------- akcije prikupljanja hrane */

/** Organizator (s nazivom prodajnog mjesta ili udruge) i broj prijava uz svaku akciju. */
const foodDriveInclude = {
  organizer: {
    select: {
      id: true,
      name: true,
      store: { select: { name: true } },
      charity: { select: { name: true } },
    },
  },
  _count: { select: { participations: true } },
} as const;

type FoodDriveWithRelations = Prisma.FoodDriveGetPayload<{ include: typeof foodDriveInclude }>;

function toFoodDriveListItem(drive: FoodDriveWithRelations): FoodDriveListItem {
  const { organizer } = drive;
  return {
    id: drive.id,
    title: drive.title,
    description: drive.description,
    neededItems: drive.neededItems,
    location: drive.location,
    startDate: drive.startDate.toISOString(),
    endDate: drive.endDate.toISOString(),
    organizer: {
      id: organizer.id,
      name: organizer.store?.name ?? organizer.charity?.name ?? organizer.name ?? "Organizator",
    },
    participantCount: drive._count.participations,
  };
}

/** Akciju organizira prodajno mjesto ili odobrena humanitarna organizacija (F-017). */
async function hasFoodDriveOrganizerRights(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { store: { select: { id: true } }, charity: { select: { isApproved: true } } },
  });
  return Boolean(user?.store) || user?.charity?.isApproved === true;
}

export async function getActiveFoodDrives(): Promise<FoodDriveListItem[]> {
  const drives = await prisma.foodDrive.findMany({
    where: { endDate: { gt: new Date() } },
    include: foodDriveInclude,
    orderBy: { startDate: "asc" },
  });
  return drives.map(toFoodDriveListItem);
}

export async function getFoodDriveById(id: string): Promise<FoodDriveDetailView | null> {
  const drive = await prisma.foodDrive.findUnique({ where: { id }, include: foodDriveInclude });
  if (!drive) return null;

  const session = await auth();
  const userId = session?.user?.id;
  const participation = userId
    ? await prisma.participation.findFirst({
        where: { foodDriveId: id, userId },
        select: { id: true, itemsDescription: true, createdAt: true },
      })
    : null;

  return {
    ...toFoodDriveListItem(drive),
    isOrganizer: userId === drive.organizedById,
    myParticipation: participation
      ? { ...participation, createdAt: participation.createdAt.toISOString() }
      : null,
  };
}

export async function canCreateFoodDrive(): Promise<boolean> {
  const session = await auth();
  const userId = session?.user?.id;
  return userId ? hasFoodDriveOrganizerRights(userId) : false;
}

export async function createFoodDrive(
  input: CreateFoodDriveInput,
): Promise<{ ok: true; id: string }> {
  const userId = await requireUserId();
  if (!(await hasFoodDriveOrganizerRights(userId))) {
    throw new ApiError(
      "FORBIDDEN",
      "Akciju može organizirati samo prodajno mjesto ili odobrena humanitarna organizacija.",
    );
  }

  const draft = {
    title: input.title,
    description: input.description,
    location: input.location,
    startDate: parseDate(input.startDate, "Početak akcije"),
    endDate: parseDate(input.endDate, "Kraj akcije"),
  };
  const validation = validateFoodDrive(draft);
  if (!validation.ok) {
    throw new ApiError("INVALID_INPUT", validation.error);
  }

  const drive = await prisma.foodDrive.create({
    data: {
      organizedById: userId,
      title: draft.title.trim(),
      description: draft.description.trim(),
      neededItems: input.neededItems?.trim() || null,
      location: draft.location.trim(),
      startDate: draft.startDate,
      endDate: draft.endDate,
    },
  });
  return { ok: true, id: drive.id };
}

export async function joinFoodDrive(input: JoinFoodDriveInput): Promise<{ ok: true }> {
  const userId = await requireUserId();
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (user?.role !== "BUYER") {
    throw new ApiError("FORBIDDEN", "Na akciju se mogu prijaviti samo kupci.");
  }

  const validation = validateParticipation(input.itemsDescription);
  if (!validation.ok) {
    throw new ApiError("INVALID_INPUT", validation.error);
  }

  const drive = await prisma.foodDrive.findUnique({
    where: { id: input.foodDriveId },
    select: { endDate: true },
  });
  if (!drive) {
    throw new ApiError("NOT_FOUND", "Akcija ne postoji.");
  }
  if (!isFoodDriveOpen(drive.endDate)) {
    throw new ApiError("INVALID_INPUT", "Akcija je završila i prijave više nisu moguće.");
  }

  const existing = await prisma.participation.findFirst({
    where: { foodDriveId: input.foodDriveId, userId },
    select: { id: true },
  });
  if (existing) {
    throw new ApiError("INVALID_INPUT", "Već ste prijavljeni na ovu akciju.");
  }

  await prisma.participation.create({
    data: {
      foodDriveId: input.foodDriveId,
      userId,
      itemsDescription: input.itemsDescription.trim(),
    },
  });
  return { ok: true };
}

/* --------------------------------------------------------- članarine i admin */

export async function getMembershipPlans(): Promise<MembershipPlanView[]> {
  // BACKEND: membership.service.ts -> listPlans()
  return empty("getMembershipPlans");
}

export async function getMyMembership(): Promise<MembershipView | null> {
  // BACKEND: membership.service.ts -> getActiveMembership(storeId)
  return null;
}

export async function startMembershipCheckout(planId: string): Promise<{ ok: true }> {
  // BACKEND: membership.service.ts + payment provider (F-005)
  void planId;
  return todo("startMembershipCheckout");
}

export async function getPendingCharities(): Promise<CharitiesAwaitingApprovalView[]> {
  // BACKEND: admin.service.ts -> listPendingCharities()
  return empty("getPendingCharities");
}

export async function decideCharity(
  id: string,
  decision: "APPROVED" | "REJECTED",
): Promise<{ ok: true }> {
  // BACKEND: admin.service.ts -> approveCharity / rejectCharity
  void id;
  void decision;
  return todo("decideCharity");
}
