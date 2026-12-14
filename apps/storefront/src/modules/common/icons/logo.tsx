import { IconProps } from "@/types/icon"

const LogoIcon: React.FC<IconProps> = (props) => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    {...props}
  >
    <rect width="28" height="28" rx="7" fill="#111827" />
    <rect
      x="0.75"
      y="0.75"
      width="26.5"
      height="26.5"
      rx="6.25"
      stroke="#3B82F6"
      strokeOpacity="0.35"
      strokeWidth="1.5"
    />
    <path
      d="M7 14.5H10.2L12.1 9.5L15.1 18.5L17.4 12.2L19.1 14.5H21"
      stroke="#06B6D4"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="21.5" cy="14.5" r="1.4" fill="#3B82F6" />
  </svg>
)

export default LogoIcon
