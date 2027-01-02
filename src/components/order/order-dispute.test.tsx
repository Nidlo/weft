import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing/react";

import {
  ADD_DISPUTE_EVIDENCE,
  OPEN_DISPUTE,
} from "@/lib/graphql/mutations/order";
import type { GqlOrderDispute } from "@/types/graphql";
import { OrderDispute } from "./order-dispute";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={src} alt={alt} />;
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const REASON = "The sleeves are too short.";

const DISPUTE: GqlOrderDispute = {
  id: "d1",
  status: "open",
  resolution: null,
  amount: null,
  reason: REASON,
  openedByName: "Efua Owusu",
  openedAt: "2027-01-02T10:00:00Z",
  canAddEvidence: true,
  evidence: [],
};

function renderDispute(
  props: Partial<React.ComponentProps<typeof OrderDispute>> = {},
  mocks: object[] = []
) {
  return render(
    <MockedProvider mocks={mocks as never}>
      <OrderDispute
        orderId="o1"
        dispute={null}
        canReport={false}
        onChanged={vi.fn()}
        {...props}
      />
    </MockedProvider>
  );
}

function write(field: HTMLElement, value: string) {
  fireEvent.change(field, { target: { value } });
}

async function pickPhoto(): Promise<File> {
  const file = new File(["x"], "sleeve.jpg", { type: "image/jpeg" });
  const dialog = await screen.findByRole("dialog");
  await screen.findByRole("button", { name: "Add photo" });
  fireEvent.change(
    dialog.querySelector('input[type="file"]') as HTMLInputElement,
    { target: { files: [file] } }
  );
  return file;
}

beforeEach(() => {
  Object.defineProperty(URL, "createObjectURL", {
    value: () => "blob:fake",
    configurable: true,
  });
});

describe("OrderDispute", () => {
  it("has no report button when the viewer may not report", () => {
    renderDispute({ dispute: DISPUTE });

    expect(
      screen.queryByRole("button", { name: "Report a problem" })
    ).not.toBeInTheDocument();
  });

  it("sends the description with photos", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const sent = vi.fn();
    renderDispute({ canReport: true, onChanged }, [
      {
        request: {
          query: OPEN_DISPUTE,
          variables: (variables: Record<string, unknown>) => {
            sent(variables);
            return true;
          },
        },
        result: {
          data: { openDispute: { __typename: "OrderDispute", id: "d1" } },
        },
      },
    ]);

    await user.click(screen.getByRole("button", { name: "Report a problem" }));
    const submit = await screen.findByRole("button", { name: "Send report" });
    write(screen.getByLabelText(/What went wrong/), "Too short");
    expect(submit).toBeDisabled();
    write(screen.getByLabelText(/What went wrong/), REASON);
    const file = await pickPhoto();
    await user.click(submit);

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(sent).toHaveBeenCalledWith({
      orderId: "o1",
      reason: REASON,
      photos: [file],
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the dialog open and shows why the report was refused", async () => {
    const user = userEvent.setup();
    const message = "A problem is already being looked at on this order.";
    renderDispute({ canReport: true }, [
      {
        request: {
          query: OPEN_DISPUTE,
          variables: { orderId: "o1", reason: REASON },
        },
        result: { errors: [{ message }] },
      },
    ]);

    await user.click(screen.getByRole("button", { name: "Report a problem" }));
    write(await screen.findByLabelText(/What went wrong/), REASON);
    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByLabelText(/What went wrong/)).toHaveValue(REASON);
  });

  it.each([
    [{ status: "open" }, "Waiting for Nidlo to review"],
    [{ status: "investigating" }, "Nidlo is looking into it"],
    [
      { status: "resolved", resolution: "partial_refund", amount: 12500 },
      /Partial refund to the client: .*125/,
    ],
    [
      { status: "closed", resolution: "favor_designer" },
      "Decided in the designer's favour",
    ],
  ] as [Partial<GqlOrderDispute>, string | RegExp][])(
    "says where a problem stands: %o",
    (state, text) => {
      renderDispute({ dispute: { ...DISPUTE, ...state } });

      expect(screen.getByText(text)).toBeInTheDocument();
    }
  );

  it("shows who opened it, and Nidlo support without a description", () => {
    const { unmount } = renderDispute({ dispute: DISPUTE });
    expect(screen.getByText(/Opened by Efua Owusu on/)).toBeInTheDocument();
    expect(screen.getByText(REASON)).toBeInTheDocument();
    unmount();

    renderDispute({
      dispute: { ...DISPUTE, reason: null, openedByName: null },
    });
    expect(screen.getByText(/Opened by Nidlo support on/)).toBeInTheDocument();
  });

  it("adds photos with a note, and needs at least one photo", async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const sent = vi.fn();
    renderDispute({ dispute: DISPUTE, onChanged }, [
      {
        request: {
          query: ADD_DISPUTE_EVIDENCE,
          variables: (variables: Record<string, unknown>) => {
            sent(variables);
            return true;
          },
        },
        result: {
          data: {
            addDisputeEvidence: { __typename: "OrderDispute", id: "d1" },
          },
        },
      },
    ]);

    await user.click(screen.getByRole("button", { name: "Add photos" }));
    write(await screen.findByLabelText(/Note/), "Before delivery");
    const submit = screen.getByRole("button", { name: "Add photos" });
    expect(submit).toBeDisabled();
    const file = await pickPhoto();
    await user.click(submit);

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(sent).toHaveBeenCalledWith({
      disputeId: "d1",
      photos: [file],
      note: "Before delivery",
    });
  });

  it("shows a shared note once, and no Add photos when that is over", () => {
    const photo = { note: "Left sleeve", uploadedByName: "Efua Owusu" };
    renderDispute({
      dispute: {
        ...DISPUTE,
        canAddEvidence: false,
        evidence: [
          { id: "e1", url: "https://ik.imagekit.io/a.jpg", ...photo },
          { id: "e2", url: "https://ik.imagekit.io/b.jpg", ...photo },
        ],
      },
    });

    expect(
      screen.getAllByRole("button", { name: /Open problem photo/ })
    ).toHaveLength(2);
    expect(screen.getByText("Efua Owusu: Left sleeve")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add photos" })
    ).not.toBeInTheDocument();
  });
});
