import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "add-room"
  | "add-room-type"
  | "add-food"
  | "add-order"
  | "add-order-item"
  | "add-menu-item"
  | "primary"
  | "secondary"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children?: ReactNode;
  showIcon?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  "add-room":
    "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500",

  "add-room-type":
    "bg-violet-600 text-white hover:bg-violet-700 focus-visible:ring-violet-500",

  "add-food":
    "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500",

  "add-order":
    "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500",

  "add-order-item":
    "bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:ring-indigo-500",

  "add-menu-item":
    "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500",

  primary:
    "bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500",

  secondary:
    "border border-gray-200 bg-gray-100 text-gray-700 hover:bg-gray-200 focus-visible:ring-gray-400",

  danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1.5 text-xs",
  md: "min-h-10 px-4 py-2 text-sm",
  lg: "min-h-12 px-5 py-3 text-base",
};

const defaultLabels: Partial<Record<ButtonVariant, string>> = {
  "add-room": "Thêm phòng",
  "add-room-type": "Thêm loại phòng",
  "add-food": "Thêm món ăn",
  "add-order": "Thêm đơn đặt",
  "add-order-item": "Thêm món vào đơn",
  "add-menu-item": "Thêm món vào menu",
};

function PlusIcon() {
  return (
    <svg
      className="h-[18px] w-[18px] shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export default function Button({
  variant = "primary",
  size = "md",
  children,
  showIcon,
  className = "",
  type = "button",
  disabled,
  ...props
}: ButtonProps) {
  const isAddButton = variant.startsWith("add-");
  const shouldShowIcon = showIcon ?? isAddButton;

  const label = children ?? defaultLabels[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-lg border border-transparent
        font-semibold leading-5 whitespace-nowrap
        transition-all duration-200
        focus-visible:outline-none focus-visible:ring-4
        focus-visible:ring-offset-1
        active:translate-y-px
        disabled:cursor-not-allowed disabled:opacity-50
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
      {...props}
    >
      {shouldShowIcon && <PlusIcon />}
      <span>{label}</span>
    </button>
  );
}
