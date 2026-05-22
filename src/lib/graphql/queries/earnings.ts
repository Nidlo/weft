import { gql } from "@apollo/client/core";

// Payout-account registry - the MoMo numbers the designer has registered
// to receive instant payouts. Internal field names still say "wallet"
// (server-side table name); the UI surfaces them as "payout accounts".
export const MY_WALLET_ACCOUNTS = gql`
  query MyWalletAccounts {
    myWalletAccounts {
      id
      userId
      type
      accountNumber
      accountName
      bankCode
      network
      networkLabel
      isPrimary
      isVerified
      verifiedAt
      createdAt
    }
  }
`;

// Replaces MY_WALLET_BALANCE + MY_WALLET_TRANSACTIONS. Returns a
// derived report off the payouts table - Nidlo never holds a balance.
export const MY_EARNINGS_SUMMARY = gql`
  query MyEarningsSummary($from: DateTime, $to: DateTime) {
    myEarningsSummary(from: $from, to: $to) {
      ordersCount
      grossPesewas
      feePesewas
      netPesewas
      paidOutPesewas
      awaitingPayoutSetupPesewas
      offlineGrossPesewas
      offlineCount
      breakdown {
        source
        payoutId
        orderId
        grossPesewas
        feePesewas
        netPesewas
        status
        transferredAt
        createdAt
      }
    }
  }
`;

// Dashboard panel: 5 mutually-exclusive earnings buckets + the 5
// most-recent activity rows across all buckets, in one round-trip.
// The designer picks which buckets count as "their earnings" via
// toggle chips on the dashboard; the FE sums the active selection.
export const DESIGNER_EARNINGS_DASHBOARD = gql`
  query DesignerEarningsDashboard {
    designerEarningsDashboard {
      buckets {
        bucket
        thisMonth {
          count
          netPesewas
        }
        allTime {
          count
          netPesewas
        }
      }
      recent {
        id
        bucket
        orderId
        netPesewas
        dateIso
        requiresAction
      }
    }
  }
`;
