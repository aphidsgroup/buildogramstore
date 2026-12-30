import { headers, cookies } from "next/headers";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import type { GlobalRole, MembershipRole } from "@prisma/client";

export const PIN_COOKIE_NAME = "bg_pin";
export const LOCALE_COOKIE_NAME = "bg_locale";
export const DEFAULT_DEMO_PIN = "600089";

export interface ActorContext {
  userId: string;
  email: string;
  name: string;
  globalRole: GlobalRole;
  organisationId: string;
  organisationName: string;
  membershipRole: MembershipRole;
}

/**
 * Resolve current authenticated user session and guarantee a personal Organisation + Membership exists.
 * Never trusts role or organisationId from client headers or body.
 */
export async function getOptionalActor(reqHeaders?: Headers): Promise<ActorContext | null> {
  try {
    const h = reqHeaders ?? (await headers());
    const session = await auth.api.getSession({ headers: h });
    if (!session?.user?.id) return null;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        memberships: {
          include: { organisation: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!user) return null;

    let membership = user.memberships[0];
    if (!membership) {
      const org = await prisma.organisation.create({
        data: {
          name: `${user.name}'s Workspace`,
          type: "PERSONAL",
          memberships: {
            create: {
              userId: user.id,
              role: "OWNER",
            },
          },
        },
        include: {
          memberships: {
            where: { userId: user.id },
            include: { organisation: true },
          },
        },
      });
      membership = org.memberships[0];
    }

    if (!membership) return null;

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      globalRole: user.globalRole,
      organisationId: membership.organisationId,
      organisationName: membership.organisation.name,
      membershipRole: membership.role,
    };
  } catch {
    return null;
  }
}

export async function getSelectedPinCode(): Promise<string> {
  const c = await cookies();
  const val = c.get(PIN_COOKIE_NAME)?.value?.trim();
  if (val && /^\d{6}$/.test(val)) return val;
  return DEFAULT_DEMO_PIN;
}

export async function getActiveLocale(): Promise<"en" | "ta"> {
  const c = await cookies();
  return c.get(LOCALE_COOKIE_NAME)?.value === "ta" ? "ta" : "en";
}
