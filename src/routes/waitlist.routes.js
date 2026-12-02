const express = require("express");
const waitlistService = require("../services/waitlistService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");

const router = express.Router();
const staffOnly = [demoAuth, requireRole("staff")];

// API-01 (US-06). Không ghép ...req.body (tránh HT-GAP-07).
router.post("/waitlist", ...staffOnly, async (req, res, next) => {
  try {
    const body = req.body || {};
    const entry = await waitlistService.addEntry({
      patientId: body.patientId,
      specializationId: body.specializationId,
      doctorId: body.doctorId,
      priority: body.priority,
      createdBy: req.user.id,
    });
    res.status(201).json({ data: entry });
  } catch (error) {
    next(error);
  }
});

// API-02 (US-08)
router.get("/waitlist", ...staffOnly, async (req, res, next) => {
  try {
    res.json({ data: await waitlistService.listEntries({ status: req.query.status }) });
  } catch (error) {
    next(error);
  }
});

// API-03 (R-19)
router.get("/patients", ...staffOnly, async (req, res, next) => {
  try {
    res.json({ data: await waitlistService.listPatients() });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
