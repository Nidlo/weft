import { gql } from "@apollo/client/core";

export const INITIATE_PAYMENT = gql`
  mutation InitiatePayment($input: InitiatePaymentInput!) {
    initiatePayment(input: $input) {
      payment {
        id
        orderId
        payerId
        amount
        currency
        type
        method
        status
        reference
        provider
        paidAt
        createdAt
      }
      authorizationUrl
      isMomo
      requiresOtp
      sessionId
    }
  }
`;

export const INITIATE_PAYMENT_BY_LINK = gql`
  mutation InitiatePaymentByLink($input: InitiatePaymentByLinkInput!) {
    initiatePaymentByLink(input: $input) {
      payment {
        id
        orderId
        amount
        currency
        method
        status
        reference
        provider
        paidAt
        createdAt
      }
      authorizationUrl
      isMomo
    }
  }
`;

export const VERIFY_PAYMENT_LINK_PAYMENT = gql`
  mutation VerifyPaymentLinkPayment($token: String!, $reference: String!) {
    verifyPaymentLinkPayment(token: $token, reference: $reference) {
      id
      orderId
      scheduleItemId
      label
      amountPesewas
      surchargeAmountPesewas
      totalChargedPesewas
      token
      status
      statusLabel
      usedAt
      createdAt
      paymentId
    }
  }
`;
