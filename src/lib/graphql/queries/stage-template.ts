import { gql } from "@apollo/client/core";

export const STAGE_TEMPLATES = gql`
  query StageTemplates($atelierId: ID) {
    stageTemplates(atelierId: $atelierId) {
      id
      name
      isDefault
      steps {
        id
        name
        position
        mapsTo
      }
    }
  }
`;
