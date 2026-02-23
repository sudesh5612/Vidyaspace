import { Request, Response } from "express";
import { InvitationRepository } from "./invitation.repository";
import { sendInvitationEmail } from "../utils/email";
import {
  sendSuccess,
  sendCreated,
  sendBadRequest,
  sendNotFound,
  sendInternalError,
} from "../utils/apiResponse";
import { v4 as uuidv4 } from "uuid";

export class InvitationController {
  // -------------------------
  // PUBLIC: SMTP test email
  // -------------------------
  static async testEmail(req: Request, res: Response): Promise<void> {
    try {
      const toEmail = process.env.EMAIL_USER;

      if (!toEmail) {
        throw new Error("EMAIL_USER missing in .env");
      }

      const testLink = "https://cbees.com/smtp-test-success";

      // ✅ reuse existing email.ts
      await sendInvitationEmail(toEmail, testLink);

      sendSuccess(res, { email: toEmail }, "SMTP is working (email.ts used)");
    } catch (error) {
      console.error("SMTP test failed:", error);
      sendInternalError(res, "SMTP test failed", "SMTP_TEST_FAILED");
    }
  }

// -------------------------
// Create invitation
// -------------------------
static async create(req: Request, res: Response): Promise<void> {
  try {
    const { invited_email, invited_role } = req.body;
    const user = req.user;
    const organization = req.activeOrganization;

    if (!user)
      return sendBadRequest(res, "User not authenticated", "USER_NOT_FOUND");

    if (!organization)
      return sendBadRequest(
        res,
        "No active organization",
        "NO_ACTIVE_ORGANIZATION"
      );

    if (!invited_email)
      return sendBadRequest(
        res,
        "invited_email is required",
        "MISSING_FIELDS"
      );

    // 1️⃣ Generate token
    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // 2️⃣ Save invite in DB
    const invite = await InvitationRepository.createInvitation({
      organizationId: organization.id,
      invitedEmail: invited_email,
      invitedRole: invited_role,
      inviteToken: token,
      invitedById: user.id,
      expiresAt,
    });

    // 3️⃣ Build invite link (used by email.ts)
    const inviteLink = `${process.env.FRONTEND_URL}/invite/verify/${token}`;

    // 4️⃣ Send invitation email
    await sendInvitationEmail(invited_email, inviteLink);

    // 5️⃣ Respond
    sendCreated(res, invite, "Invitation created & email sent");
  } catch (error) {
    console.error("Create invitation failed:", error);
    sendInternalError(
      res,
      "Failed to create invitation",
      "CREATE_INVITE_ERROR"
    );
  }
}


  // -------------------------
  // Verify invitation
  // -------------------------
  static async verify(req: Request, res: Response): Promise<void> {
    try {
      const token = req.params.token;
      const invite = await InvitationRepository.findValidInviteByToken(token);
      sendSuccess(res, invite, "Invitation verified");
    } catch (error) {
      console.error("Verify invitation failed:", error);
      sendNotFound(res, "Invalid or expired invitation", "INVITE_INVALID");
    }
  }

  // -------------------------
  // Accept invitation
  // -------------------------
  static async accept(req: Request, res: Response): Promise<void> {
    try {
      const user = req.user;
      if (!user)
        return sendBadRequest(res, "User not authenticated", "USER_NOT_FOUND");

      const token = req.body.token;
      if (!token)
        return sendBadRequest(res, "Token is required", "MISSING_FIELDS");

      const invite = await InvitationRepository.acceptInvitation(
        token,
        user.id
      );

      sendSuccess(res, { success: true }, "Invitation accepted");
    } catch (error) {
      console.error("Accept invitation failed:", error);
      sendBadRequest(res, "Failed to accept invitation", "INVITE_ACCEPT_ERROR");
    }
  }

  // -------------------------
  // List invitations
  // -------------------------
  static async list(req: Request, res: Response): Promise<void> {
    try {
      const organization = req.activeOrganization;
      if (!organization)
        return sendBadRequest(
          res,
          "No active organization",
          "NO_ACTIVE_ORGANIZATION"
        );

      const invites = await InvitationRepository.findByOrganization(
        organization.id
      );
      sendSuccess(res, invites, "Invitations retrieved");
    } catch (error) {
      console.error("List invitations failed:", error);
      sendInternalError(
        res,
        "Failed to fetch invitations",
        "FETCH_INVITES_ERROR"
      );
    }
  }

  // -------------------------
  // Delete invitation
  // -------------------------
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      const invitationId = req.params.id;
      await InvitationRepository.delete(invitationId);
      sendSuccess(res, { success: true }, "Invitation deleted");
    } catch (error) {
      console.error("Delete invitation failed:", error);
      sendInternalError(
        res,
        "Failed to delete invitation",
        "DELETE_INVITE_ERROR"
      );
    }
  }
}
