import { gql } from "@apollo/client/core";

export const SET_DESIGNER_SAVED = gql`
  mutation SetDesignerSaved($id: ID!, $saved: Boolean!) {
    setDesignerSaved(designerId: $id, saved: $saved)
  }
`;

export const SET_ATELIER_SAVED = gql`
  mutation SetAtelierSaved($id: ID!, $saved: Boolean!) {
    setAtelierSaved(atelierId: $id, saved: $saved)
  }
`;
