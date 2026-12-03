import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../../../services/api";
import "../member.css";

const VIEW = {
  approved: {
    icon: "bi-check-circle-fill",
    color: "success",
    title: "Payment received",
    text: "Thank you. Your payment was confirmed and is already counted in your contributions.",
  },
  pending: {
    icon: "bi-hourglass-split",
    color: "warning",
    title: "Payment received, under review",
    text: "Your money arrived, but this period was already paid another way. Finance will review it and contact you.",
  },
  failed: {
    icon: "bi-x-circle-fill",
    color: "danger",
    title: "Payment was not completed",
    text: "No money was taken, or the payment failed. You can try again.",
  },
  mismatch: {
    icon: "bi-exclamation-triangle-fill",
    color: "danger",
    title: "We could not confirm this payment",
    text: "The amount did not match. Please contact the finance committee and quote the reference below.",
  },
  waiting: {
    icon: "bi-hourglass-split",
    color: "warning",
    title: "Still waiting for confirmation",
    text: "Chapa has not confirmed the payment yet. If you already paid, wait a minute and check again.",
  },
  unknown: {
    icon: "bi-question-circle-fill",
    color: "secondary",
    title: "Payment not found",
    text: "We could not find this payment. Open your member page to see your contributions.",
  },
  error: {
    icon: "bi-wifi-off",
    color: "danger",
    title: "Could not check the payment",
    text: "",
  },
};

export default function PaymentResult() {
  const [params] = useSearchParams();
  const txRef = params.get("tx_ref") || params.get("trx_ref");
  const [state, setState] = useState("checking");
  const [amount, setAmount] = useState(null);
  const [error, setError] = useState("");
  const [again, setAgain] = useState(0);
  const tries = useRef(0);

  useEffect(() => {
    if (!txRef) {
      setState("unknown");
      return;
    }
    let stop = false,
      timer;

    const check = async () => {
      try {
        const { data } = await api.get("/payments/chapa/verify", {
          params: { tx_ref: txRef },
        });
        if (stop) return;
        setAmount(data.amount);
        if (data.state === "waiting" && tries.current < 8) {
          // ask again every 3 seconds
          tries.current += 1;
          setState("checking");
          timer = setTimeout(check, 3000);
          return;
        }
        setState(data.state);
      } catch (err) {
        if (!stop) {
          setError(errorMessage(err));
          setState("error");
        }
      }
    };

    tries.current = 0;
    setState("checking");
    check();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [txRef, again]);

  if (state === "checking") {
    return (
      <div className="card ggi-panel text-center p-4 p-md-5">
        <div className="spinner-border mx-auto mb-3" />
        <h2 className="h5">Confirming your payment with Chapa...</h2>
        <p className="text-muted mb-0">Please do not close this page.</p>
      </div>
    );
  }

  const v = VIEW[state] || VIEW.error;
  return (
    <div className="card ggi-panel text-center p-4 p-md-5">
      <i className={`bi ${v.icon} display-4 text-${v.color}`} />
      <h2 className="h4 mt-3">{v.title}</h2>
      <p className="text-muted">{state === "error" ? error : v.text}</p>
      {state === "approved" && amount && (
        <p className="fs-4 fw-bold text-success">
          {Number(amount).toLocaleString()} birr
        </p>
      )}
      {txRef && (
        <p className="small text-muted">
          Reference: <code>{txRef}</code>
        </p>
      )}
      <div className="d-flex flex-wrap justify-content-center gap-2">
        {(state === "waiting" || state === "error") && (
          <button
            className="btn btn-outline-secondary"
            onClick={() => setAgain(again + 1)}
          >
            Check again
          </button>
        )}
        {state === "failed" && (
          <Link to="/member/pay-monthly" className="btn btn-outline-secondary">
            Try again
          </Link>
        )}
        <Link to="/member" className="btn ggi-btn-green">
          Back to member portal
        </Link>
      </div>
    </div>
  );
}
