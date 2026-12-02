import { Link } from "react-router-dom";
import "./banner.css";
import AnimatedBackdrop from "../ScrollEffects/backdrop/AnimatedBackdrop";

const HIGHLIGHTS = [
  {
    icon: "bi-calendar-check",
    title: "Monthly or yearly",
    text: "Pay monthly, or your yearly contribution in four quarterly installments.",
  },
  {
    icon: "bi-receipt",
    title: "Every payment recorded",
    text: "Each contribution is checked by finance and you can view it any time.",
  },
  {
    icon: "bi-graph-up-arrow",
    title: "Share in our growth",
    text: "As GGI grows, members share in the success we build together.",
  },
];

function Banner() {
  return (
    <section className="ggi-banner">
      <AnimatedBackdrop />

      <div className="container ggi-banner__inner">
        <div className="row">
          <div className="col-lg-8">
            <p className="ggi-banner__tag">Welcome to Goal Gate Institution</p>

            <h1 className="ggi-banner__title">
              Growing together, building wealth <span>together</span>
            </h1>

            <p className="ggi-banner__text">
              Goal Gate Institution is a member-owned institute where every
              contribution is tracked, every member has a voice, and our success
              is shared.
            </p>

            <div className="d-flex flex-wrap gap-3">
              <Link to="/contact" className="ggi-btn ggi-btn--gold">
                Join now
              </Link>
              <Link to="/about" className="ggi-btn ggi-btn--outline">
                Learn more
              </Link>
            </div>
          </div>
        </div>

        
      </div>
    </section>
  );
}

export default Banner;
