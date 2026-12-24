import { gql } from "@apollo/client/core";

export const ATELIER_FIELDS = gql`
  fragment AtelierFields on Atelier {
    id
    name
    slug
    description
    logoUrl
    city
    countryCode
    isOwner
  }
`;

export const ATELIER = gql`
  query Atelier($id: ID!) {
    atelier(id: $id) {
      ...AtelierFields
    }
  }
  ${ATELIER_FIELDS}
`;
