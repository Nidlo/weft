import { gql } from "@apollo/client/core";
import { ATELIER_FIELDS } from "@/lib/graphql/queries/atelier";

export const CREATE_ATELIER = gql`
  mutation CreateAtelier($input: AtelierInput!) {
    createAtelier(input: $input) {
      ...AtelierFields
    }
  }
  ${ATELIER_FIELDS}
`;

export const UPDATE_ATELIER = gql`
  mutation UpdateAtelier($id: ID!, $input: AtelierInput!) {
    updateAtelier(id: $id, input: $input) {
      ...AtelierFields
    }
  }
  ${ATELIER_FIELDS}
`;

export const UPDATE_ATELIER_LOGO = gql`
  mutation UpdateAtelierLogo($id: ID!, $file: Upload!) {
    updateAtelierLogo(id: $id, file: $file) {
      id
      logoUrl
    }
  }
`;

export const CLOSE_ATELIER = gql`
  mutation CloseAtelier($id: ID!) {
    closeAtelier(id: $id)
  }
`;
