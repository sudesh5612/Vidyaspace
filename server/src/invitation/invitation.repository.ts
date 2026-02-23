import { and, eq, gt } from "drizzle-orm";
import db from "../config/database";
import { organizationInvitations, userOrganizations } from "../db/schema/users";
import { users } from "../db/schema/users";

export type OrgRole = "ADMIN" | "TEACHER" | "STUDENT";

export class InvitationRepository {
  // --------------------------------------------------
  //  Find pending invitation by email + org
  // --------------------------------------------------
  static async findPendingInvite(email: string, organizationId: string) {
    return db
      .select()
      .from(organizationInvitations)
      .where(
        and(
          eq(organizationInvitations.invitedEmail, email),
          eq(organizationInvitations.organizationId, organizationId),
          eq(organizationInvitations.status, "PENDING")
        )
      );
  }

  // --------------------------------------------------
  // 🔒 Get user role in organization (ROLE CHECK)
  // --------------------------------------------------
  static async findUserOrgMembership(userId: string, organizationId: string) {
    return db.query.userOrganizations.findFirst({
      where: and(
        eq(userOrganizations.userId, userId),
        eq(userOrganizations.organizationId, organizationId)
      ),
    });
  }

  // --------------------------------------------------
  // ➕ Create invitation
  // --------------------------------------------------
  static async createInvitation(input: {
    organizationId: string;
    invitedEmail: string;
    invitedRole: OrgRole;
    inviteToken: string;
    invitedById: string;
    expiresAt: Date;
  }) {
    const [invite] = await db
      .insert(organizationInvitations)
      .values({
        organizationId: input.organizationId,
        invitedEmail: input.invitedEmail,
        invitedRole: input.invitedRole,
        inviteToken: input.inviteToken,
        invitedById: input.invitedById,
        expiresAt: input.expiresAt,
        status: "PENDING",
      })
      .returning();

    return invite;
  }

  // --------------------------------------------------
  // ✅ Verify valid invitation by token
  // --------------------------------------------------
  static async findValidInviteByToken(token: string) {
    const invite = await db
      .select()
      .from(organizationInvitations)
      .where(
        and(
          eq(organizationInvitations.inviteToken, token),
          eq(organizationInvitations.status, "PENDING"),
          gt(organizationInvitations.expiresAt, new Date())
        )
      )
      .limit(1);

    if (!invite.length) {
      throw new Error("Invalid or expired invitation");
    }

    return invite[0];
  }

  // --------------------------------------------------
  //  Accept invitation
  // --------------------------------------------------
  // invitation.repository.ts
  static async acceptInvitation(token: string, userId: string) {
    return db.transaction(async (tx) => {
      // 1️⃣ Find the invitation
      const [invite] = await tx
        .select()
        .from(organizationInvitations)
        .where(
          and(
            eq(organizationInvitations.inviteToken, token),
            eq(organizationInvitations.status, "PENDING")
          )
        )
        .limit(1);

      if (!invite) {
        throw new Error("Invitation not found or already used");
      }

      // 2️⃣ Check if user is already in the organization
      const existingMembership = await tx
        .select()
        .from(userOrganizations)
        .where(
          and(
            eq(userOrganizations.userId, userId),
            eq(userOrganizations.organizationId, invite.organizationId)
          )
        )
        .limit(1);

      if (!existingMembership.length) {
        // 3️⃣ Insert only if not already a member
        await tx.insert(userOrganizations).values({
          userId,
          organizationId: invite.organizationId,
          role: invite.invitedRole,
        });
      }

      // 4️⃣ Mark invitation as accepted
      await tx
        .update(organizationInvitations)
        .set({
          status: "ACCEPTED",
          acceptedAt: new Date(),
          invitedUserId: userId,
        })
        .where(eq(organizationInvitations.id, invite.id));

      return invite;
    });
  }

  // --------------------------------------------------
  //  List invitations by organization
  // --------------------------------------------------
  static async findByOrganization(organizationId: string) {
    return db
      .select({
        id: organizationInvitations.id,
        invitedEmail: organizationInvitations.invitedEmail,
        invitedRole: organizationInvitations.invitedRole,
        status: organizationInvitations.status,
        expiresAt: organizationInvitations.expiresAt,
        createdAt: organizationInvitations.createdAt,
        invitedBy: users.email,
      })
      .from(organizationInvitations)
      .leftJoin(users, eq(users.id, organizationInvitations.invitedById))
      .where(eq(organizationInvitations.organizationId, organizationId))
      .orderBy(organizationInvitations.createdAt);
  }

  // --------------------------------------------------
  //  Delete invitation
  // --------------------------------------------------
  static async delete(invitationId: string) {
    await db
      .delete(organizationInvitations)
      .where(eq(organizationInvitations.id, invitationId));
  }
}
