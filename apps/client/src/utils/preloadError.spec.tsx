import { act, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { describe, expect, it } from "vitest";

import { lazyWithReload } from "src/utils/preloadError";

const Page = (): string => "page";

describe("lazyWithReload", () => {
  it("keeps the fallback when the import resolves to undefined", async () => {
    const Lazy = lazyWithReload<typeof Page>(() => Promise.resolve(undefined));
    render(
      <Suspense fallback='loading'>
        <Lazy />
      </Suspense>
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(screen.getByText("loading")).toBeInTheDocument();
  });

  it("renders the module default when the import succeeds", async () => {
    const Lazy = lazyWithReload(() => Promise.resolve({ default: Page }));
    render(
      <Suspense fallback='loading'>
        <Lazy />
      </Suspense>
    );
    expect(await screen.findByText("page")).toBeInTheDocument();
  });
});
