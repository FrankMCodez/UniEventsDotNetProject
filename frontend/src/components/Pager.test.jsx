import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Pager from "./Pager";

describe("Pager (Uwera - F1 paging)", () => {
  it("is hidden when everything fits on one page", () => {
    const { container } = render(<Pager result={{ page: 1, totalPages: 1, total: 5 }} onPage={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the page number and moves to the next page", () => {
    const onPage = vi.fn();
    render(<Pager result={{ page: 2, totalPages: 5, total: 58 }} onPage={onPage} />);
    expect(screen.getByRole("navigation")).toHaveTextContent("Page 2 of 5");
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(onPage).toHaveBeenCalledWith(3);
  });

  it("disables Next on the last page", () => {
    render(<Pager result={{ page: 5, totalPages: 5, total: 58 }} onPage={() => {}} />);
    expect(screen.getByRole("button", { name: /Next/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Previous/ })).toBeEnabled();
  });
});