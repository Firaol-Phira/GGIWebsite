const crypto = require("crypto");

const BASE_URL = "https://api.chapa.global/v2";

// Send a request to Chapa
async function call(path, options = {}) {
  const privateKey = process.env.CHAPA_SECRET_KEY;

  if (!privateKey) {
    const error = new Error("Chapa Private Key is not configured.");
    error.status = 503;
    throw error;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${privateKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(20000),
  });

  const body = await response.json().catch(() => ({}));

  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

// Initialize Chapa hosted checkout
exports.initialize = (payload, idempotencyKey) => {
  if (!idempotencyKey) {
    throw new Error("Chapa Idempotency-Key is required.");
  }

  return call("/payments/hosted", {
    method: "POST",
    headers: {
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
};

// Verify a payment
exports.verify = (paymentReference) => {
  if (!paymentReference) {
    throw new Error("Payment reference is required.");
  }

  return call(`/payments/${encodeURIComponent(paymentReference)}/verify`, {
    method: "GET",
  });
};

// Verify Chapa webhook signature
exports.validSignature = (rawBody, headers = {}) => {
  const secret = process.env.CHAPA_WEBHOOK_SECRET;
  const signature = headers["x-chapa-signature"];

  if (!secret || !rawBody || !signature) {
    return false;
  }

  if (!/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest();

  const received = Buffer.from(signature, "hex");

  if (received.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(received, expected);
};
