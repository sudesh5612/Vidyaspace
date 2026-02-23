import { Router } from "express";
import { requireAuth } from "@clerk/express";
import { syncUserWithOrg } from "../middleware/userSync";
import { InvitationController } from "./invitation.controller";

const router = Router();

/**
 * PUBLIC – SMTP test
 */
router.get("/testemail", InvitationController.testEmail);

router.use(requireAuth());
router.use(syncUserWithOrg);

router.post("/", InvitationController.create);
router.get("/verify/:token", InvitationController.verify);
router.post("/accept", InvitationController.accept);
router.get("/", InvitationController.list);
router.delete("/:id", InvitationController.delete);

export default router;
