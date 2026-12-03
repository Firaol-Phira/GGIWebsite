import { Link } from "react-router-dom";
import "./banner.css";
import AnimatedBackdrop from "../backdrop/AnimatedBackdrop";


function Banner() {
  return (
    <section className="ggi-banner text-center">
      <AnimatedBackdrop />
     

      <div className="container ggi-banner__inner d-flex flex-column align-items-center text-center">
        <p className="ggi-banner__tag">
          <i className="bi bi-shield-check" />
           Member-owned · Transparent · Shared success
        </p>

        <h1 className="ggi-banner__ggi w-100 text-center">Goal Gate Institution</h1>

        <p className="ggi-banner__text mx-auto text-center">
          Goal Gate Institution is a member-owned institute where every
          contribution is tracked, every member has a voice, and our success
          is shared.
        </p>

        <div className="ggi-banner__actions d-flex flex-wrap justify-content-center gap-5 w-100">
          <Link to="/contact" className="ggi-btn ggi-btn--gold">
            Join now
          </Link>
          <Link to="/about" className="ggi-btn ggi-btn--outline">
            Learn more
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Banner;