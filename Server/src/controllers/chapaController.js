const crypto = require("crypto");

const Payment = require("../models/Payment");
const Member = require("../models/Member");
const ContributionSetting = require("../models/ContributionSetting");
const chapa = require("../services/chapa");
const { logAction } = require("../utils/audit");

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const quarterAmount = (yearly) => Math.round(Number(yearly) * 25) / 100;

const newRef = () =>
  `g${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}`;

const safe = (value) =>
  String(value)
    .replace(/[^A-Za-z0-9 _.-]/g, " ")
    .slice(0, 80);

// ==========================================
// MEMBER STARTS CHAPA PAYMENT
// POST /api/payments/pay
// ==========================================

exports.pay = async (req, res, next) => {
  let created = null;

  try {
    const memberId = req.user.member_id;

    if (!memberId) {
      return res.status(400).json({
        message: "Your account is not linked to a member record",
      });
    }

    const b = req.body;
    const type = b.payment_type;

    if (!["monthly", "yearly", "other"].includes(type)) {
      return res.status(400).json({
        message: "Choose the payment type",
      });
    }

    const other = type === "other";

    const year = other ? new Date().getFullYear() : Number(b.period_year);

    const month = type === "monthly" ? Number(b.period_month) : null;

    const quarter = type === "yearly" ? Number(b.period_quarter) : null;

    if (!year || !Number.isInteger(year)) {
      return res.status(400).json({
        message: "A valid year is required",
      });
    }

    if (type === "monthly" && !(month >= 1 && month <= 12)) {
      return res.status(400).json({
        message: "Choose the month",
      });
    }

    if (type === "yearly" && !(quarter >= 1 && quarter <= 4)) {
      return res.status(400).json({
        message: "Choose the quarter",
      });
    }

    const member = await Member.findById(memberId);

    if (!member || member.status !== "active") {
      return res.status(400).json({
        message: "Your membership is not active",
      });
    }

    // Calculate payment amount
    let amount;
    let reason = null;

    if (other) {
      reason = String(b.reason || "").trim();

      if (reason.length < 3 || reason.length > 255) {
        return res.status(400).json({
          message: "Write the reason (3 to 255 characters)",
        });
      }

      amount = Math.round(Number(b.amount) * 100) / 100;

      if (!(amount > 0) || amount > 10000000) {
        return res.status(400).json({
          message: "Enter a valid amount",
        });
      }
    } else {
      const setting = await ContributionSetting.findByYear(year);

      if (!setting) {
        return res.status(400).json({
          message: `Contribution amounts for ${year} have not been set yet`,
        });
      }

      const duplicate = await Payment.findDuplicate({
        member_id: memberId,
        year,
        type,
        month,
        quarter,
      });

      if (duplicate) {
        return res.status(409).json({
          message: "A payment already exists for this period",
        });
      }

      amount =
        type === "monthly"
          ? Number(setting.monthly_amount)
          : quarterAmount(setting.yearly_amount);
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        message: "Invalid payment amount",
      });
    }

    await Payment.deleteStaleAwaiting();

    const tx_ref = newRef();

    const key = {
      member_id: memberId,
      year,
      type,
      month,
      quarter,
    };

    const old = other ? null : await Payment.findAwaiting(key);

    let paymentId;

    if (old) {
      // Reuse the unfinished payment record
      await Payment.updateAwaiting(old.id, {
        tx_ref,
        amount,
      });

      paymentId = old.id;
    } else {
      paymentId = await Payment.create({
        member_id: memberId,
        payment_type: type,
        period_year: year,
        period_month: month,
        period_quarter: quarter,
        amount,
        payment_date: new Date().toISOString().slice(0, 10),
        method: "chapa",
        reason,
        source: "member",
        recorded_by: req.user.id,
        status: "awaiting",
        paid_via: "chapa",
        chapa_tx_ref: tx_ref,
      });

      created = paymentId;
    }

    // Get member name
    const fullName = String(req.user.full_name || "GGI Member")
      .trim()
      .split(/\s+/);

    const first = fullName[0] || "GGI";
    const last = fullName.slice(1).join(" ") || first;

    const description = other
      ? "Other payment"
      : type === "monthly"
        ? `Monthly contribution ${MONTHS[month - 1]} ${year}`
        : `Yearly contribution quarter ${quarter} ${year}`;

    // Chapa v2 requires amount in cents
    const amountInCents = Math.round(Number(amount) * 100);

    const payload = {
      amount: amountInCents,
      currency: "ETB",

      merchant_reference: tx_ref,

      customer: {
        first_name: first,
        last_name: last,
        email: req.user.email,
      },

      return_url: `${process.env.PUBLIC_API_URL || process.env.CLIENT_URL}/api/chapa/return?tx_ref=${tx_ref}`,

      customization: {
        title: "GGI Contribution",
        description: safe(description),
      },

      meta: {
        payment_id: String(paymentId),
        member_id: String(memberId),
        payment_type: type,
      },
    };

    const r = await chapa.initialize(payload, tx_ref);

    const checkoutUrl = r.body?.data?.checkout_url;

    if (!r.ok || r.body?.status !== "success" || !checkoutUrl) {
      if (created) {
        await Payment.removeAwaiting(created);
      }

      console.error(
        "Chapa initialize failed:",
        r.status,
        JSON.stringify(r.body),
      );

      const message =
        typeof r.body?.message === "string"
          ? r.body.message
          : typeof r.body?.error?.message === "string"
            ? r.body.error.message
            : "Chapa could not start the payment";

      return res.status(502).json({ message });
    }

    await logAction(req.user.id, "CHAPA_STARTED", "payment", paymentId, tx_ref);

    // Keep the response expected by your React frontend
    return res.json({
      checkout_url: checkoutUrl,
      tx_ref,
    });
  } catch (err) {
    if (created) {
      await Payment.removeAwaiting(created).catch(() => {});
    }

    if (err.status === 503) {
      return res.status(503).json({
        message: err.message,
      });
    }

    next(err);
  }
};

