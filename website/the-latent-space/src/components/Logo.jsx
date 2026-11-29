/**
 * Logo — The Latent Space
 * Abstract representation of interconnected neural nodes / latent-space dimensions.
 */

const Logo = ({ className = "", size = 32 }) => {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="The Latent Space"
    >
      <defs>
        <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5685FF" />
          <stop offset="50%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#55D6E8" />
        </linearGradient>
      </defs>
      <path
        d="M8 8c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zM8 16c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zM8 24c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4zm4 0c-0.8 0-1.4 0.6-1.4 1.4v0.6c0 0.8 0.6 1.4 1.4 1.4h0.6c0.8 0 1.4-0.6 1.4-1.4v-0.6c0-0.8-0.6-1.4-1.4-1.4z"
        style={{ fill: 'var(--text-primary)' }}
      />
      <path
        d="M8.6 8.6L10 10M14.6 8.6L16 10M20.6 8.6L22 10M8.6 16.6L10 18M14.6 16.6L16 18M20.6 16.6L22 18M8.6 24.6L10 26M14.6 24.6L16 26M20.6 24.6L22 26"
        stroke="url(#logo-gradient)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
};

export default Logo;
