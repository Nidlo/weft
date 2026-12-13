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
