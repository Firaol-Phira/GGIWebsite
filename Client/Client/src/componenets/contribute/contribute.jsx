import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../../services/api";
import { PAY_ACCOUNTS } from "../../config/payAccounts";
import { MONTHS } from "../memeber/member";
import "../memeber/member.css";

const ONLINE_ENABLED = true; // set to false to hide the Chapa option
const today = () => new Date().toISOString().slice(0, 10);
const TITLES = {
  monthly: "Pay monthly contribution",
  yearly: "Pay yearly contribution (quarter)",
  other: "Other payment / Penalty",
};

export default function Contribute({ type }) {
  const yearly = type === "yearly";
  const other = type === "other";
  const [mode, setMode] = useState(ONLINE_ENABLED ? "online" : "manual");
  const online = mode === "online";

  const [year, setYear] = useState(new Date().getFullYear());
  const [info, setInfo] = useState(null);
  const [f, setF] = useState({
    period: "",
    method: "cbe",
    date: today(),
    ref: "",
    url: "",
    note: "",
    amount: "",
    reason: "",
  });
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (other) return; // no fixed amount or period for other payments
    setInfo(null);
    setF((x) => ({ ...x, period: "" }));
    api
      .get("/payments/my-status", { params: { year } })
      .then(({ data }) => setInfo(data))
      .catch((err) => setError(errorMessage(err)));
  }, [year, type]);

  const ready = other || info?.configured;
  const free =
    other || !info?.configured
      ? []
      : yearly
        ? (info.quarters || []).filter((q) => !q.status)
        : (info.months || []).filter((m) => !m.status);
  const amount =
    ready && !other ? (yearly ? info.quarter_amount : info.monthly_amount) : 0;

  const chosen = free.find(
    (x) => String(yearly ? x.quarter : x.month) === String(f.period),
  );
  const due = chosen?.due || null;
  const payDate = online ? today() : f.date; // an online payment is dated today
  const willBeLate = due && payDate > due;

  const periodBody = other
    ? { payment_type: "other", amount: f.amount, reason: f.reason }
    : {
        payment_type: type,
        period_year: year,
        ...(yearly ? { period_quarter: f.period } : { period_month: f.period }),
      };

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (online) {
      setBusy(true);
      try {
        const { data } = await api.post("/payments/pay", periodBody);
        window.location.href = data.checkout_url; // go to Chapa's page
      } catch (err) {
        setError(errorMessage(err));
        setBusy(false);
      }
      return;
    }

    if (!f.ref.trim() && !f.url.trim())
      return setError(
        "Enter the transaction reference number or paste the receipt link (at least one)",
      );
    setBusy(true);
    try {
      const { data } = await api.post("/payments/submit", {
        ...periodBody,
        method: f.method,
        payment_date: f.date,
        reference_no: f.ref,
        receipt_url: f.url,
        note: f.note,
      });
      setDone({ ...data, late: willBeLate });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="card ggi-panel text-center p-4 p-md-5">
        <i className="bi bi-hourglass-split display-4 text-warning" />
        <h2 className="h4 mt-3">Payment submitted</h2>
        <p className="text-muted">
          Your payment of{" "}
          <strong>{Number(done.amount).toLocaleString()} birr</strong> is
          waiting for review. It counts as paid only after finance approves it.
        </p>
        {done.late && (
          <p className="text-danger fw-semibold">
            It was paid after the deadline, so it will be marked Late.
          </p>
        )}
        <Link to="/member" className="btn ggi-btn-green">
          Back to member portal
        </Link>
      </div>
    );

  return (
    <>
      <h1 className="h3 ggi-page-title mb-3">{TITLES[type]}</h1>

      {ONLINE_ENABLED && (
        <div className="btn-group mb-4 flex-wrap" role="group">
          <button
            type="button"
            className={`btn ${online ? "ggi-btn-green" : "btn-outline-secondary"}`}
            onClick={() => {
              setMode("online");
              setError("");
            }}
          >
            <i className="bi bi-lightning-charge-fill me-1" />
            Pay online (Chapa)
          </button>
          <button
            type="button"
            className={`btn ${!online ? "ggi-btn-green" : "btn-outline-secondary"}`}
            onClick={() => {
              setMode("manual");
              setError("");
            }}
          >
            <i className="bi bi-bank me-1" />I already paid by bank
          </button>
        </div>
      )}

      {error && <div className="alert alert-danger">{error}</div>}
      {info && !ready && (
        <div className="alert alert-warning">
          Amounts for {year} have not been set yet.
        </div>
      )}
      {ready && !other && !free.length && (
        <div className="alert alert-warning">
          Every {yearly ? "quarter" : "month"} of {year} is already paid or in
          review.
        </div>
      )}

      {ready && (other || free.length > 0) && (
        <div className="row g-4">
          {/* Left: what to do */}
          <div className="col-12 col-lg-5">
            <div className="card ggi-panel ggi-pay-card h-100">
              <div className="card-body">
                <h2 className="h5 fw-bold">
                  {online ? "How it works" : "Step 1: Send the money"}
                </h2>

                {other ? (
                  <p className="text-muted my-3">
                    Enter the amount you owe (for example a penalty the
                    committee told you about) and the reason. There is no fixed
                    price.
                  </p>
                ) : (
                  <div className="ggi-amount-box my-3">
                    <div className="small">
                      Amount to pay{yearly && " (25% of the yearly amount)"}
                    </div>
                    <div className="value">
                      {Number(amount).toLocaleString()} birr
                    </div>
                  </div>
                )}

                {type === "monthly" && info?.monthly_due_day && (
                  <p className="small mb-3">
                    <i className="bi bi-calendar-check me-1" />
                    Deadline: day <strong>{info.monthly_due_day}</strong> of the
                    month you are paying for. After that it is marked Late.
                  </p>
                )}

                {online ? (
                  <ul className="small text-muted ps-3 mb-0">
                    <li>You are sent to Chapa's secure page.</li>
                    <li>Pay with Telebirr, CBE Birr, a bank or a card.</li>
                    <li>
                      You come back here and your payment is confirmed
                      automatically. No receipt needed.
                    </li>
                  </ul>
                ) : (
                  <>
                    {PAY_ACCOUNTS.map((a) => (
                      <div className="ggi-account mb-2" key={a.method}>
                        <div className="fw-semibold">{a.label}</div>
                        <div className="small text-muted">{a.name}</div>
                        <div className="num">{a.number}</div>
                      </div>
                    ))}
                    <p className="small text-muted mt-3 mb-0">
                      After the transfer, copy the{" "}
                      <strong>transaction reference number</strong> or the
                      receipt link.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: the form */}
          <div className="col-12 col-lg-7">
            <form className="card ggi-panel" onSubmit={submit}>
              <div className="card-body">
                <h2 className="h5 fw-bold mb-3">
                  {online ? "Choose and pay" : "Step 2: Report your payment"}
                </h2>
                <div className="row g-3">
                  {other ? (
                    <>
                      <div className="col-12">
                        <label className="form-label fw-semibold">
                          Reason for this payment
                        </label>
                        <textarea
                          className="form-control"
                          rows="3"
                          minLength={3}
                          maxLength={255}
                          required
                          placeholder="e.g. Penalty for missing the general assembly"
                          value={f.reason}
                          onChange={set("reason")}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label fw-semibold">
                          Amount (birr)
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          className="form-control"
                          required
                          value={f.amount}
                          onChange={set("amount")}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="col-6">
                        <label className="form-label fw-semibold">Year</label>
                        <select
                          className="form-select"
                          value={year}
                          onChange={(e) => setYear(Number(e.target.value))}
                        >
                          {[year - 1, year, year + 1]
                            .filter((v, i, a) => a.indexOf(v) === i)
                            .map((y) => (
                              <option key={y}>{y}</option>
                            ))}
                        </select>
                      </div>
                      <div className="col-6">
                        <label className="form-label fw-semibold">
                          {yearly ? "Quarter" : "Month"}
                        </label>
                        <select
                          className="form-select"
                          value={f.period}
                          onChange={set("period")}
                          required
                        >
                          <option value="">Choose</option>
                          {yearly
                            ? free.map((q) => (
                                <option key={q.quarter} value={q.quarter}>
                                  Quarter {q.quarter}
                                </option>
                              ))
                            : free.map((m) => (
                                <option key={m.month} value={m.month}>
                                  {MONTHS[m.month - 1]}
                                </option>
                              ))}
                        </select>
                      </div>
                      {chosen && (
                        <div className="col-12">
                          <div
                            className={`alert py-2 mb-0 ${willBeLate ? "alert-danger" : "alert-info"}`}
                          >
                            {due ? (
                              <>
                                Deadline:{" "}
                                <strong>
                                  {new Date(due).toLocaleDateString()}
                                </strong>
                                .{" "}
                                {willBeLate
                                  ? "Paying now is after it, so it will be marked Late."
                                  : "Paying now is on time."}
                              </>
                            ) : (
                              "Finance has not set a deadline for this quarter yet."
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {!online && (
                    <>
                      <div className="col-6">
                        <label className="form-label fw-semibold">
                          Paid with
                        </label>
                        <select
                          className="form-select"
                          value={f.method}
                          onChange={set("method")}
                        >
                          {PAY_ACCOUNTS.map((a) => (
                            <option key={a.method} value={a.method}>
                              {a.label}
                            </option>
                          ))}
                          <option value="other">Other bank</option>
                        </select>
                      </div>
                      <div className="col-6">
                        <label className="form-label fw-semibold">
                          Date paid
                        </label>
                        <input
                          type="date"
                          className="form-control"
                          value={f.date}
                          max={today()}
                          onChange={set("date")}
                          required
                        />
                      </div>
                      <div className="col-12">
                        <div className="small text-muted">
                          Give <strong>at least one</strong> of the two below,
                          so finance can verify your payment.
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label fw-semibold">
                          Transaction reference number{" "}
                          <span className="text-muted fw-normal">
                            (optional)
                          </span>
                        </label>
                        <input
                          className="form-control text-uppercase"
                          maxLength={40}
                          placeholder="e.g. FT26312ABC"
                          value={f.ref}
                          onChange={set("ref")}
                        />
                      </div>
                      <div className="col-12 col-md-6">
                        <label className="form-label fw-semibold">
                          Receipt link{" "}
                          <span className="text-muted fw-normal">
                            (optional)
                          </span>
                        </label>
                        <input
                          type="url"
                          className="form-control"
                          placeholder="https://..."
                          value={f.url}
                          onChange={set("url")}
                        />
                      </div>
                      <div className="col-12">
                        <label className="form-label fw-semibold">
                          Note (optional)
                        </label>
                        <input
                          className="form-control"
                          value={f.note}
                          onChange={set("note")}
                        />
                      </div>
                    </>
                  )}

                  <div className="col-12 d-flex flex-wrap gap-2">
                    <button className="btn ggi-btn-green" disabled={busy}>
                      {busy ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" />
                          {online ? "Opening Chapa..." : "Submitting..."}
                        </>
                      ) : online ? (
                        <>
                          <i className="bi bi-lock-fill me-1" />
                          {other || !amount
                            ? "Pay with Chapa"
                            : `Pay ${Number(amount).toLocaleString()} birr with Chapa`}
                        </>
                      ) : (
                        "Submit for review"
                      )}
                    </button>
                    <Link to="/member" className="btn btn-outline-secondary">
                      Cancel
                    </Link>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
