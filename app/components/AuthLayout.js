import Link from "next/link";
import Icon from "./Icon";

export default function AuthLayout({ children, title, description }) {
  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link className="brand" href="/login">
          <span className="brand-symbol"><Icon name="truck" size={25} /></span>
          <span>
            Al Haroon<span className="brand-accent">Hardware</span>
            <small>HARDWARE INVENTORY</small>
          </span>
        </Link>
        <div className="auth-story-content">
          <span className="auth-eyebrow">BUILT FOR HARDWARE STORES.</span>
          <h1>Your hardware shop.<br />One clear view.</h1>
          <p>Keep your inventory, purchases and people connected. Make room for what matters: growing your business.</p>
          <div className="auth-feature-stack">
            {[
              ["truck", "Know what’s in stock", "A clear view of every product."],
              ["bill", "Stay on top of payments", "Purchases and supplier bills, together."],
              ["people", "Keep your people close", "Your suppliers and customers, organized."],
            ].map(([icon, heading, detail]) => (
              <div className="auth-feature" key={icon}>
                <span><Icon name={icon} size={22} /></span>
                <div>
                  <strong>{heading}</strong>
                  <p>{detail}</p>
                </div>
                <Icon name="check" size={17} />
              </div>
            ))}
          </div>
        </div>
        <p className="auth-story-footer">Built for the way you run your hardware shop.</p>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-card">
          <div className="auth-mobile-brand">
            <span className="brand-symbol"><Icon name="truck" /></span>Al Haroon Hardware
          </div>
          <div className="auth-heading">
            <span className="eyebrow">WELCOME TO YOUR WORKSPACE</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          {children}
          <p className="auth-footnote">Your everyday hardware business, a little simpler.</p>
        </div>
      </section>
    </main>
  );
}
