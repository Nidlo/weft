import { gql } from "@apollo/client/core";

export const PHONE_STATUS_QUERY = gql`
  query PhoneStatus {
    me {
      id
      phone
      phoneVerifiedAt
    }
    contactChannels {
      id
      app
      displayHandle
      verifiedAt
    }
  }
`;
