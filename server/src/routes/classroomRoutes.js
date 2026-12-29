import { Router } from "express";
import * as classroomController from "../controllers/classroomController.js";
import { authenticate } from "../middleware/authenticate.js";

import * as actions from "../controllers/classroomActionController.js";
import { classroomSprintLimiter } from "../middleware/rateLimiters.js";

const router = Router();
router.get("/action-center", authenticate, actions.actionCenter);
router.get("/assignments/:id/sprint", authenticate, actions.getSprint);
router.post("/assignments/:id/sprint", authenticate, classroomSprintLimiter, actions.createSprint);
router.patch("/assignments/:id/sprint/:stepId", authenticate, actions.updateStep);

// No top-level auth on the router: /callback is hit directly by Google and
// carries identity via the signed `state` param, not a bearer token.
router.get("/callback", classroomController.callback);

router.get("/status", authenticate, classroomController.getStatus);
router.get("/connect", authenticate, classroomController.connect);
router.post("/sync", authenticate, classroomController.sync);
router.delete("/disconnect", authenticate, classroomController.disconnect);
router.get("/courses", authenticate, classroomController.listCourses);
router.get("/assignments", authenticate, classroomController.listAssignments);

export default router;
