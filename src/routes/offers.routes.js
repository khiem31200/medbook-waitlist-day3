const express = require("express");
const offerService = require("../services/offerService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");

const router = express.Router();
const patientOnly = [demoAuth, requireRole("patient")];

// API-04 (US-01, AC-08.5)
router.get("/my-offers", ...patientOnly, async (req, res, next) => {
  try {
    res.json({ data: await offerService.listMyOffers(req.user.patientId) });
  } catch (error) {
    next(error);
  }
});

// API-05 (US-02)
router.post("/offers/:id/accept", ...patientOnly, async (req, res, next) => {
  try {
    const appointment = await offerService.accept({
      offerId: req.params.id,
      patientId: req.user.patientId,
      type: (req.body || {}).type,
    });
    res.json({ data: appointment });
  } catch (error) {
    next(error);
  }
});

// API-06 (US-03 / US-07)
router.post("/offers/:id/decline", ...patientOnly, async (req, res, next) => {
  try {
    res.json({
      data: await offerService.decline({ offerId: req.params.id, patientId: req.user.patientId }),
    });
    // BR-05: mời người kế tiếp ngay sau response.
    offerService.kick();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
