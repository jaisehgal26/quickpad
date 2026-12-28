import "react";

declare module "react" {
  interface DialogHTMLAttributes<T> extends HTMLAttributes<T> {
    /** "any" also closes the dialog on an outside click. */
    closedby?: "any" | "closerequest" | "none";
  }
}
