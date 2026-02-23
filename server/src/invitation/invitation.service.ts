import crypto from "crypto";
import { InvitationRepository, OrgRole } from "./invitation.repository";

export class InvitationService {
  static async createInvitation(input: {
    organizationId: string;
    email: string;
    role?: OrgRole;
    invitedById: string;
  }) {
    // 🔒 ROLE CHECK (same as Tests module)
    const membership =
      await InvitationRepository.findUserOrgMembership(
        input.invitedById,
        input.organizationId
      );

    if (!membership || !["ADMIN", "TEACHER"].includes(membership.role)) {
      throw new Error(
        "Access denied. Only organization admins or teachers can invite users."
      );
    }

    const existing =
      await InvitationRepository.findPendingInvite(
        input.email,
        input.organizationId
      );

    if (existing.length > 0) {
      throw new Error("Invitation already exists");
    }

    return InvitationRepository.createInvitation({
      organizationId: input.organizationId,
      invitedEmail: input.email,
      invitedRole: (input.role || "STUDENT") as OrgRole,
      inviteToken: crypto.randomBytes(32).toString("hex"),
      invitedById: input.invitedById,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
  }

  static verify(token: string) {
    return InvitationRepository.findValidInviteByToken(token);
  }

  static accept(token: string, userId: string) {
    return InvitationRepository.acceptInvitation(token, userId);
  }

  static list(organizationId: string) {
    return InvitationRepository.findByOrganization(organizationId);
  }

  static delete(invitationId: string) {
    return InvitationRepository.delete(invitationId);
  }
}
