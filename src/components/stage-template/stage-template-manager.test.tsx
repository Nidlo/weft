import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const { queryResult, mutateSpy } = vi.hoisted(() => ({
  queryResult: { current: {} as Record<string, unknown> },
  mutateSpy: vi.fn<(options?: unknown) => Promise<unknown>>(),
}));

vi.mock("@apollo/client/react", () => ({
  useQuery: () => queryResult.current,
  useMutation: () => [mutateSpy, { loading: false }],
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { StageTemplateManager } from "./stage-template-manager";

const beaded = {
  id: "t1",
  name: "Beaded gowns",
  isDefault: true,
  steps: [
    { id: "s1", name: "Fabric", position: 1, mapsTo: "fabric_ready" },
    { id: "s2", name: "Cut", position: 2, mapsTo: "cutting" },
    { id: "s3", name: "Sew", position: 3, mapsTo: "sewing" },
    { id: "s4", name: "Bead", position: 4, mapsTo: "finishing" },
    { id: "s5", name: "Ready", position: 5, mapsTo: "ready" },
  ],
};

beforeEach(() => {
  mutateSpy.mockReset().mockResolvedValue({});
  queryResult.current = { data: { stageTemplates: [beaded] } };
});

describe("StageTemplateManager", () => {
  it("lists Nidlo stages and the templates, marking the default", () => {
    render(<StageTemplateManager canEdit />);

    expect(screen.getByText("Nidlo stages")).toBeInTheDocument();
    expect(
      screen.getByText("Fabric > Cut > Sew > Bead > Ready")
    ).toBeInTheDocument();
    expect(screen.getAllByText("Default")).toHaveLength(1);
  });

  it("creates a template starting from Nidlo's stages", async () => {
    render(<StageTemplateManager canEdit atelierId="a1" />);

    fireEvent.click(screen.getByRole("button", { name: /new template/i }));
    fireEvent.change(screen.getByLabelText(/template name/i), {
      target: { value: "Bridal" },
    });
    fireEvent.change(screen.getByLabelText("Stage 2"), {
      target: { value: "Cut and mark" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save template/i }));

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: {
          atelierId: "a1",
          input: {
            name: "Bridal",
            steps: [
              { name: "Fabric Ready", mapsTo: "fabric_ready" },
              { name: "Cut and mark", mapsTo: "cutting" },
              { name: "Sewing", mapsTo: "sewing" },
              { name: "Finishing", mapsTo: "finishing" },
              { name: "Ready", mapsTo: "ready" },
            ],
          },
        },
      })
    );
  });

  it("shows the server's message when saving fails", async () => {
    mutateSpy.mockRejectedValue(
      Object.assign(new Error("x"), {
        errors: [
          {
            message:
              "Give each of Fabric ready, Cutting, Sewing, Finishing and Ready at least one stage, in that order",
          },
        ],
      })
    );
    render(<StageTemplateManager canEdit />);

    fireEvent.click(screen.getByRole("button", { name: /new template/i }));
    fireEvent.change(screen.getByLabelText(/template name/i), {
      target: { value: "Bridal" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save template/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("goes back to Nidlo stages as the default", async () => {
    render(<StageTemplateManager canEdit />);

    fireEvent.click(screen.getByRole("button", { name: /make default/i }));

    await waitFor(() =>
      expect(mutateSpy).toHaveBeenCalledWith({
        variables: { atelierId: null, templateId: null },
      })
    );
  });

  it("offers no edit controls without permission", () => {
    render(<StageTemplateManager canEdit={false} atelierId="a1" />);

    expect(screen.getByText("Beaded gowns")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
