import { gql } from "@apollo/client/core";

export const CREATE_STAGE_TEMPLATE = gql`
  mutation CreateStageTemplate($atelierId: ID, $input: StageTemplateInput!) {
    createStageTemplate(atelierId: $atelierId, input: $input) {
      id
    }
  }
`;

export const UPDATE_STAGE_TEMPLATE = gql`
  mutation UpdateStageTemplate($id: ID!, $input: StageTemplateInput!) {
    updateStageTemplate(id: $id, input: $input) {
      id
    }
  }
`;

export const DELETE_STAGE_TEMPLATE = gql`
  mutation DeleteStageTemplate($id: ID!) {
    deleteStageTemplate(id: $id)
  }
`;

export const SET_DEFAULT_STAGE_TEMPLATE = gql`
  mutation SetDefaultStageTemplate($atelierId: ID, $templateId: ID) {
    setDefaultStageTemplate(atelierId: $atelierId, templateId: $templateId)
  }
`;