// ==========================================
// VERIFY PAYMENT WITH CHAPA
// ==========================================

const confirm = async (txRef) => {
  const p = await Payment.findByTxRef(txRef);

  if (!p) {
    return { state: "unknown" };
  }

  if (p.status !== "awaiting") {
    return {
      state: p.status,
      payment: p,
    };
  }

  const r = await chapa.verify(txRef);
  const d = r.body?.data;

  if (!r.ok || r.body?.status !== "success" || !d) {
    return {
      state: "waiting",
      payment: p,
    };
  }

  const chapaStatus = String(d.status || "").toUpperCase();

  if (chapaStatus === "FAILED" || chapaStatus === "CANCELLED") {
    return {
      state: "failed",
      payment: p,
    };
  }

  if (chapaStatus !== "SUCCESS") {
    return {
      state: "waiting",
      payment: p,
    };
  }

  // Compare Chapa payment with our database record
  const expectedAmount = Math.round(Number(p.amount) * 100);
  const receivedAmount = Math.round(Number(d.amount));

  const same =
    d.merchant_reference === txRef &&
    String(d.currency).toUpperCase() === "ETB" &&
    receivedAmount === expectedAmount;

  if (!same) {
    await logAction(
      null,
      "CHAPA_MISMATCH",
      "payment",
      p.id,
      `Expected ${expectedAmount} cents, received ${d.amount} ${d.currency}`,
    );

    return {
      state: "mismatch",
      payment: p,
    };
  }

  // If another payment exists for the same period,
  // leave this payment for finance review.
  let status = "approved";
  let note = null;

  if (
    p.payment_type !== "other" &&
    (await Payment.findDuplicate({
      member_id: p.member_id,
      year: p.period_year,
      type: p.payment_type,
      month: p.period_month,
      quarter: p.period_quarter,
    }))
  ) {
    status = "pending";

    note =
      "Paid twice for this period (Chapa). Finance: review and refund if needed.";
  }

  const reference = String(d.chapa_reference || d.reference || txRef).slice(
    0,
    60,
  );

  const changed = await Payment.confirmChapa(p.id, {
    status,
    reference,
    note,
  });

  if (changed) {
    await logAction(
      null,
      status === "approved" ? "PAYMENT_APPROVED" : "CHAPA_DUPLICATE",
      "payment",
      p.id,
      `Chapa confirmed, ref ${reference}`,
    );
  }

  const fresh = await Payment.findByTxRef(txRef);

  return {
    state: fresh.status,
    payment: fresh,
  };
};

// ==========================================
// MEMBER CHECKS PAYMENT RESULT
// GET /api/payments/chapa/verify?tx_ref=...
// ==========================================

exports.verifyMine = async (req, res, next) => {
  try {
    const txRef = String(req.query.tx_ref || "").slice(0, 100);

    const p = txRef ? await Payment.findByTxRef(txRef) : null;

    const staff = ["admin", "finance"].includes(req.user.role);

    if (!p || (!staff && p.member_id !== req.user.member_id)) {
      return res.status(404).json({
        message: "Payment not found",
      });
    }

    const { state, payment } = await confirm(txRef);

    return res.json({
      state,
      amount: payment?.amount,
      payment_type: p.payment_type,
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// CHAPA WEBHOOK
// POST /api/chapa/webhook
// ==========================================

exports.webhook = async (req, res) => {
  try {
    // Reject requests without a valid Chapa signature
    if (!chapa.validSignature(req.rawBody, req.headers)) {
      return res.status(401).json({
        message: "Invalid webhook signature",
      });
    }

    // Chapa v2 sends merchant_reference
    const txRef = String(req.body?.merchant_reference || "").slice(0, 100);

    if (!txRef) {
      return res.sendStatus(200);
    }

    const { state } = await confirm(txRef);

    if (state === "unknown") {
      await logAction(null, "CHAPA_UNKNOWN_REF", "payment", null, txRef);
    }

    return res.sendStatus(200);
  } catch (err) {
    console.error("Chapa webhook error:", err.message);
    return res.sendStatus(500);
  }
};
// GET /api/chapa/return   (public: Chapa sends the member's browser here, we pass them on)
exports.returnRedirect = (req, res) => {
  const ref = String(req.query.tx_ref || req.query.trx_ref || "")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 100);
  res.redirect(`${process.env.CLIENT_URL}/member/payment-result?tx_ref=${ref}`);
};