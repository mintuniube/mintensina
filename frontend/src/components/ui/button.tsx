import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[3px] font-display font-bold tracking-[0.03em] transition-all duration-200 outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-brand text-white hover:bg-[#f22ef2] shadow-[0_0_0_0_var(--brand)] hover:shadow-[0_0_28px_-6px_var(--brand)]",
        brand: "bg-brand text-white hover:bg-[#f22ef2] hover:shadow-[0_0_28px_-6px_var(--brand)]",
        outline: "border border-cyan/70 bg-transparent text-cyan hover:border-cyan hover:bg-cyan/10 hover:shadow-[0_0_24px_-8px_var(--cyan)]",
        "outline-light": "border border-cyan/70 bg-transparent text-cyan hover:border-cyan hover:bg-cyan/10",
        secondary: "bg-ink text-deep hover:bg-white",
        ghost: "hover:bg-ink/5",
        link: "rounded-none px-0 underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-5 text-[15px]",
        sm: "h-9 px-4 text-sm",
        lg: "h-13 px-8 text-[17px]",
        icon: "size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
