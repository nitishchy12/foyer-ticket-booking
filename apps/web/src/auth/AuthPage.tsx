import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowUpRight, Eye, EyeOff, Ticket } from "lucide-react";
import { request, sessionSchema, type Session } from "../lib/api";
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Ticket aria-hidden="true" size={25} strokeWidth={2.3} />
      </span>
      foyer
      <span aria-hidden="true" className="brand-dot">
        .
      </span>
    </span>
  );
}
export function AuthPage({
  registering,
  onSuccess,
  expired,
}: {
  registering: boolean;
  onSuccess: (session: Session) => void;
  expired: boolean;
}) {
  const location = useLocation();
  const submitting = useRef(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [visible, setVisible] = useState(false);
  const schema = z.object({
    name: registering
      ? z.string().trim().min(1, "Enter your name.").max(100)
      : z.string().optional(),
    email: z.string().trim().email("Enter a valid email address.").max(254),
    password: registering
      ? z.string().min(12, "Use at least 12 characters.").max(128)
      : z.string().min(1, "Enter your password.").max(128),
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", password: "" },
  });
  async function submit(values: z.infer<typeof schema>) {
    try {
      const payload = registering
        ? values
        : { email: values.email, password: values.password };
      const session = sessionSchema.parse(
          await request(
            "/auth/" + (registering ? "register" : "login"),
            undefined,
            "POST",
            payload,
          ),
      );
      if (active.current) onSuccess(session);
    } catch (err) {
      if (active.current) setError("root", { message: (err as Error).message });
    }
  }
  return (
    <div className="auth-layout">
      <aside className="auth-art">
        <Brand />
        <div className="auth-print" aria-hidden="true">
          <div className="art-arches" />
          <div className="art-ticket">
            <Ticket size={66} />
            <div className="barcode" />
          </div>
        </div>
        <div className="auth-art-title">
          Live events.
          <br />
          In person.
        </div>
      </aside>
      <main className="auth-main" id="main">
        <div className="auth-form">
          <div className="mobile-brand">
            <Brand />
          </div>
          <p className="eyebrow">Ticket desk</p>
          <h1>{registering ? "Create an account" : "Welcome back"}</h1>
          <p className="lead">
            {registering
              ? "Register to find events and reserve your tickets."
              : "Sign in to discover events and manage your bookings."}
          </p>
          {expired && (
            <p role="status" className="notice">
              Your session expired. Please sign in again.
            </p>
          )}
          <form
            noValidate
            onSubmit={async (event) => {
              event.preventDefault();
              if (submitting.current) return;
              submitting.current = true;
              try {
                await handleSubmit(submit)(event);
              } finally {
                submitting.current = false;
              }
            }}
          >
            {registering && (
              <div className="field">
                <label htmlFor="name">Name</label>
                <input
                  id="name"
                  autoComplete="name"
                  {...register("name")}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "name-error" : undefined}
                />
                {errors.name && (
                  <small id="name-error">{errors.name.message}</small>
                )}
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                autoComplete="email"
                type="email"
                {...register("email")}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              {errors.email && (
                <small id="email-error">{errors.email.message}</small>
              )}
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password">
                <input
                  id="password"
                  type={visible ? "text" : "password"}
                  autoComplete={
                    registering ? "new-password" : "current-password"
                  }
                  {...register("password")}
                  aria-invalid={!!errors.password}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setVisible(!visible)}
                  aria-label={visible ? "Hide password" : "Show password"}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
              {errors.password && (
                <small id="password-error">{errors.password.message}</small>
              )}
            </div>
            {errors.root && (
              <p role="alert" className="error">
                {errors.root.message}
              </p>
            )}
            <button className="primary full" disabled={isSubmitting}>
              {isSubmitting
                ? "Please wait…"
                : registering
                  ? "Create account"
                  : "Sign in"}{" "}
              <ArrowUpRight size={18} />
            </button>
          </form>
          <p className="auth-switch">
            {registering ? "Already have an account?" : "New to Foyer?"}{" "}
            <Link
              state={location.state}
              to={registering ? "/login" : "/register"}
            >
              {registering ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
