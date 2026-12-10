"use client";

import { Builder } from "@/components/desk/Builder";

/*
 * The free resume builder: the same page as the app's, opened on an example (Maya Chen, an
 * original person). Type over it or start empty; it saves in this browser. The PDF needs a free
 * account: signup brings the visitor back here and the download starts.
 */
export default function CVBuilderPage() {
  return <Builder pub />;
}
