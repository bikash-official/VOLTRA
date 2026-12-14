import { IconProps } from "@/types/icon"

const LogoIcon: React.FC<IconProps> = (props) => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    {...props}
  >
    <rect width="64" height="64" rx="12" fill="#000000" />
    <rect
      x="1.5"
      y="1.5"
      width="61"
      height="61"
      rx="10.5"
      stroke="#00E5FF"
      strokeOpacity="0.55"
      strokeWidth="2"
    />
    <path
      d="M10 15H27L34 39L49 15H56L37 51H23L15 22L8 15H10Z"
      fill="#00E5FF"
    />
  </svg>
)

export default LogoIcon
