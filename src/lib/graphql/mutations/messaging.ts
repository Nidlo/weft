import { gql } from "@apollo/client/core";

export const START_TELEGRAM_LINK = gql`
  mutation StartTelegramLink {
    startTelegramLink {
      url
      expiresAt
    }
  }
`;

export const START_WHATSAPP_VERIFICATION = gql`
  mutation StartWhatsappVerification {
    startWhatsappVerification {
      url
      expiresAt
    }
  }
`;

export const DISCONNECT_CONTACT_CHANNEL = gql`
  mutation DisconnectContactChannel($id: ID!) {
    disconnectContactChannel(id: $id)
  }
`;

export const MAKE_PRIMARY_CONTACT_CHANNEL = gql`
  mutation MakePrimaryContactChannel($id: ID!) {
    makePrimaryContactChannel(id: $id) {
      id
      isPrimary
    }
  }
`;
