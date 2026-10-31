import type { ComponentProps, FC } from "react";

export type SpinnerProps = ComponentProps<"span"> & {
  size?: "sm" | "md" | "lg";
  dots?: number;
  dotScale?: number;
  radiusScale?: number;
};

export const CircleSpinner: FC<SpinnerProps> = ({
  size = "md",
  className = "",
  style,
  ...props
}) => {
  return (
    <span
      className={`ld-circle-spinner ld-circle-spinner--${size} ${className}`.trim()}
      style={style}
      aria-hidden="true"
      {...props}
    >
      <svg
        className="ld-circle-spinner__svg"
        viewBox="0 0 50 50"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          className="ld-circle-spinner__track"
          cx="25"
          cy="25"
          r="20"
          fill="none"
        />
        <circle
          className="ld-circle-spinner__arc"
          cx="25"
          cy="25"
          r="20"
          fill="none"
        />
      </svg>
    </span>
  );
};

export const DotsRing = CircleSpinner;

export interface LoadingIndicatorProps {
  size?: "sm" | "md" | "lg";
  variant?: "inline" | "card" | "fullpage";
  message?: string;
  ariaLabel?: string;
  dots?: number;
  className?: string;
}

export const LoadingIndicator: FC<LoadingIndicatorProps> = ({
  size = "md",
  variant = "inline",
  message,
  ariaLabel = "Loading",
  dots,
  className = "",
}) => {
  return (
    <div
      className={`ld-indicator ld-indicator--${variant} ld-indicator--${size} ${className}`.trim()}
      role="status"
      {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
    >
      <CircleSpinner size={size} dots={dots} />
      {(message || variant === "fullpage") && (
        <span className="ld-indicator__text">
          {message || "Loading…"}
        </span>
      )}
    </div>
  );
};

export default LoadingIndicator;
