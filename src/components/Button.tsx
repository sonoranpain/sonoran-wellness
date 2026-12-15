import type { ComponentPropsWithoutRef } from "react";

type ButtonProps =
  | (ComponentPropsWithoutRef<"button"> & { href?: never })
  | (ComponentPropsWithoutRef<"a"> & { href: string });

export function Button({ className, ...props }: ButtonProps) {
  const buttonClassName = className ? `site-button ${className}` : "site-button";

  if (props.href !== undefined) {
    return <a {...props} className={buttonClassName} />;
  }

  const { type = "button", ...buttonProps } = props;
  return <button {...buttonProps} className={buttonClassName} type={type} />;
}
