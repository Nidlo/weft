import { gql } from "@apollo/client/core";

export const MY_ORDERS = gql`
  query MyOrders($status: String, $first: Int, $page: Int) {
    myOrders(status: $status, first: $first, page: $page) {
      data {
        id
        clientId
        designerId
        blueprint
        status
        budgetMin
        budgetMax
        counterPrice
        confirmedPrice
        deadline
        isRush
        isInternal
        clientPhone
        clientName
        clientDisplayName
        hasLinkedClient
        notes
        createdAt
        client {
          id
          firstName
          lastName
          fullName
          avatarUrl
        }
        designer {
          id
          firstName
          lastName
          fullName
          avatarUrl
        }
        paymentSummary {
          depositStatus
          balanceStatus
          depositAmount
          balanceAmount
          totalPaidGateway
          totalPaidExternal
          totalPaid
          amountRemaining
          depositOwed
          balanceOwed
          isFullyPaid
          installments {
            scheduleItemId
            stage
            stageLabel
            amountPesewas
            paidPesewas
            owedPesewas
            status
          }
        }
      }
      paginatorInfo {
        count
        hasMorePages
      }
    }
  }
`;

export const GET_ORDER = gql`
  query GetOrder($id: ID!) {
    order(id: $id) {
      id
      clientId
      designerId
      atelierId
      measurementId
      blueprint
      status
      budgetMin
      budgetMax
      counterPrice
      offers {
        id
        authorId
        amount
        deadline
        message
        state
        createdAt
      }
      declineReason
      respondBy
      confirmedPrice
      deadline
      deadlineStart
      isRush
      isInternal
      clientPhone
      clientWhatsappNumber
      clientName
      clientDisplayName
      hasLinkedClient
      notes
      deliveredAt
      cancelledAt
      cancelReason
      createdAt
      client {
        id
        firstName
        lastName
        fullName
        avatarUrl
      }
      designer {
        id
        firstName
        lastName
        fullName
        avatarUrl
        designerProfile {
          displayName
          slug
          isAcceptingOrders
          backOn
        }
      }
      measurement {
        id
        label
        dataMm
        aiBaselineMm
        manualOverridesMm
        landmarksNormalized
        photoUrl
        confirmedAt
        source
        isDefault
      }
      updates {
        id
        fromStatus
        toStatus
        notes
        photos
        step {
          name
        }
        skipped
        kind
        updatedBy {
          id
          fullName
        }
        createdAt
      }
      pendingCheckIn {
        id
        notes
        photos
        updatedBy {
          id
          fullName
        }
        createdAt
      }
      viewerCanCheckIn
      viewerCanReportProblem
      dispute {
        id
        status
        resolution
        amount
        reason
        openedByName
        openedAt
        canAddEvidence
        evidence {
          id
          url
          note
          uploadedByName
        }
      }
      activity {
        id
        kind
        actorName
        createdAt
        subject
        before
        after
        note
        hidden
      }
      steps {
        id
        name
        position
        mapsTo
      }
      currentStepId
      items {
        id
        orderId
        itemType
        name
        description
        metadata {
          label
          value
        }
        unitCost
        quantity
        totalCost
        isPurchased
        createdAt
      }
      garmentEases {
        id
        orderId
        section
        field
        deltaMm
        note
        createdBy {
          id
          fullName
        }
        createdAt
        updatedAt
      }
      payments {
        id
        orderId
        payerId
        amount
        currency
        type
        method
        status
        reference
        paidAt
        createdAt
      }
      payouts {
        id
        paymentId
        designerId
        orderId
        grossAmount
        platformFee
        feeRate
        netAmount
        provider
        status
        reference
        recipientPhone
        recipientNetwork
        transferredAt
        createdAt
      }
      externalPayments {
        id
        orderId
        recordedBy
        confirmedBy
        amount
        method
        methodLabel
        status
        statusLabel
        paidAt
        notes
        rejectionReason
        proofImages
        createdAt
      }
      paymentSummary {
        depositStatus
        balanceStatus
        depositAmount
        balanceAmount
        totalPaidGateway
        totalPaidExternal
        totalPaid
        amountRemaining
        depositOwed
        balanceOwed
        isFullyPaid
        installments {
          scheduleItemId
          stage
          stageLabel
          amountPesewas
          paidPesewas
          owedPesewas
          status
        }
      }
      paymentSchedule {
        id
        orderId
        stage
        stageLabel
        percentX100
        amountPesewas
        position
      }
      paymentLinks {
        id
        orderId
        scheduleItemId
        label
        amountPesewas
        token
        status
        statusLabel
        usedAt
        createdAt
        paymentId
      }
      conversation {
        id
      }
      review {
        id
        orderId
        reviewerId
        designerId
        rating
        comment
        photos
        designerResponse
        designerRespondedAt
        createdAt
        reviewer {
          id
          firstName
          lastName
          fullName
          avatarUrl
        }
      }
      viewerCan
      assignments {
        id
        assigneeId
        assigneeName
        assignedByName
        instructions
        createdAt
        releasedAt
        external
        stepId
        stage
        handedFromId
      }
      viewerCanAssign
      handOffTo {
        userId
        name
      }
      collaboratorInvites {
        id
        contact
        instructions
        expiresAt
        link
      }
      memberAccess {
        userId
        name
        roleName
        permissions
        overrides {
          permission
          allowed
        }
      }
    }
  }
`;

export const ORDER_TIMELINE = gql`
  query OrderTimeline($orderId: ID!) {
    orderTimeline(orderId: $orderId) {
      id
      fromStatus
      toStatus
      notes
      photos
      updatedBy {
        id
        fullName
      }
      createdAt
    }
  }
`;

export const SEARCH_CLIENTS = gql`
  query SearchClients($query: String!, $first: Int) {
    searchClients(query: $query, first: $first) {
      id
      kind
      fullName
      phone
      email
      avatarUrl
      city
      pendingPhone
      pendingEmail
    }
  }
`;

export const CLIENT_MEASUREMENTS = gql`
  query ClientMeasurements($clientId: ID!) {
    clientMeasurements(clientId: $clientId) {
      id
      label
      dataMm
      aiBaselineMm
      manualOverridesMm
      landmarksNormalized
      photoUrl
      confirmedAt
      source
      isDefault
      createdAt
    }
  }
`;

export const ORDER_PROFIT_SUMMARY = gql`
  query OrderProfitSummary($orderId: ID!) {
    orderProfitSummary(orderId: $orderId) {
      totalItemCost
      confirmedPrice
      profit
      marginPercent
      itemCount
      purchasedCount
    }
  }
`;

export const PAYMENT_LINK_BY_TOKEN = gql`
  query PaymentLinkByToken($token: String!) {
    paymentLinkByToken(token: $token) {
      id
      orderId
      scheduleItemId
      label
      amountPesewas
      surchargeAmountPesewas
      totalChargedPesewas
      designerDisplayName
      token
      status
      statusLabel
      usedAt
      createdAt
      paymentId
    }
  }
`;

export const MY_WORK = gql`
  query MyWork {
    myWork {
      id
      assigneeId
      assigneeName
      assignedByName
      instructions
      createdAt
      releasedAt
      external
      order {
        id
        status
        blueprint
        deadline
      }
    }
  }
`;

export const ORDER_COLLABORATOR_INVITE = gql`
  query OrderCollaboratorInvite($token: String!) {
    orderCollaboratorInvite(token: $token) {
      inviterName
      garment
      instructions
      atelierName
    }
  }
`;
